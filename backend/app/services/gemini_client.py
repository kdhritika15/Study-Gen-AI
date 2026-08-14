"""
gemini_client.py
------------------
The ONLY file in this project allowed to talk to the Gemini API.
(This replaces claude_client.py — migrated from Anthropic Claude to
Google Gemini because the Anthropic account ran out of API credits.
The rest of the project's architecture is unaffected: every router
and service that needs AI text generation still calls a single
function, generate_response(prompt) -> str, so nothing downstream
needed to change.)

Every AI feature we build from here on (Q&A, summaries, quizzes,
flashcards, study plans) will call generate_response(prompt) from
this file instead of importing the Gemini SDK directly. That means:
  - There's exactly one place that knows how to call Gemini.
  - There's exactly one place that handles Gemini API errors.
  - Routers stay simple: they build a prompt string and call this
    function — they never touch the Gemini SDK themselves.
"""

import concurrent.futures
import logging
import re
import time

from google import genai
from google.genai import errors as genai_errors
from google.genai import types as genai_types

from app.config import settings

logger = logging.getLogger("studygen.gemini_client")

# The model used for every AI feature in this project.
# gemini-3.5-flash was tried as a fallback but Google now returns a
# 404 for it on newer API keys/accounts ("no longer available to new
# users") — so this account only has access to the current 3.5
# model family. Using gemini-3.5-flash: it's Google's newest GA
# model (released July 2026) and, as their actively-promoted default,
# likely to have the most serving capacity behind it right now.
GEMINI_MODEL = "gemini-3.5-flash"

# Gemini occasionally returns a 503 "model overloaded, try again"
# response during traffic spikes — this is transient on Google's
# side, not a bug in this app. We retry a few times with a short
# exponential backoff before giving up, which resolves the large
# majority of these without the user needing to click "Ask" again.
MAX_RETRIES = 3
RETRY_BACKOFF_SECONDS = 1.5  # doubles each retry: 1.5s, 3s

# A 429 ("quota exceeded") is different from a 503: Google tells us
# exactly how long to wait via a RetryInfo.retryDelay field in the
# error details (e.g. "Please retry in 49.15s"). We parse that and
# wait the ACTUAL suggested time rather than guessing — but cap it,
# since this is a synchronous request and we don't want one call to
# block a server worker for minutes on a free-tier daily-quota wall
# (waiting won't help in that case anyway; only a per-minute limit
# resets fast enough for this to be worth doing).
MAX_QUOTA_WAIT_SECONDS = 60

# Separate from the above: there is a known issue in the google-genai
# SDK where a request can stall on an open socket and never return
# EITHER a response OR an error — it just hangs forever, which is
# what causes the frontend's "Generating..." button to spin
# indefinitely. Setting http_options.timeout below asks the SDK to
# give up after N milliseconds, but that setting is documented as
# unreliable for this exact failure mode, so REQUEST_TIMEOUT_SECONDS
# below is a second, independent ceiling — enforced with a worker
# thread rather than relying on the SDK — that GUARANTEES an attempt
# cannot hang the request past this many seconds, no matter what the
# SDK does internally.
REQUEST_TIMEOUT_SECONDS = 45
_SDK_TIMEOUT_MS = REQUEST_TIMEOUT_SECONDS * 1000

# The client is created once when this module is first imported, and
# reused for every request — creating a new client per-request would
# be wasteful. This is safe because the client itself holds no
# per-user state (that's what session_store.py is for).
_client = genai.Client(
    api_key=settings.GEMINI_API_KEY,
    http_options=genai_types.HttpOptions(timeout=_SDK_TIMEOUT_MS),
)

# A small dedicated thread pool used only to enforce the hard timeout
# above. Each call to generate_response() runs the actual SDK call in
# a worker thread and waits at most REQUEST_TIMEOUT_SECONDS for it —
# if the SDK call is still stuck when that time is up, we give up on
# waiting for it (the worker thread is abandoned, not killed — Python
# has no safe way to force-kill a thread — but the request to the
# CALLER returns promptly either way, which is what fixes the
# frontend hang).
_executor = concurrent.futures.ThreadPoolExecutor(
    max_workers=4, thread_name_prefix="gemini-call"
)


def _call_gemini(prompt: str, max_tokens: int):
    return _client.models.generate_content(
        model=GEMINI_MODEL,
        contents=prompt,
        config={
    "max_output_tokens": max_tokens,
    "temperature": 0.4,
    "top_p": 0.95,
    # Gemini 3.5 Flash has "thinking" (internal reasoning) turned on
    # by default, and — unlike what the docs imply — those hidden
    # thinking tokens are deducted from the SAME max_output_tokens
    # budget as the actual visible answer, not a separate one. For
    # long-form features like /summary, that was silently eating a
    # large chunk of the 8192-token budget before the model even
    # started writing the visible response, causing it to hit the
    # limit and get cut off mid-sentence. None of this app's tasks
    # (Q&A grounded in provided notes, reformatting into a study
    # guide, JSON generation) benefit from deep reasoning, so
    # thinking is turned down to the minimum instead of left at the
    # default, freeing up (almost) the entire token budget for the
    # actual answer.
    "thinking_config": genai_types.ThinkingConfig(thinking_budget=0),
},
    )


def _extract_retry_delay_seconds(error_details) -> float | None:
    """
    Best-effort search through a 429 error's `details` payload for
    Google's suggested RetryInfo.retryDelay (e.g. "49.148629865s").
    Returns None if it isn't present or can't be parsed — callers
    must handle that case without assuming a delay is always found.
    """
    def _walk(node):
        if isinstance(node, dict):
            if "retryDelay" in node:
                return node["retryDelay"]
            for value in node.values():
                found = _walk(value)
                if found is not None:
                    return found
        elif isinstance(node, list):
            for item in node:
                found = _walk(item)
                if found is not None:
                    return found
        return None

    raw_delay = _walk(error_details)
    if not raw_delay:
        return None

    match = re.match(r"([\d.]+)\s*s?$", str(raw_delay).strip())
    if not match:
        return None

    try:
        return float(match.group(1))
    except ValueError:
        return None


def generate_response(prompt: str, max_tokens: int = 1024) -> str:
    """
    Sends a prompt to Gemini and returns its reply as plain text.

    Args:
        prompt: The full text prompt to send to Gemini.
        max_tokens: Upper limit on how long Gemini's reply can be.
                    1024 is a sensible default for most study-assistant
                    replies (an answer, a short summary, etc.); features
                    that need longer output (like a full quiz) can pass
                    a higher value.

    Returns:
        Gemini's reply as a plain string.

    Raises:
        RuntimeError: If the API key is missing, or if the Gemini API
                      call fails or does not respond within
                      REQUEST_TIMEOUT_SECONDS, for any reason
                      (including after exhausting retries on a
                      transient error, or a quota limit that isn't
                      worth waiting out). The message is written to
                      be safe to show directly to an end user.

    NOTE (public contract): this function's name, signature, and
    return type are IDENTICAL to the old claude_client.generate_response.
    Every router built in Step 6 onward can call this exactly the same
    way, with zero changes required elsewhere in the project.
    """
    if not settings.GEMINI_API_KEY:
        raise RuntimeError(
            "The Gemini API key is not configured on the server. "
            "Set GEMINI_API_KEY in the backend's .env file."
        )

    last_error: Exception | None = None
    timed_out = False

    for attempt in range(1, MAX_RETRIES + 1):
        future = _executor.submit(_call_gemini, prompt, max_tokens)

        try:
            response = future.result(timeout=REQUEST_TIMEOUT_SECONDS)
            return response.text or ""

        except concurrent.futures.TimeoutError as error:
            # The hard ceiling described above — the SDK call did not
            # return within REQUEST_TIMEOUT_SECONDS at all (this is
            # the "hangs forever" failure mode, not a normal error).
            last_error = error
            timed_out = True
            logger.warning(
                "Gemini call did not respond within %ss on attempt %s/%s "
                "— treating as a stalled request and retrying.",
                REQUEST_TIMEOUT_SECONDS,
                attempt,
                MAX_RETRIES,
            )
            if attempt < MAX_RETRIES:
                time.sleep(RETRY_BACKOFF_SECONDS * attempt)
                continue

        except genai_errors.ServerError as error:
            # 5xx from Gemini (e.g. 503 "currently experiencing high
            # demand") — transient and worth retrying.
            last_error = error
            timed_out = False
            logger.warning(
                "Gemini server error on attempt %s/%s — code=%s message=%s",
                attempt,
                MAX_RETRIES,
                getattr(error, "code", "unknown"),
                getattr(error, "message", str(error)),
            )
            if attempt < MAX_RETRIES:
                time.sleep(RETRY_BACKOFF_SECONDS * attempt)
                continue

        except genai_errors.ClientError as error:
            code = getattr(error, "code", None)
            timed_out = False

            if code == 429:
                # Quota exceeded. Unlike other 4xx errors, this IS
                # worth retrying — Google tells us exactly how long
                # to wait via RetryInfo.retryDelay, so we honor that
                # (capped) instead of guessing.
                last_error = error
                retry_delay = _extract_retry_delay_seconds(
                    getattr(error, "details", None)
                )
                if retry_delay is not None and attempt < MAX_RETRIES:
                    wait_seconds = min(retry_delay, MAX_QUOTA_WAIT_SECONDS)
                    logger.warning(
                        "Gemini quota exceeded (429) on attempt %s/%s — "
                        "Google suggests waiting %.1fs; waiting %.1fs then retrying.",
                        attempt,
                        MAX_RETRIES,
                        retry_delay,
                        wait_seconds,
                    )
                    time.sleep(wait_seconds)
                    continue

                # No usable retry delay, or out of attempts — surface
                # a clear, quota-specific message rather than a
                # generic "error code 429".
                logger.error(
                    "Gemini quota exceeded (429) — message=%s",
                    getattr(error, "message", str(error)),
                )
                raise RuntimeError(
                    "Gemini's free-tier request quota has been used up for "
                    f"now ({getattr(error, 'message', str(error))}). Wait "
                    "a minute and try again, or reduce how many AI calls "
                    "you make in quick succession."
                ) from error

            # Any other 4xx (bad request, invalid API key, model not
            # found, etc.) — not retried, since retrying would just
            # fail the same way every time.
            logger.error(
                "Gemini API client error — code=%s message=%s",
                code,
                getattr(error, "message", str(error)),
            )
            raise RuntimeError(
                f"The Gemini API returned an error (code {code}): "
                f"{getattr(error, 'message', str(error))}"
            ) from error

        except genai_errors.APIError as error:
            # Catches any APIError that's neither a ServerError nor a
            # ClientError (unusual, but the SDK allows for it) —
            #   error.code    -> the HTTP status
            #   error.message -> Google's explanation of what went wrong
            logger.error(
                "Gemini API error — code=%s message=%s",
                getattr(error, "code", "unknown"),
                getattr(error, "message", str(error)),
            )
            raise RuntimeError(
                f"The Gemini API returned an error "
                f"(code {getattr(error, 'code', 'unknown')}): "
                f"{getattr(error, 'message', str(error))}"
            ) from error

        except Exception as error:
            # Catches anything not already handled above — e.g. a network
            # failure before a response was ever received.
            logger.exception("Unexpected error calling the Gemini API")
            raise RuntimeError(f"Unexpected error calling the Gemini API: {error}") from error

    # Every retry attempt hit either a timeout or a ServerError.
    if timed_out:
        logger.error(
            "Gemini API did not respond after %s attempts of %ss each.",
            MAX_RETRIES,
            REQUEST_TIMEOUT_SECONDS,
        )
        raise RuntimeError(
            f"The Gemini API did not respond within {REQUEST_TIMEOUT_SECONDS} "
            f"seconds, after {MAX_RETRIES} attempts. This is usually a "
            f"temporary network or Gemini-side issue — please try again."
        ) from last_error

    logger.error(
        "Gemini API still failing after %s attempts — code=%s message=%s",
        MAX_RETRIES,
        getattr(last_error, "code", "unknown"),
        getattr(last_error, "message", str(last_error)),
    )
    raise RuntimeError(
        f"The Gemini API returned an error "
        f"(code {getattr(last_error, 'code', 'unknown')}): "
        f"{getattr(last_error, 'message', str(last_error))} "
        f"(retried {MAX_RETRIES} times)"
    ) from last_error
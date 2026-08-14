"""
response_parser.py
--------------------
Shared utilities for parsing a JSON array out of a Gemini text
response, tolerating the real-world variations Gemini (and LLMs in
general) commonly produce even when explicitly told to return only
raw JSON:
  - wrapping the JSON in a ```json ... ``` markdown code fence,
  - adding a leading sentence ("Here is your list:") or trailing
    commentary,
  - nesting the array under a key, e.g. {"quiz": [...]} or
    {"flashcards": [...]}, instead of returning a bare array,
  - the response being cut off mid-generation because it hit the
    model's max output token limit, producing truncated/invalid JSON.

This logic originally lived only inside app/routers/quiz.py, but was
extracted here in Step 9 so app/routers/flashcards.py (which needs
the exact same tolerant JSON-array parsing) can reuse it instead of
duplicating it — keeping with this project's "no duplicated logic"
architecture rule. app/services/gemini_client.py deliberately stays
generic ("send text, get text back") and does NOT contain this
logic; parsing a specific feature's expected shape is that feature's
concern, not the AI client's.
"""

import json
import re


def strip_code_fences(text: str) -> str:
    """
    Removes a markdown code fence (```json ... ``` or ``` ... ```)
    if one appears ANYWHERE in the text, returning just its inner
    content. If no fence is found, returns the text unchanged.
    Handles a model adding a leading sentence before the fence, e.g.
    "Here is your list:\\n```json\\n[...]\\n```".
    """
    fence_match = re.search(r"```(?:json)?\s*(.*?)\s*```", text, re.DOTALL)
    if fence_match:
        return fence_match.group(1).strip()
    return text


def extract_first_json_value(text: str) -> str:
    """
    Scans the text for the first '{' or '[' and returns the
    substring up to its matching closing bracket, using a small
    bracket-depth counter that ignores brackets found inside string
    literals (so text like 'a JSON object like { }' inside a quoted
    string doesn't throw off the count).

    This handles "ignore explanatory text before and after the
    JSON" robustly — more robust than a plain str.find/str.rfind,
    because it stops at the FIRST complete JSON value rather than
    assuming the LAST bracket in the whole text is the right one
    (which can be wrong if trailing commentary happens to contain
    its own brackets).

    Returns the original text unchanged if no opening bracket is
    found at all, so json.loads() can produce a clear error for the
    caller to surface.
    """
    start = None
    for index, char in enumerate(text):
        if char in "{[":
            start = index
            break
    if start is None:
        return text

    opening = text[start]
    closing = "}" if opening == "{" else "]"
    depth = 0
    in_string = False
    escape_next = False

    for index in range(start, len(text)):
        char = text[index]

        if escape_next:
            escape_next = False
            continue
        if char == "\\":
            escape_next = True
            continue
        if char == '"':
            in_string = not in_string
            continue
        if in_string:
            continue

        if char == opening:
            depth += 1
        elif char == closing:
            depth -= 1
            if depth == 0:
                return text[start:index + 1]

    # No matching closing bracket found (likely truncated output) —
    # return what we have from the opening bracket onward, so
    # json.loads() reports a clear "truncated" style error.
    return text[start:]


def unwrap_known_keys(parsed, known_keys: tuple[str, ...]):
    """
    If the model nested a list inside a JSON object instead of
    returning a bare array, unwrap it. Tries the caller-supplied
    known key names first (e.g. ("quiz", "questions") or
    ("flashcards", "cards")); falls back to unwrapping if the object
    has exactly one list-valued key, whatever it's called.
    """
    if not isinstance(parsed, dict):
        return parsed

    for key in known_keys:
        if key in parsed and isinstance(parsed[key], list):
            return parsed[key]

    list_values = [v for v in parsed.values() if isinstance(v, list)]
    if len(list_values) == 1:
        return list_values[0]

    return parsed


def parse_json_array(raw_text: str, known_keys: tuple[str, ...] = ()) -> list:
    """
    Parses a model's raw text reply into a plain Python list,
    tolerating the real-world variations described in the module
    docstring above:
      1. Try parsing the text directly as JSON.
      2. If that fails, strip a markdown code fence if present, and
         retry.
      3. If that still fails, extract the first complete JSON
         object/array from anywhere in the text, and retry.
      4. If the parsed JSON is an object rather than a bare array,
         unwrap it via known_keys (or a single list-valued key of
         any name).

    Raises ValueError with a short, specific reason on failure —
    including a distinct message when the response looks like it
    was cut off mid-generation (hit the token limit) rather than
    genuinely malformed, since those need different fixes.

    Does NOT validate item shape — that's the caller's job (each
    feature validates against its own Pydantic model), keeping this
    function generic and reusable across features.
    """
    attempts = [
        raw_text.strip(),
        strip_code_fences(raw_text.strip()),
        extract_first_json_value(strip_code_fences(raw_text.strip())),
    ]

    parsed = None
    last_error = None

    for candidate in attempts:
        try:
            parsed = json.loads(candidate)
            break
        except json.JSONDecodeError as error:
            last_error = error
            continue

    if parsed is None:
        likely_truncated = not attempts[0].rstrip().endswith(("]", "}"))
        reason = (
            "response appears to have been cut off before finishing "
            "(likely hit the token limit) — try requesting fewer "
            "items, or the request may need a larger max_tokens value"
            if likely_truncated
            else f"invalid JSON ({last_error})"
        )
        raise ValueError(reason)

    parsed = unwrap_known_keys(parsed, known_keys)

    if not isinstance(parsed, list):
        raise ValueError(f"expected a JSON array, got {type(parsed).__name__}")

    return parsed
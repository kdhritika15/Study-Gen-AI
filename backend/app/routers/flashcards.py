"""
flashcards.py
--------------
Defines POST /flashcards -- the Flashcard Generation feature:
generates front/back study flashcards from a previously uploaded
document, using ONLY that document's extracted text.

Same architecture as every other feature router in this project:
This router contains NO AI-calling logic itself. It only:
  1. Looks up the session (delegates to session_store.py).
  2. Builds a prompt string asking Gemini for JSON output.
  3. Delegates the actual AI call to gemini_client.py.
  4. Parses Gemini's text reply into validated structured data,
     using the SHARED parser in app/services/response_parser.py
     (the same tolerant JSON-array parsing used by app/routers/quiz.py
     -- extracted there in Step 9 specifically so this file could
     reuse it instead of duplicating it).
All Gemini communication stays inside gemini_client.py, exactly as
established in Step 5. session_store.py and gemini_client.py are
both unmodified by this step.
"""

import logging

from fastapi import APIRouter, HTTPException
from pydantic import ValidationError

from app.services import session_store, gemini_client, response_parser
from app.models.schemas import FlashcardRequest, FlashcardResponse, Flashcard

router = APIRouter()

logger = logging.getLogger("studygen.flashcards")

# Keys we'll look for if Gemini nests the flashcard array inside a
# JSON object instead of returning a bare array, e.g.
# {"flashcards": [...]}.
_KNOWN_LIST_KEYS = ("flashcards", "cards")


def _build_flashcard_prompt(notes: str, number_of_flashcards: int) -> str:
    """
    Builds a prompt that asks Gemini for FLASHCARDS, grounded ONLY
    in the provided notes, returned as raw JSON matching an exact
    schema.

    Kept as its own small function (rather than inlined in the
    endpoint) so the prompt template is easy to find, read, and
    tweak on its own -- same pattern as _build_quiz_prompt() in
    quiz.py and _build_summary_prompt() in summary.py.
    """
    return (
        "You are a study assistant.\n"
        f"Create exactly {number_of_flashcards} flashcards based "
        "ONLY on the study notes below. Do not use any outside "
        "knowledge. If the notes do not contain enough distinct "
        "material for that many meaningful flashcards, create as "
        "many high-quality flashcards as the notes genuinely "
        "support instead of padding with repetitive or trivial "
        "ones.\n"
        "Each flashcard has a 'front' (a question or key term) and "
        "a 'back' (the answer or definition). Keep both SHORT "
        "(ideally under 25 words each) so the full response stays "
        "compact.\n\n"
        "Respond with ONLY a raw JSON array - no markdown code "
        "fences, no explanation, no extra text before or after it. "
        "Each element of the array must be a JSON object with "
        "EXACTLY this shape:\n"
        "{\n"
        '  "front": "<question or term>",\n'
        '  "back": "<answer or definition>"\n'
        "}\n\n"
        "Study Notes:\n"
        f"{notes}"
    )


def _parse_flashcard_response(raw_text: str) -> list[Flashcard]:
    """
    Parses Gemini's raw text reply into a validated list of
    Flashcard objects.

    Delegates the tolerant JSON-array extraction (fences, extra
    text, key-unwrapping, truncation detection) to the shared
    response_parser service, then validates each item against the
    Flashcard schema, which is specific to this feature and so
    stays here rather than in the shared parser.

    Raises RuntimeError with a SHORT reason on any failure -- the
    full raw text is attached to the HTTPException by the endpoint
    below, not here, so this function's error messages stay simple.
    """
    try:
        parsed_items = response_parser.parse_json_array(raw_text, known_keys=_KNOWN_LIST_KEYS)
    except ValueError as error:
        raise RuntimeError(str(error)) from error

    try:
        flashcards = [Flashcard(**item) for item in parsed_items]
    except ValidationError as error:
        raise RuntimeError(f"flashcard items did not match expected schema ({error})") from error

    return flashcards


@router.post("/flashcards", response_model=FlashcardResponse)
def generate_flashcards(request: FlashcardRequest):
    """
    Generates flashcards from a previously uploaded document.
    """
    session = session_store.get_session(request.session_id)

    if session is None:
        raise HTTPException(
            status_code=404,
            detail=(
                f"No active session found for session_id "
                f"'{request.session_id}'. It may have expired, been "
                f"deleted, or the server may have restarted since "
                f"upload (sessions are stored in memory only)."
            ),
        )

    prompt = _build_flashcard_prompt(session.extracted_text, request.number_of_flashcards)

    # Flashcards are shorter per-item than quiz questions (no four
    # options each), but we still scale the token budget with the
    # number requested, capped at a safe upper bound -- same
    # reasoning as quiz.py's max_tokens (Step 8 debugging history:
    # too small a budget causes Gemini's response to be cut off
    # mid-JSON, which no parser can recover from).
    max_tokens = min(8192, 400 * request.number_of_flashcards + 512)

    try:
        raw_response = gemini_client.generate_response(prompt, max_tokens=max_tokens)
    except RuntimeError as error:
        raise HTTPException(status_code=502, detail=str(error))

    
    try:
        flashcards = _parse_flashcard_response(raw_response)
    except RuntimeError as error:
        raise HTTPException(
            status_code=502,
            detail=(
                f"Flashcard parsing failed: {error}\n\n"
                f"Raw Gemini response:\n{raw_response}"
            ),
        )

    return FlashcardResponse(
        session_id=request.session_id,
        flashcards=flashcards,
    )
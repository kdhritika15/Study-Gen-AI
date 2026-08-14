"""
quiz.py
--------
Defines POST /quiz -- the Quiz Generation feature: generates
multiple-choice quiz questions from a previously uploaded document,
using ONLY that document's extracted text.

Same architecture as app/routers/ask.py and app/routers/summary.py:
This router contains NO AI-calling logic itself. It only:
  1. Looks up the session (delegates to session_store.py).
  2. Builds a prompt string asking Gemini for JSON output.
  3. Delegates the actual AI call to gemini_client.py.
  4. Parses Gemini's text reply into validated structured data,
     using the SHARED parser in app/services/response_parser.py
     (Step 9 extracted this from what used to be private helper
     functions here, so app/routers/flashcards.py can reuse the
     exact same tolerant JSON-array parsing instead of duplicating
     it -- see response_parser.py's docstring for details).
All Gemini communication stays inside gemini_client.py, exactly as
established in Step 5.

DEBUGGING MODE (temporary): this file prints the complete raw Gemini
response to the terminal on every call, so behavior can be observed
directly while the prompt/parser are still being tuned. This can be
reduced to logger.debug (or removed) once quiz generation is
confirmed reliable.
"""

import logging

from fastapi import APIRouter, HTTPException
from pydantic import ValidationError

from app.services import session_store, gemini_client, response_parser
from app.models.schemas import QuizRequest, QuizResponse, QuizQuestion

router = APIRouter()

logger = logging.getLogger("studygen.quiz")

# Keys we'll look for if Gemini nests the quiz array inside a JSON
# object instead of returning a bare array, e.g. {"quiz": [...]}.
_KNOWN_LIST_KEYS = ("quiz", "questions")


def _build_quiz_prompt(notes: str, number_of_questions: int) -> str:
    """
    Builds a prompt that asks Gemini for a QUIZ, grounded ONLY in the
    provided notes, returned as raw JSON matching an exact schema.

    Kept as its own small function (rather than inlined in the
    endpoint) so the prompt template is easy to find, read, and
    tweak on its own -- same pattern as _build_qa_prompt() in ask.py
    and _build_summary_prompt() in summary.py.
    """
    return (
        "You are a study assistant.\n"
        f"Create exactly {number_of_questions} multiple-choice quiz "
        "questions based ONLY on the study notes below. Do not use "
        "any outside knowledge.\n"
        "Keep each question and each option SHORT (ideally under 20 "
        "words each) so the full response stays compact.\n\n"
        "Respond with ONLY a raw JSON array - no markdown code "
        "fences, no explanation, no extra text before or after it. "
        "Each element of the array must be a JSON object with "
        "EXACTLY this shape:\n"
        "{\n"
        '  "question": "<the question text>",\n'
        '  "options": {\n'
        '    "A": "<option A text>",\n'
        '    "B": "<option B text>",\n'
        '    "C": "<option C text>",\n'
        '    "D": "<option D text>"\n'
        "  },\n"
        '  "correct_answer": "<one of A, B, C, or D>"\n'
        "}\n\n"
        "Study Notes:\n"
        f"{notes}"
    )


def _parse_quiz_response(raw_text: str) -> list[QuizQuestion]:
    """
    Parses Gemini's raw text reply into a validated list of
    QuizQuestion objects.

    Delegates the tolerant JSON-array extraction (fences, extra
    text, key-unwrapping, truncation detection) to the shared
    response_parser service, then validates each item against the
    QuizQuestion schema, which is specific to this feature and so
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
        questions = [QuizQuestion(**item) for item in parsed_items]
    except ValidationError as error:
        raise RuntimeError(f"quiz items did not match expected schema ({error})") from error

    return questions


@router.post("/quiz", response_model=QuizResponse)
def generate_quiz(request: QuizRequest):
    """
    Generates a multiple-choice quiz from a previously uploaded
    document.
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

    prompt = _build_quiz_prompt(session.extracted_text, request.number_of_questions)

    # Quiz output is longer than a plain answer/summary -- scale the
    # token budget with the number of questions requested, capped at
    # a safe upper bound (see Step 8 debugging history: too small a
    # budget causes Gemini's response to be cut off mid-JSON).
    max_tokens = min(8192, 700 * request.number_of_questions + 512)

    try:
        raw_response = gemini_client.generate_response(prompt, max_tokens=max_tokens)
    except RuntimeError as error:
        raise HTTPException(status_code=502, detail=str(error))

    # DEBUGGING (temporary): log the COMPLETE raw Gemini response,
    # unconditionally, before attempting to parse it.
    print("=" * 80)
    print("RAW GEMINI RESPONSE (quiz):")
    print(raw_response)
    print("=" * 80)
    logger.info("RAW GEMINI RESPONSE (quiz):\n%s", raw_response)

    try:
        quiz_questions = _parse_quiz_response(raw_response)
    except RuntimeError as error:
        # DEBUGGING (temporary): include the COMPLETE raw Gemini
        # response in the error detail returned to the client.
        # Remove this once quiz generation is confirmed reliable.
        raise HTTPException(
            status_code=502,
            detail=(
                f"Quiz parsing failed: {error}\n\n"
                f"Raw Gemini response:\n{raw_response}"
            ),
        )

    return QuizResponse(
        session_id=request.session_id,
        quiz=quiz_questions,
    )
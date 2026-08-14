"""
ask.py
-------
Defines POST /ask — the Q&A feature: a student asks a question
about their uploaded notes, and Gemini answers using ONLY that
document's text.

This router contains NO AI-calling logic itself. It only:
  1. Looks up the session (delegates to session_store.py).
  2. Builds a prompt string (plain string formatting — not an AI call).
  3. Delegates the actual AI call to gemini_client.py.
All Gemini communication stays inside gemini_client.py, exactly as
established in Step 5.
"""

from fastapi import APIRouter, HTTPException

from app.services import session_store, gemini_client
from app.models.schemas import AskRequest, AskResponse

router = APIRouter()


def _build_qa_prompt(notes: str, question: str) -> str:
    """
    Builds a prompt that constrains Gemini to answer ONLY from the
    provided notes. This is what makes the feature a "study
    assistant grounded in the student's own material" rather than a
    general-purpose chatbot.

    Kept as its own small function (rather than inlined in the
    endpoint) so the prompt template is easy to find, read, and
    tweak on its own — separate from the request-handling logic.
    """
    return (
        "You are a study assistant.\n"
        "Answer ONLY using the following study notes.\n"
        "If the answer is not contained in the notes, clearly say "
        "that the notes do not contain enough information.\n\n"
        "Study Notes:\n"
        f"{notes}\n\n"
        "Question:\n"
        f"{question}"
    )


@router.post("/ask", response_model=AskResponse)
def ask_question(request: AskRequest):
    """
    Answers a question about a previously uploaded document's notes.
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

    prompt = _build_qa_prompt(session.extracted_text, request.question)

    try:
        answer = gemini_client.generate_response(prompt)
    except RuntimeError as error:
        raise HTTPException(status_code=502, detail=str(error))

    return AskResponse(
        session_id=request.session_id,
        question=request.question,
        answer=answer,
    )
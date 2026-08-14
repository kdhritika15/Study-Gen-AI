"""
summary.py
-----------
Defines POST /summary — the AI Summary feature: generates a concise
study summary of a previously uploaded document, using ONLY that
document's extracted text.

Same architecture as app/routers/ask.py:
This router contains NO AI-calling logic itself. It only:
  1. Looks up the session (delegates to session_store.py).
  2. Builds a prompt string (plain string formatting — not an AI call).
  3. Delegates the actual AI call to gemini_client.py.
All Gemini communication stays inside gemini_client.py, exactly as
established in Step 5 and reused in Step 6.
"""

from fastapi import APIRouter, HTTPException

from app.services import session_store, gemini_client
from app.models.schemas import SummaryRequest, SummaryResponse

router = APIRouter()

def _build_summary_prompt(notes: str) -> str:
    return f"""
You are an expert professor and study assistant.

Your job is to produce a COMPLETE STUDY GUIDE from the notes below.

STRICT RULES:

- Read the ENTIRE document before writing.
- Cover EVERY topic from beginning to end.
- Never stop after the first topic.
- Never omit any heading.
- Do NOT shorten explanations.
- Do NOT invent information.
- Use ONLY the uploaded notes.

For every topic include:

# Topic Name

## Explanation

Explain in detail.

## Key Points

- point
- point
- point

## Definitions

- ...

## Important Concepts

- ...

## Architecture / Diagrams

Convert any diagrams into text form.

## Tables

Convert tables into markdown tables.

## Advantages

...

## Disadvantages

...

## Examples

...

## Formulae (if available)

...

IMPORTANT:

If the notes contain 10 topics, cover all 10 topics, but keep each
topic's sections tight and efficient rather than exhaustive — this
needs to stay well within a single response.

Do NOT produce a one-paragraph concise summary.

Produce a STUDY GUIDE of approximately 1200–1800 words in total.

Study Notes:

{notes}
"""

@router.post("/summary", response_model=SummaryResponse)
def generate_summary(request: SummaryRequest):
    """
    Generates a concise summary of a previously uploaded document.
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

    prompt = _build_summary_prompt(session.extracted_text)

    try:
        summary = gemini_client.generate_response(
    prompt,
    max_tokens=8192,
)
    except RuntimeError as error:
        raise HTTPException(status_code=502, detail=str(error))

    return SummaryResponse(
        session_id=request.session_id,
        summary=summary,
    )
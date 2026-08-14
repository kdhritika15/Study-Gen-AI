"""
study_plan.py
--------------
Defines POST /study-plan -- the Personalized Study Plan feature:
generates a day-by-day study schedule from a previously uploaded
document, using ONLY that document's extracted text.

Same architecture as app/routers/ask.py and app/routers/summary.py
(NOT quiz.py/flashcards.py -- this feature's output is plain text,
not a JSON array, so there is no structured parsing step and no
need to involve app/services/response_parser.py).

This router contains NO AI-calling logic itself. It only:
  1. Looks up the session (delegates to session_store.py).
  2. Builds a prompt string (plain string formatting -- not an AI call).
  3. Delegates the actual AI call to gemini_client.py.
All Gemini communication stays inside gemini_client.py, exactly as
established in Step 5. session_store.py and gemini_client.py are
both unmodified by this step.
"""



from fastapi import APIRouter, HTTPException

import re

from app.services import session_store, gemini_client
from app.models.schemas import StudyPlanRequest, StudyPlanResponse

router = APIRouter()

def _build_study_plan_prompt(notes: str, days: int) -> str:
    return f"""
You are an expert study planner.

Create a study plan for EXACTLY {days} days.

STRICT RULES:

- Generate ALL {days} days.
- Use ONLY the uploaded notes.
- DO NOT write explanations.
- DO NOT write paragraphs.
- DO NOT describe any topic.
- ONLY write topic names.
- Keep every bullet point to 2–6 words.
- Make it look like a timetable.

Use EXACTLY this format:

# Day 1

## Focus
- Main topic

## Study
- Topic 1
- Topic 2
- Topic 3
- Topic 4

## Practice
- Program 1
- Program 2

## Revision
- Topic 1
- Topic 2

Repeat the same format until Day {days}.

Study Notes:

{notes}
"""


def _truncate_to_single_day(day_plan: str) -> str:
    """
    Defensive guard against the model ignoring the "generate ONLY
    Day {day}" instruction in the per-day prompt below and appending
    extra "## Day N" sections of its own anyway. Without this, a
    single over-eager response can inject days the user never asked
    for into the final plan -- e.g. asking for 4 days but seeing 7
    rendered, because one or more of the 4 calls returned more than
    one day's content.

    Keeps only the text up through the point right before the next
    "## Day" heading appears (if any); if the response correctly
    contained just one day, this is a no-op.
    """
    lines = day_plan.split("\n")
    if not lines:
        return day_plan

    truncated = [lines[0]]
    for line in lines[1:]:
        if re.match(r"^##\s+Day\s+\d+", line.strip(), re.IGNORECASE):
            break
        truncated.append(line)

    return "\n".join(truncated)


@router.post("/study-plan", response_model=StudyPlanResponse)
def generate_study_plan(request: StudyPlanRequest):

    session = session_store.get_session(request.session_id)

    if session is None:
        raise HTTPException(
            status_code=404,
            detail=f"No active session found for session_id '{request.session_id}'."
        )

    complete_plan = ""

    for day in range(1, request.days + 1):

        prompt = f"""
You are an expert study planner.

Generate ONLY Day {day} of a {request.days}-day study plan.

Rules:

- Generate ONLY Day {day}.
- Do NOT generate any other day.
- Use ONLY the uploaded notes.
- Divide the syllabus evenly across all {request.days} days.
- Do not repeat previous topics.
- Continue where the previous day would naturally stop.

Format:

## Day {day}

### Suggested Focus

### Topics to Cover

- Topic 1
- Topic 2
- Topic 3

### Practice

### Revision Tips

Study Notes:

{session.extracted_text}
"""

        try:
            day_plan = gemini_client.generate_response(
                prompt,
                max_tokens=2048,
            )
        except RuntimeError as error:
            raise HTTPException(status_code=502, detail=str(error))

        day_plan = _truncate_to_single_day(day_plan)
        complete_plan += day_plan + "\n\n"

    return StudyPlanResponse(
        session_id=request.session_id,
        study_plan=complete_plan,
    )
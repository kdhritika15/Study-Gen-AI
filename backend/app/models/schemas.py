"""
schemas.py
----------
Defines the "shape" of data that flows in and out of our API using
Pydantic models. FastAPI uses these to:
  1. Validate responses automatically.
  2. Generate accurate example schemas in the /docs Swagger UI.

We'll keep adding models here as we build more features (Q&A,
summary, quiz, etc.) in later steps.
"""

from pydantic import BaseModel, Field


class UploadResponse(BaseModel):
    """
    Response returned after successfully uploading and extracting
    text from a PDF (or text) file.

    `session_id` is the key the frontend must hold onto and send
    with every future request (Q&A, summary, quiz, etc.) that
    needs to reference this uploaded document.
    """

    session_id: str
    filename: str
    extracted_text: str
    character_count: int


class SessionData(BaseModel):
    """
    Represents everything we keep in memory for one uploaded
    document. This is the "row" shape stored in session_store.py.
    """

    session_id: str
    filename: str
    extracted_text: str
    created_at: str


class SessionResponse(BaseModel):
    """
    Response returned when a client fetches session info via
    GET /session/{session_id}.

    Note: this deliberately does NOT include the full
    extracted_text. GET /session is meant as a lightweight
    "does this session still exist / what is it" check, not a
    way to re-fetch the whole document text.
    """

    session_id: str
    filename: str
    character_count: int
    created_at: str


class DeleteSessionResponse(BaseModel):
    """
    Response returned after successfully deleting a session.
    """

    session_id: str
    deleted: bool


class AskRequest(BaseModel):
    """
    Request body for POST /ask.

    session_id identifies which uploaded document's notes to answer
    from. question is the student's free-text question about them.
    """

    session_id: str
    question: str


class AskResponse(BaseModel):
    """
    Response body for POST /ask.

    Echoes back session_id and question alongside Gemini's answer,
    so the frontend can display them together without needing to
    keep separate local state in sync.
    """

    session_id: str
    question: str
    answer: str


class SummaryRequest(BaseModel):
    """
    Request body for POST /summary.

    Only session_id is needed — unlike /ask, there's no question
    field, since a summary covers the whole document rather than
    answering something specific about it.
    """

    session_id: str


class SummaryResponse(BaseModel):
    """
    Response body for POST /summary.

    Echoes back session_id alongside Gemini's generated summary, so
    the frontend can display them together without needing to keep
    separate local state in sync (same pattern as AskResponse).
    """

    session_id: str
    summary: str


class QuizRequest(BaseModel):
    """
    Request body for POST /quiz.

    number_of_questions defaults to 5 and is capped to a sensible
    range (1-20) so a mistaken huge number can't trigger an
    excessively long/expensive Gemini call.
    """

    session_id: str
    number_of_questions: int = Field(default=5, ge=1, le=20)


class QuizQuestion(BaseModel):
    """
    A single multiple-choice quiz question.

    options is a dict with exactly the keys "A", "B", "C", "D"
    mapping to each option's text. correct_answer holds one of
    those same letter keys, identifying the right option.
    """

    question: str
    options: dict[str, str]
    correct_answer: str


class QuizResponse(BaseModel):
    """
    Response body for POST /quiz.

    quiz is a list of QuizQuestion objects, parsed from Gemini's
    JSON reply (see _parse_quiz_response() in app/routers/quiz.py).
    """

    session_id: str
    quiz: list[QuizQuestion]


class FlashcardRequest(BaseModel):
    """
    Request body for POST /flashcards.

    number_of_flashcards defaults to 5 and is capped to a sensible
    range (1-30) so a mistaken huge number can't trigger an
    excessively long/expensive Gemini call. Flashcards are simpler
    per-item than quiz questions, so the cap is a bit higher than
    QuizRequest's.
    """

    session_id: str
    number_of_flashcards: int = Field(default=5, ge=1, le=30)


class Flashcard(BaseModel):
    """
    A single flashcard: a front (question/term) and a back
    (answer/definition), both grounded in the uploaded notes.
    """

    front: str
    back: str


class FlashcardResponse(BaseModel):
    """
    Response body for POST /flashcards.

    flashcards is a list of Flashcard objects, parsed from Gemini's
    JSON reply (see _parse_flashcard_response() in
    app/routers/flashcards.py).
    """

    session_id: str
    flashcards: list[Flashcard]


class StudyPlanRequest(BaseModel):
    """
    Request body for POST /study-plan.

    days defaults to 7 and is capped to a sensible range (1-30) so
    a mistaken huge number can't trigger an excessively long/
    expensive Gemini call.
    """

    session_id: str
    days: int = Field(default=7, ge=1, le=30)


class StudyPlanResponse(BaseModel):
    """
    Response body for POST /study-plan.

    study_plan is a single block of plain text (Gemini's day-by-day
    schedule) -- unlike /quiz and /flashcards, this feature's output
    is prose, not a structured list, so no JSON parsing is involved
    (same pattern as AskResponse.answer and SummaryResponse.summary).
    """

    session_id: str
    study_plan: str
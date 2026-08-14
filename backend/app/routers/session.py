"""
session.py
-----------
Defines endpoints for interacting with an existing session:
  - GET    /session/{session_id}   -> check a session exists / get its info
  - DELETE /session/{session_id}    -> remove a session from memory

This router contains NO storage logic itself — it delegates to
app/services/session_store.py and is only responsible for turning
the result into the correct HTTP response (200, 404, etc.).
"""

from fastapi import APIRouter, HTTPException

from app.services import session_store
from app.models.schemas import SessionResponse, DeleteSessionResponse

router = APIRouter()


@router.get("/session/{session_id}", response_model=SessionResponse)
def get_session_info(session_id: str):
    """
    Returns basic info about a session (filename, character count,
    creation time) without the full extracted text — useful for the
    frontend to confirm a session is still valid before, say,
    showing the "ask a question" UI.
    """
    session = session_store.get_session(session_id)

    if session is None:
        raise HTTPException(
            status_code=404,
            detail=f"Session '{session_id}' was not found. "
                   "It may have expired, been deleted, or the server "
                   "may have restarted (sessions are stored in memory "
                   "only). Please upload your notes again.",
        )

    return SessionResponse(
        session_id=session.session_id,
        filename=session.filename,
        character_count=len(session.extracted_text),
        created_at=session.created_at,
    )


@router.delete("/session/{session_id}", response_model=DeleteSessionResponse)
def remove_session(session_id: str):
    """
    Deletes a session from memory. Useful for a "Start Over" or
    "Clear Notes" action in the frontend.
    """
    was_deleted = session_store.delete_session(session_id)

    if not was_deleted:
        raise HTTPException(
            status_code=404,
            detail=f"Session '{session_id}' was not found. "
                   "It may have already been deleted or never existed.",
        )

    return DeleteSessionResponse(session_id=session_id, deleted=True)
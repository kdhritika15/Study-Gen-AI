"""
session_store.py
------------------
An in-memory "database" for storing extracted note text between
requests, keyed by a unique session ID.

Design notes:
- This is just a Python dictionary living in the server process's
  memory. There is NO persistence: if the server restarts, all
  sessions are gone. That's intentional per this project's scope
  (no database required).
- This file knows nothing about HTTP. It doesn't raise
  HTTPException or know what a "request" is — it just manages data.
  The routers that call this file are responsible for turning its
  results (or the absence of a result) into proper HTTP responses.
- In a real multi-server production deployment, an in-memory dict
  like this wouldn't be shared across server instances. For an
  academic project running as a single backend process, it's the
  right level of simplicity.
"""

import uuid
from datetime import datetime, timezone
from typing import Optional

from app.models.schemas import SessionData

# The in-memory store itself: a dictionary mapping
# session_id (str) -> SessionData
_sessions: dict[str, SessionData] = {}


def create_session(filename: str, extracted_text: str) -> str:
    """
    Creates a new session, stores the extracted text under a fresh
    unique ID, and returns that ID.
    """
    session_id = str(uuid.uuid4())

    _sessions[session_id] = SessionData(
        session_id=session_id,
        filename=filename,
        extracted_text=extracted_text,
        created_at=datetime.now(timezone.utc).isoformat(),
    )

    return session_id


def get_session(session_id: str) -> Optional[SessionData]:
    """
    Retrieves a session by ID. Returns None if it doesn't exist —
    the caller (a router) decides how to respond to that (e.g. 404).
    """
    return _sessions.get(session_id)


def delete_session(session_id: str) -> bool:
    """
    Deletes a session by ID. Returns True if it existed and was
    deleted, False if there was nothing to delete.
    """
    if session_id in _sessions:
        del _sessions[session_id]
        return True
    return False
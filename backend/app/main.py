"""
main.py
-------
Entry point of the FastAPI application. This is the file Uvicorn
runs to start the server.

Responsibilities of this file (and ONLY these):
1. Create the FastAPI app instance.
2. Configure CORS so the future React frontend can call this API.
3. Wire up routers/endpoints.

Business logic (PDF extraction, Claude calls, etc.) does NOT belong
here — it will live in app/services/ and app/routers/ as we build
those in later steps. Keeping main.py thin makes the app easy to
navigate and grade.
"""

import logging
from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

from app.config import settings
from app.routers import upload, session, ask, summary, quiz, flashcards, study_plan

# Ensures logger.error(...) calls anywhere in the app (e.g. in
# gemini_client.py) actually print to your terminal.
logging.basicConfig(level=logging.INFO)

app = FastAPI(title=settings.APP_NAME)

# CORS (Cross-Origin Resource Sharing):
# The React frontend (running on a different port, e.g. 5173) needs
# explicit permission from the backend to send it requests from the
# browser. Without this, the browser blocks the requests for security
# reasons. We only allow the configured frontend origin — not "*" —
# which is a safer default even for an academic project.
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_ORIGIN],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Registering routers adds their endpoints to this app. main.py
# doesn't know or care HOW each router works internally — only
# that it exists. Currently registered (all 7 core features complete
# as of Step 10):
#   - upload.router  -> POST /upload
#   - session.router   -> GET /session/{id}, DELETE /session/{id}
#   - ask.router         -> POST /ask       (Step 6: Q&A about uploaded notes)
#   - summary.router      -> POST /summary   (Step 7: AI summary of uploaded notes)
#   - quiz.router           -> POST /quiz     (Step 8: AI quiz generation)
#   - flashcards.router      -> POST /flashcards  (Step 9: AI flashcard generation)
#   - study_plan.router       -> POST /study-plan  (Step 10: AI personalized study plan)
app.include_router(upload.router)
app.include_router(session.router)
app.include_router(ask.router)
app.include_router(summary.router)
app.include_router(quiz.router)
app.include_router(flashcards.router)
app.include_router(study_plan.router)


@app.get("/health")
def health_check():
    """
    Health-check endpoint.

    Not one of the 7 core features — this is an operational endpoint
    used to verify the server is up and responding. Useful for local
    testing now, and later for Docker/AWS App Runner health checks.
    """
    return {
        "status": "ok",
        "app_name": settings.APP_NAME,
        "environment": settings.APP_ENV,
    }


# ---------------------------------------------------------------------------
# Serve the built React frontend from this same FastAPI app/deployment.
#
# WHY: rather than deploying the frontend and backend as two separate AWS
# resources (e.g. S3+CloudFront for the frontend, Elastic Beanstalk for the
# backend), the frontend's production build (frontend/dist/, produced by
# `npm run build`) is copied into backend/static/ before deployment. This
# single FastAPI app then serves BOTH the API (all routers above) AND the
# frontend's HTML/JS/CSS — so one Elastic Beanstalk deployment covers the
# whole app.
#
# This block is placed at the BOTTOM of main.py, after every API router is
# registered, so an incoming request checks /upload, /ask, /health, etc.
# FIRST, and only falls through to serving frontend files if nothing above
# matched. This ordering matters: without it, a catch-all route could
# accidentally swallow real API requests.
#
# If backend/static/ doesn't exist (e.g. during local development, where
# you run the frontend separately via `npm run dev` on port 5173), this
# block does nothing — the API-only backend still works exactly as before.
# ---------------------------------------------------------------------------
_frontend_dist = Path(__file__).resolve().parent.parent / "static"

if _frontend_dist.exists():
    # Serves built assets (JS/CSS bundles, images) directly, e.g.
    # /assets/index-abc123.js -> backend/static/assets/index-abc123.js
    app.mount("/assets", StaticFiles(directory=_frontend_dist / "assets"), name="assets")

    @app.get("/{full_path:path}")
    def serve_frontend(full_path: str):
        """
        Catch-all for the frontend's client-side routes.

        React Router (createBrowserRouter) handles navigation entirely in
        the browser — but if someone directly loads or refreshes a URL
        like /some-page, the BROWSER makes a real HTTP request for that
        path, which no backend route explicitly defines. Without this
        catch-all, that would 404. Instead, we always return index.html
        for any path that isn't a real API route (already matched above)
        or a real static asset file — React Router then takes over in the
        browser and renders the correct page from that path.
        """
        requested_file = _frontend_dist / full_path
        if full_path and requested_file.is_file():
            return FileResponse(requested_file)
        return FileResponse(_frontend_dist / "index.html")
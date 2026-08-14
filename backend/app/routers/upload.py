"""
upload.py
---------
Defines the POST /upload endpoint.

Responsibility of this file: handle the HTTP side of file upload
(receiving the file, basic validation, error responses) and DELEGATE
the actual text-extraction work to app/services/pdf_extractor.py.
No PDF-parsing logic should live here.
"""

from fastapi import APIRouter, UploadFile, File, HTTPException

from app.services.pdf_extractor import extract_text_from_pdf
from app.services import session_store
from app.models.schemas import UploadResponse

router = APIRouter()


@router.post("/upload", response_model=UploadResponse)
async def upload_pdf(file: UploadFile = File(...)):
    """
    Accepts a PDF file upload, extracts its text, stores it in an
    in-memory session, and returns the session ID along with the
    extracted text as JSON.

    The file itself is processed entirely in memory and never saved
    to disk. The EXTRACTED TEXT is kept in memory (via session_store)
    for the duration of the session, so later requests (Q&A, summary,
    quiz, etc.) can reference it via session_id instead of re-uploading.
    """

    # --- Basic validation ---
    if file.content_type != "application/pdf":
        raise HTTPException(
            status_code=400,
            detail="Only PDF files are supported. Please upload a .pdf file.",
        )

    # --- Read the uploaded file into memory as raw bytes ---
    pdf_bytes = await file.read()

    if len(pdf_bytes) == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    # --- Delegate extraction to the service layer ---
    try:
        extracted_text = extract_text_from_pdf(pdf_bytes)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))

    if not extracted_text:
        raise HTTPException(
            status_code=422,
            detail="No extractable text was found in this PDF "
                   "(it may be a scanned image without a text layer).",
        )

    # --- Store the extracted text in memory, tied to a new session ID ---
    session_id = session_store.create_session(
        filename=file.filename,
        extracted_text=extracted_text,
    )

    return UploadResponse(
        session_id=session_id,
        filename=file.filename,
        extracted_text=extracted_text,
        character_count=len(extracted_text),
    )
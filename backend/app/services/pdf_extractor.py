"""
pdf_extractor.py
-----------------
Pure text-extraction logic using PyMuPDF (imported as `fitz`).

This file knows nothing about HTTP, FastAPI, or requests — it just
takes raw PDF bytes in and returns plain text out. Keeping it
"pure" like this makes it easy to test on its own and easy to swap
out later if we ever needed a different PDF library.
"""

import fitz  # PyMuPDF


def extract_text_from_pdf(pdf_bytes: bytes) -> str:
    """
    Extracts and returns all text from a PDF's raw bytes.

    Args:
        pdf_bytes: The raw binary content of an uploaded PDF file.

    Returns:
        A single string containing the text of every page,
        separated by double newlines.

    Raises:
        ValueError: If the file cannot be opened/parsed as a PDF.
    """
    try:
        # "stream" tells PyMuPDF to read the PDF from bytes in memory
        # rather than from a file path on disk — important because we
        # never save uploaded files to disk (no persistent storage).
        document = fitz.open(stream=pdf_bytes, filetype="pdf")
    except Exception as error:
        raise ValueError(f"Could not read PDF file: {error}")

    pages_text = []
    for page in document:
        pages_text.append(page.get_text())

    document.close()

    full_text = "\n\n".join(pages_text).strip()
    return full_text

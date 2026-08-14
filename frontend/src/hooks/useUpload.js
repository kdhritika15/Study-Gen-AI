/**
 * useUpload.js
 * -------------
 * Owns all state and logic for the PDF upload feature:
 *   - the currently selected file
 *   - upload status ("idle" | "loading" | "success" | "error")
 *   - the actual POST /upload call
 *
 * This is the ONLY place in the frontend that calls POST /upload —
 * UploadForm.jsx and Home.jsx just read state from this hook and
 * call the functions it exposes. This mirrors the backend's rule
 * that gemini_client.py is the only file that talks to Gemini: one
 * hook, one place that knows how to reach this endpoint.
 *
 * Uses the shared apiClient from src/api/apiClient.js — no separate
 * axios instance is created here.
 */

import { useState, useCallback } from "react";
import apiClient from "../api/apiClient";

const STATUS = {
  IDLE: "idle",
  LOADING: "loading",
  SUCCESS: "success",
  ERROR: "error",
};

export default function useUpload() {
  const [file, setFile] = useState(null);
  const [status, setStatus] = useState(STATUS.IDLE);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null); // { sessionId, filename, characterCount }

  // Called when the user picks a file in the <input type="file">.
  // Resets any previous result/error so stale success/error messages
  // don't linger after choosing a new file.
  const selectFile = useCallback((selectedFile) => {
    setFile(selectedFile);
    setStatus(STATUS.IDLE);
    setError(null);
    setResult(null);
  }, []);

  // Performs the actual upload. Kept separate from selectFile so the
  // UI can choose a file and submit as two distinct user actions.
  const upload = useCallback(async () => {
    if (!file) {
      setStatus(STATUS.ERROR);
      setError("Please choose a PDF file first.");
      return;
    }

    setStatus(STATUS.LOADING);
    setError(null);

    const formData = new FormData();
    formData.append("file", file);

    try {
      // apiClient auto-detects FormData and sets the correct
      // multipart/form-data Content-Type (with boundary) itself —
      // we don't set headers manually here, avoiding duplicated
      // request-building logic.
      const response = await apiClient.post("/upload", formData);

      setResult({
        sessionId: response.data.session_id,
        filename: response.data.filename,
        characterCount: response.data.character_count,
      });
      setStatus(STATUS.SUCCESS);
    } catch (err) {
      // Mirrors the backend's own error-detail pattern: FastAPI
      // returns { detail: "..." } on failure (400/422/etc.), so we
      // surface that message directly when present.
      const backendMessage = err.response?.data?.detail;
      setError(backendMessage || "Upload failed. Please try again.");
      setStatus(STATUS.ERROR);
    }
  }, [file]);

  return {
    file,
    selectFile,
    upload,
    status,
    error,
    result,
    isLoading: status === STATUS.LOADING,
  };
}
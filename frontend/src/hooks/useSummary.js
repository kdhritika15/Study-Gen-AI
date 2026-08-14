/**
 * useSummary.js
 * --------------
 * Owns all state and logic for the Summary feature:
 *   - status ("idle" | "loading" | "success" | "error")
 *   - the actual POST /summary call
 *
 * This is the ONLY place in the frontend that calls POST /summary —
 * SummaryButton.jsx and Home.jsx just read state from this hook and
 * call the function it exposes. Same pattern as useUpload.js and
 * useAsk.js.
 *
 * Takes sessionId as a parameter, exactly like useAsk.js — this hook
 * has no code path that accepts a session ID typed by the user; it
 * only ever uses whatever Home.jsx supplies from the completed
 * upload.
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

export default function useSummary(sessionId) {
  const [status, setStatus] = useState(STATUS.IDLE);
  const [error, setError] = useState(null);
  const [summary, setSummary] = useState(null);

  const generateSummary = useCallback(async () => {
    if (!sessionId) {
      setStatus(STATUS.ERROR);
      setError("No active session. Please upload a document first.");
      return;
    }

    setStatus(STATUS.LOADING);
    setError(null);

    try {
      const response = await apiClient.post("/summary", {
        session_id: sessionId,
      });

      setSummary(response.data.summary);
      setStatus(STATUS.SUCCESS);
    } catch (err) {
      // Same error-detail pattern as useUpload.js/useAsk.js: surface
      // the backend's own { detail: "..." } message when present.
      const backendMessage = err.response?.data?.detail;
      setError(backendMessage || "Something went wrong. Please try again.");
      setStatus(STATUS.ERROR);
    }
  }, [sessionId]);

  return {
    generateSummary,
    status,
    error,
    summary,
    isLoading: status === STATUS.LOADING,
  };
}
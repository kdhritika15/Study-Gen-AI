/**
 * useAsk.js
 * ----------
 * Owns all state and logic for the Ask AI feature:
 *   - the current question text
 *   - status ("idle" | "loading" | "success" | "error")
 *   - the actual POST /ask call
 *
 * This is the ONLY place in the frontend that calls POST /ask —
 * AskForm.jsx and Home.jsx just read state from this hook and call
 * the functions it exposes. Same pattern as useUpload.js for the
 * upload feature.
 *
 * Takes sessionId as a parameter rather than looking it up itself
 * or asking the user for it — the caller (Home.jsx) is responsible
 * for supplying it, sourced from the completed upload's result.
 * This is what makes "never ask the user to manually type the
 * session ID" possible: this hook simply has no code path that
 * accepts one from a form field.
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

export default function useAsk(sessionId) {
  const [question, setQuestion] = useState("");
  const [status, setStatus] = useState(STATUS.IDLE);
  const [error, setError] = useState(null);
  const [answer, setAnswer] = useState(null);

  const ask = useCallback(async () => {
    if (!sessionId) {
      setStatus(STATUS.ERROR);
      setError("No active session. Please upload a document first.");
      return;
    }

    if (!question.trim()) {
      setStatus(STATUS.ERROR);
      setError("Please type a question first.");
      return;
    }

    setStatus(STATUS.LOADING);
    setError(null);

    try {
      const response = await apiClient.post("/ask", {
        session_id: sessionId,
        question: question.trim(),
      });

      setAnswer(response.data.answer);
      setStatus(STATUS.SUCCESS);
    } catch (err) {
      // Mirrors useUpload.js's error handling: surface the backend's
      // own { detail: "..." } message when present (e.g. 404 for an
      // expired session, 502 for a Gemini failure).
      const backendMessage = err.response?.data?.detail;
      setError(backendMessage || "Something went wrong. Please try again.");
      setStatus(STATUS.ERROR);
    }
  }, [sessionId, question]);

  return {
    question,
    setQuestion,
    ask,
    status,
    error,
    answer,
    isLoading: status === STATUS.LOADING,
  };
}
/**
 * useStudyPlan
 * ------------
 * The only hook that calls POST /study-plan. Takes sessionId as an
 * argument (same pattern as useAsk, useSummary, useQuiz, useFlashcards) —
 * there is no field anywhere for the user to type a session ID.
 */

import { useState } from "react";
import apiClient from "../api/apiClient";

const MIN_DAYS = 1;
const MAX_DAYS = 30;
const DEFAULT_DAYS = 7;

export default function useStudyPlan(sessionId) {
  const [numDays, setNumDays] = useState(DEFAULT_DAYS);
  const [status, setStatus] = useState("idle"); // idle | loading | success | error
  const [error, setError] = useState(null);
  const [studyPlan, setStudyPlan] = useState(null);

  const isLoading = status === "loading";

  const isValidNumDays = (value) =>
    Number.isInteger(value) && value >= MIN_DAYS && value <= MAX_DAYS;

  const generateStudyPlan = async () => {
    if (!sessionId) {
      setStatus("error");
      setError("Please upload a PDF before generating a study plan.");
      return;
    }

    if (!isValidNumDays(numDays)) {
      setStatus("error");
      setError(`Number of days must be a whole number between ${MIN_DAYS} and ${MAX_DAYS}.`);
      return;
    }

    setStatus("loading");
    setError(null);

    try {
      const response = await apiClient.post("/study-plan", {
        session_id: sessionId,
        num_days: numDays,
      });

      // ⚠️ Adjust to whichever key your backend actually returns.
      const plan =
        response?.data?.study_plan ??
        response?.data?.studyPlan ??
        response?.data?.plan ??
        null;

      if (!plan) {
        throw new Error("Received an empty study plan from the server.");
      }

      setStudyPlan(plan);
      setStatus("success");
    } catch (err) {
      setError(
        err?.response?.data?.detail ||
          err?.response?.data?.message ||
          err?.message ||
          "Failed to generate study plan. Please try again."
      );
      setStatus("error");
    }
  };

  return {
    numDays,
    setNumDays,
    generateStudyPlan,
    status,
    error,
    studyPlan,
    isLoading,
    minDays: MIN_DAYS,
    maxDays: MAX_DAYS,
  };
}
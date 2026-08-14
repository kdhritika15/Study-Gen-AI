/**
 * useQuiz.js
 * -----------
 * Owns all state and logic for the Quiz feature:
 *   - generation status ("idle" | "loading" | "success" | "error")
 *   - the normalized question list
 *   - the user's selected answers
 *   - whether the quiz has been submitted
 *   - the computed score
 *
 * This is the ONLY place in the frontend that calls POST /quiz —
 * QuizButton.jsx, QuizQuestion.jsx, QuizResult.jsx, and Home.jsx
 * just read state from this hook and call the functions it exposes.
 * Same pattern as useUpload.js/useAsk.js/useSummary.js.
 *
 * Takes sessionId as a parameter — no code path here accepts a
 * session ID typed by the user.
 *
 * Uses the shared apiClient from src/api/apiClient.js — no separate
 * axios instance is created here.
 *
 * IMPORTANT (see chat explanation): the real backend (Step 8) returns
 *   { session_id, quiz: [{ question, options: {A,B,C,D}, correct_answer }] }
 * -- NOT the { questions: [...] } / array-options / "explanation" shape
 * described in the Step 15 prompt. This hook normalizes the real
 * response's options object into an array of { key, text } pairs so
 * QuizQuestion/QuizResult can render them as a simple list, and
 * "explanation" is treated as optional (the real backend doesn't
 * send one) rather than assumed to exist. Scoring happens entirely
 * here, client-side, using the already-fetched correct_answer values
 * -- no second backend call is made after generation.
 */

import { useState, useCallback } from "react";
import apiClient from "../api/apiClient";

const STATUS = {
  IDLE: "idle",
  LOADING: "loading",
  SUCCESS: "success",
  ERROR: "error",
};

const OPTION_KEYS = ["A", "B", "C", "D"];

// Converts the backend's { A: "...", B: "...", C: "...", D: "..." }
// options object into an ordered array of { key, text } pairs, which
// is easier for QuizQuestion to render as a list of radio options.
function normalizeOptions(optionsObject) {
  return OPTION_KEYS.filter((key) => key in optionsObject).map((key) => ({
    key,
    text: optionsObject[key],
  }));
}

export default function useQuiz(sessionId) {
  const [numQuestions, setNumQuestions] = useState(5);
  const [status, setStatus] = useState(STATUS.IDLE);
  const [error, setError] = useState(null);
  const [questions, setQuestions] = useState([]); // [{ question, options: [{key,text}], correctAnswer, explanation }]
  const [selectedAnswers, setSelectedAnswers] = useState({}); // { [questionIndex]: optionKey }
  const [submitted, setSubmitted] = useState(false);

  const generateQuiz = useCallback(async () => {
    if (!sessionId) {
      setStatus(STATUS.ERROR);
      setError("No active session. Please upload a document first.");
      return;
    }

    setStatus(STATUS.LOADING);
    setError(null);
    setSubmitted(false);
    setSelectedAnswers({});

    try {
      const response = await apiClient.post("/quiz", {
        session_id: sessionId,
        // Matches the backend's QuizRequest validation range (1-20);
        // clamped here too so an invalid value can't slip through.
        number_of_questions: Math.min(20, Math.max(1, numQuestions)),
      });

      const normalized = response.data.quiz.map((item) => ({
        question: item.question,
        options: normalizeOptions(item.options),
        correctAnswer: item.correct_answer,
        // The real backend doesn't send this field -- kept optional
        // so QuizResult can show it IF a future backend change adds
        // it, without breaking today.
        explanation: item.explanation ?? null,
      }));

      setQuestions(normalized);
      setStatus(STATUS.SUCCESS);
    } catch (err) {
      const backendMessage = err.response?.data?.detail;
      setError(backendMessage || "Something went wrong. Please try again.");
      setStatus(STATUS.ERROR);
    }
  }, [sessionId, numQuestions]);

  // Only allowed before submission -- mirrors the requirement that
  // only one option per question can be selected, and locks answers
  // in place once submitted.
  const selectAnswer = useCallback(
    (questionIndex, optionKey) => {
      if (submitted) return;
      setSelectedAnswers((previous) => ({ ...previous, [questionIndex]: optionKey }));
    },
    [submitted],
  );

  const submitQuiz = useCallback(() => {
    setSubmitted(true);
  }, []);

  // Score is derived, not stored separately -- always consistent
  // with the current questions/selectedAnswers, computed entirely on
  // the frontend with no additional backend call.
  const correctCount = questions.reduce((count, q, index) => {
    return selectedAnswers[index] === q.correctAnswer ? count + 1 : count;
  }, 0);
  const totalQuestions = questions.length;
  const wrongCount = submitted ? totalQuestions - correctCount : 0;

  return {
    generateQuiz,
    status,
    error,
    isLoading: status === STATUS.LOADING,
    questions,
    selectedAnswers,
    selectAnswer,
    submitted,
    submitQuiz,
    score: correctCount,
    totalQuestions,
    wrongCount,
    numQuestions,
    setNumQuestions,
  };
}
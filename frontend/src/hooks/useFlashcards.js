/**
 * useFlashcards.js
 * ------------------
 * Owns all state and logic for the Flashcards feature:
 *   - selected number of flashcards to generate (5/10/15/20)
 *   - generation status ("idle" | "loading" | "success" | "error")
 *   - the flashcard list
 *   - which card is currently shown (index)
 *   - whether the current card is flipped
 *
 * This is the ONLY place in the frontend that calls POST /flashcards
 * -- every flashcards component just reads state from this hook and
 * calls the functions it exposes. Same pattern as useUpload.js/
 * useAsk.js/useSummary.js/useQuiz.js.
 *
 * Takes sessionId as a parameter -- no code path here accepts a
 * session ID typed by the user.
 *
 * Uses the shared apiClient from src/api/apiClient.js -- no separate
 * axios instance is created here.
 *
 * Matches the real backend contract exactly:
 *   Request:  { session_id, number_of_flashcards }
 *   Response: { session_id, flashcards: [{ front, back }] }
 */

import { useState, useCallback } from "react";
import apiClient from "../api/apiClient";

const STATUS = {
  IDLE: "idle",
  LOADING: "loading",
  SUCCESS: "success",
  ERROR: "error",
};

export default function useFlashcards(sessionId) {
  const [numberOfFlashcards, setNumberOfFlashcards] = useState(5);
  const [status, setStatus] = useState(STATUS.IDLE);
  const [error, setError] = useState(null);
  const [flashcards, setFlashcards] = useState([]); // [{ front, back }]
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  const generateFlashcards = useCallback(async () => {
    if (!sessionId) {
      setStatus(STATUS.ERROR);
      setError("No active session. Please upload a document first.");
      return;
    }

    setStatus(STATUS.LOADING);
    setError(null);
    setCurrentIndex(0);
    setIsFlipped(false);

    try {
      const response = await apiClient.post("/flashcards", {
        session_id: sessionId,
        number_of_flashcards: numberOfFlashcards,
      });

      setFlashcards(response.data.flashcards);
      setStatus(STATUS.SUCCESS);
    } catch (err) {
      // Same error-detail pattern as every other hook in this app:
      // surface the backend's own { detail: "..." } message when
      // present (e.g. 404 for an expired session, 502 for a Gemini
      // failure).
      const backendMessage = err.response?.data?.detail;
      setError(backendMessage || "Something went wrong. Please try again.");
      setStatus(STATUS.ERROR);
    }
  }, [sessionId, numberOfFlashcards]);

  const flipCard = useCallback(() => {
    setIsFlipped((previous) => !previous);
  }, []);

  // Navigating to a different card always shows its front first --
  // resetting the flip state avoids showing a stale "back" side for
  // a card the user hasn't flipped yet.
  const goToNext = useCallback(() => {
    setCurrentIndex((previous) => Math.min(previous + 1, flashcards.length - 1));
    setIsFlipped(false);
  }, [flashcards.length]);

  const goToPrevious = useCallback(() => {
    setCurrentIndex((previous) => Math.max(previous - 1, 0));
    setIsFlipped(false);
  }, []);

  return {
    numberOfFlashcards,
    setNumberOfFlashcards,
    generateFlashcards,
    status,
    error,
    isLoading: status === STATUS.LOADING,
    flashcards,
    currentIndex,
    currentCard: flashcards[currentIndex] ?? null,
    totalCards: flashcards.length,
    isFlipped,
    flipCard,
    goToNext,
    goToPrevious,
    hasNext: currentIndex < flashcards.length - 1,
    hasPrevious: currentIndex > 0,
  };
}
/**
 * FlashcardButton.jsx
 * ---------------------
 * Button for generating flashcards.
 */

import { Sparkles } from "lucide-react";
import LoadingSpinner from "../common/LoadingSpinner";

export default function FlashcardButton({
  isLoading,
  onClick,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={isLoading}
      className="btn-primary flex items-center justify-center gap-2"
    >
      {isLoading ? (
        <LoadingSpinner />
      ) : (
        <Sparkles className="h-4 w-4" strokeWidth={2.25} />
      )}

      {isLoading ? "Generating..." : "Generate Flashcards"}
    </button>
  );
}
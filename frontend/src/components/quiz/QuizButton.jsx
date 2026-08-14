/**
 * QuizButton.jsx
 * ----------------
 * Generic button used for Generate Quiz and Submit Quiz.
 */

import { Sparkles } from "lucide-react";
import LoadingSpinner from "../common/LoadingSpinner";

export default function QuizButton({
  label,
  loadingLabel,
  isLoading,
  disabled,
  onClick,
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || isLoading}
      className="btn-primary flex items-center justify-center gap-2"
    >
      {isLoading ? (
        <LoadingSpinner />
      ) : (
        <Sparkles className="h-4 w-4" strokeWidth={2.25} />
      )}

      {isLoading ? loadingLabel : label}
    </button>
  );
}
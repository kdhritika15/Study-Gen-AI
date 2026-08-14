/**
 * StudyPlanButton
 * ----------------
 * Mirrors QuizButton / SummaryButton / FlashcardButton styling and
 * props. (Previously missing its loading spinner — now consistent
 * with every other primary button in the app.)
 */

import { CalendarDays, Sparkles } from "lucide-react";
import LoadingSpinner from "../common/LoadingSpinner";

export default function StudyPlanButton({
  label = "Generate Study Plan",
  loadingLabel = "Generating...",
  isLoading,
  disabled,
  onClick,
}) {
  return (
    <button type="button" onClick={onClick} disabled={isLoading || disabled} className="btn-primary flex items-center justify-center gap-2">
      {isLoading ? <LoadingSpinner /> : <Sparkles className="h-4 w-4" strokeWidth={2.25} />}
      {isLoading ? loadingLabel : label}
    </button>
  );
}
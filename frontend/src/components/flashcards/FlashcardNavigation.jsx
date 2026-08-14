/**
 * FlashcardNavigation.jsx
 * -------------------------
 * Previous / Next buttons plus the "Card X of Y" indicator. Purely
 * presentational — receives the current position, total count, the
 * two navigation callbacks, and whether each direction is available,
 * all as props from Home.jsx (sourced from useFlashcards).
 */

import { ChevronLeft, ChevronRight } from "lucide-react";

export default function FlashcardNavigation({
  currentIndex,
  totalCards,
  onPrevious,
  onNext,
  hasPrevious,
  hasNext,
}) {
  return (
    <div className="mt-4 flex items-center justify-between">
      <button
        type="button"
        onClick={onPrevious}
        disabled={!hasPrevious}
        className="btn-secondary gap-1 px-3 py-1.5 text-sm"
      >
        <ChevronLeft className="h-3.5 w-3.5" strokeWidth={2.25} />
        Previous
      </button>

      <p className="text-sm text-[color:var(--color-ink-soft)]">
        Card {currentIndex + 1} of {totalCards}
      </p>

      <button
        type="button"
        onClick={onNext}
        disabled={!hasNext}
        className="btn-secondary gap-1 px-3 py-1.5 text-sm"
      >
        Next
        <ChevronRight className="h-3.5 w-3.5" strokeWidth={2.25} />
      </button>
    </div>
  );
}
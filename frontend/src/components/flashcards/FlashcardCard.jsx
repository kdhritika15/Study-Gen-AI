/**
 * FlashcardCard.jsx
 * -------------------
 * Renders a single flashcard with a smooth 3D flip animation between
 * its front (question/term) and back (answer/definition). Flipping
 * is triggered either by clicking the card itself or by the
 * "Flip Card" button. Purely presentational — receives the card
 * data and flip state as props from Home.jsx (sourced from
 * useFlashcards).
 */

import { RotateCcw } from "lucide-react";

export default function FlashcardCard({ card, isFlipped, onFlip }) {
  if (!card) return null;

  return (
    <div>
      <div
        onClick={onFlip}
        role="button"
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") onFlip();
        }}
        className="group relative h-56 w-full cursor-pointer select-none"
        style={{ perspective: "1000px" }}
      >
        <div
          className="relative h-full w-full transition-transform duration-500"
          style={{
            transformStyle: "preserve-3d",
            transform: isFlipped ? "rotateY(180deg)" : "rotateY(0deg)",
          }}
        >
          {/* Front */}
          <div
            className="absolute inset-0 flex items-center justify-center rounded-2xl border p-6 text-center transition-shadow duration-300 group-hover:shadow-lg"
            style={{
              backfaceVisibility: "hidden",
              borderColor: "var(--color-border)",
              background: "var(--color-surface)",
              boxShadow: "var(--shadow-card)",
            }}
          >
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[color:var(--color-ink-faint)]">
                Question
              </p>
              <p className="mt-2 text-base font-medium text-[color:var(--color-ink)]">{card.front}</p>
              <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-[color:var(--color-ink-faint)] opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                <RotateCcw className="h-3 w-3" strokeWidth={2.25} />
                Tap to flip
              </p>
            </div>
          </div>

          {/* Back */}
          <div
            className="absolute inset-0 flex items-center justify-center rounded-2xl border p-6 text-center transition-shadow duration-300 group-hover:shadow-lg"
            style={{
              backfaceVisibility: "hidden",
              transform: "rotateY(180deg)",
              borderColor: "var(--color-accent-200)",
              background: "var(--color-accent-50)",
            }}
          >
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[color:var(--color-accent-600)]">
                Answer
              </p>
              <p className="mt-2 text-base font-medium text-[color:var(--color-accent-800)]">{card.back}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-3 flex justify-center">
        <button type="button" onClick={onFlip} className="btn-secondary gap-1.5 px-3 py-1.5 text-sm">
          <RotateCcw className="h-3.5 w-3.5" strokeWidth={2.25} />
          Flip Card
        </button>
      </div>
    </div>
  );
}
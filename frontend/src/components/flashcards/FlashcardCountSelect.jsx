/**
 * FlashcardCountSelect.jsx
 * --------------------------
 * The dropdown for choosing how many flashcards to generate
 * (5 / 10 / 15 / 20, default 5). Purely presentational — receives
 * the current value and an onChange callback as props, contains no
 * API logic itself.
 */

import { Layers } from "lucide-react";

const OPTIONS = [5, 10, 15, 20];

export default function FlashcardCountSelect({ value, onChange, disabled }) {
  return (
    <div className="field-group">
      <label htmlFor="flashcard-count" className="field-label flex items-center gap-1.5">
        <Layers className="h-3.5 w-3.5" strokeWidth={2.25} />
        Number of flashcards
      </label>
      <select
        id="flashcard-count"
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        disabled={disabled}
        className="input-field"
      >
        {OPTIONS.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </div>
  );
}
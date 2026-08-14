/**
 * QuizQuestion.jsx
 * ------------------
 * Renders a single quiz question with its options as radio buttons,
 * during the answering phase (before submission). Purely
 * presentational — receives the question, the currently selected
 * option, and a callback for selecting an option, all as props.
 * Contains no API logic and no scoring logic.
 *
 * Only one option can be selected at a time because all options for
 * a question share the same radio `name` (scoped by questionIndex),
 * which is standard HTML radio-group behavior.
 */

import { CheckCircle2 } from "lucide-react";

export default function QuizQuestion({ questionNumber, question, selectedOption, onSelect }) {
  return (
    <div className="border-b py-4 last:border-b-0" style={{ borderColor: "var(--color-border-soft)" }}>
      <p className="text-sm font-medium text-[color:var(--color-ink)]">
        {questionNumber}. {question.question}
      </p>

      <div className="mt-3 space-y-1.5">
        {question.options.map((option) => {
          const checked = selectedOption === option.key;
          return (
            <label
              key={option.key}
              className={`flex cursor-pointer items-center justify-between gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm transition-all duration-150 ${
                checked
                  ? "border-[color:var(--color-accent-300)] bg-[color:var(--color-accent-50)] text-[color:var(--color-accent-800)] shadow-sm"
                  : "border-transparent text-[color:var(--color-ink-soft)] hover:translate-x-0.5 hover:bg-[color:var(--color-border-soft)]"
              }`}
            >
              <span className="flex items-start gap-2.5">
                <input
                  type="radio"
                  name={`question-${questionNumber}`}
                  checked={checked}
                  onChange={() => onSelect(option.key)}
                  className="mt-0.5 accent-[color:var(--color-accent-600)]"
                />
                <span>
                  <span className="font-medium">{option.key}.</span> {option.text}
                </span>
              </span>
              {checked && (
                <CheckCircle2
                  className="h-4 w-4 flex-none text-[color:var(--color-accent-600)]"
                  strokeWidth={2.25}
                />
              )}
            </label>
          );
        })}
      </div>
    </div>
  );
}
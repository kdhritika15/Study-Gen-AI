/**
 * StudyPlanDaysInput
 * -------------------
 * Numeric input for number of study days. Mirrors the pattern used
 * by the quiz "number of questions" input in Home.jsx.
 */

import { CalendarDays } from "lucide-react";

export default function StudyPlanDaysInput({ value, onChange, disabled, min = 1, max = 30 }) {
  const handleChange = (event) => {
    const raw = event.target.value;

    if (raw === "") {
      onChange("");
      return;
    }

    if (!/^\d+$/.test(raw)) {
      return;
    }

    onChange(Number(raw));
  };

  return (
    <div className="field-group">
      <label htmlFor="study-plan-num-days" className="field-label flex items-center gap-1.5">
        <CalendarDays className="h-3.5 w-3.5" strokeWidth={2.25} />
        Number of study days
      </label>
      <input
        id="study-plan-num-days"
        type="number"
        min={min}
        max={max}
        value={value}
        onChange={handleChange}
        disabled={disabled}
        className="input-field w-28"
      />
    </div>
  );
}
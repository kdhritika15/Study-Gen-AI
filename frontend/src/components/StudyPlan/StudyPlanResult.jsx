/**
 * StudyPlanResult
 * ----------------
 * Renders the returned study plan markdown with clear day-by-day
 * headings, bullets, and spacing. Mirrors SummaryResult / QuizResult
 * in accepting status/error/data props.
 *
 * The backend's per-day prompt (see app/routers/study_plan.py) always
 * asks Gemini for this exact structure, one block per day:
 *   ## Day <n>
 *   ### Suggested Focus
 *   ### Topics to Cover
 *   ### Practice
 *   ### Revision Tips
 * parseStudyPlan() below splits the returned markdown string along
 * those headings so each day can be rendered as its own labeled
 * card instead of one long undifferentiated block of prose (which
 * is what made it look like the Summary output). This only changes
 * how the already-fetched `studyPlan` string is displayed -- no
 * hook, prop, or API logic is touched. If the text doesn't match
 * the expected shape (e.g. a future prompt change, or the model
 * deviating from it), parsing quietly falls back to rendering the
 * raw markdown as before, so nothing ever breaks.
 */

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Target, ListChecks, Pencil, RotateCcw } from "lucide-react";

const SECTION_META = {
  "suggested focus": { label: "Focus", icon: Target },
  "topics to cover": { label: "Topics to cover", icon: ListChecks },
  "practice": { label: "Practice", icon: Pencil },
  "revision tips": { label: "Revision tips", icon: RotateCcw },
};

const sectionComponents = {
  p: ({ children }) => <p className="mb-1.5 last:mb-0">{children}</p>,
  ul: ({ children }) => <ul className="mb-1.5 list-disc space-y-1 pl-4">{children}</ul>,
  ol: ({ children }) => <ol className="mb-1.5 list-decimal space-y-1 pl-4">{children}</ol>,
  li: ({ children }) => <li>{children}</li>,
  strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
};

/**
 * Splits the raw "## Day N / ### Heading" markdown string into a
 * structured array: [{ dayNumber, sections: [{ title, content }] }].
 * Returns [] if the text doesn't contain any "## Day" headings, so
 * the caller can fall back to plain markdown rendering.
 */
function parseStudyPlan(markdown) {
  const lines = markdown.split(/\r?\n/);
  const days = [];
  let currentDay = null;
  let currentSection = null;

  for (const line of lines) {
    const dayMatch = line.match(/^##\s+Day\s+(\d+)/i);
    const sectionMatch = line.match(/^###\s+(.+)/);

    if (dayMatch) {
      currentDay = { dayNumber: dayMatch[1], sections: [] };
      days.push(currentDay);
      currentSection = null;
      continue;
    }

    if (sectionMatch && currentDay) {
      currentSection = { title: sectionMatch[1].trim(), content: "" };
      currentDay.sections.push(currentSection);
      continue;
    }

    if (currentSection) {
      currentSection.content += line + "\n";
    }
  }

  return days;
}

export default function StudyPlanResult({ status, error, studyPlan, requestedDays }) {
  if (status === "error" && error) {
    return <div className="status-banner-error fade-in">{error}</div>;
  }

  if (status !== "success" || !studyPlan) {
    return null;
  }

  let days = parseStudyPlan(studyPlan);

  // Second, independent safety net: even if the backend's own guard
  // (see _truncate_to_single_day in study_plan.py) ever lets an extra
  // day slip through, never show more day-cards than the user asked
  // for -- e.g. requesting 4 days should never visibly render 7.
  if (requestedDays && Number(requestedDays) > 0) {
    days = days.slice(0, Number(requestedDays));
  }

  if (days.length === 0) {
    return (
      <div
        className="mt-4 rounded-xl border p-6 fade-in"
        style={{ borderColor: "var(--color-border)", background: "var(--color-border-soft)" }}
      >
        <div className="prose prose-slate max-w-none prose-headings:text-[color:var(--color-ink)] prose-h2:mt-6 prose-h2:mb-2 prose-h2:border-b prose-h2:border-[color:var(--color-border)] prose-h2:pb-1 prose-h3:mt-4 prose-h3:mb-1 prose-li:my-1 prose-p:my-2 prose-strong:text-[color:var(--color-ink)]">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{studyPlan}</ReactMarkdown>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-4 space-y-3 fade-in">
      {days.map((day) => (
        <div
          key={day.dayNumber}
          className="overflow-hidden rounded-xl border"
          style={{ borderColor: "var(--color-border)" }}
        >
          <div
            className="flex items-center gap-2.5 border-b px-4 py-2.5"
            style={{ borderColor: "var(--color-border)", background: "var(--color-border-soft)" }}
          >
            <span
              className="flex h-6 w-6 flex-none items-center justify-center rounded-md text-xs font-semibold text-white"
              style={{ background: "var(--color-ink)" }}
            >
              {day.dayNumber}
            </span>
            <span className="text-sm font-semibold text-[color:var(--color-ink)]">
              Day {day.dayNumber}
            </span>
          </div>

          <div className="grid gap-px sm:grid-cols-2" style={{ background: "var(--color-border-soft)" }}>
            {day.sections.map((section, index) => {
              const meta = SECTION_META[section.title.toLowerCase()];
              const Icon = meta?.icon ?? ListChecks;
              const label = meta?.label ?? section.title;
              const trimmedContent = section.content.trim();

              return (
                <div key={index} className="bg-[color:var(--color-surface)] p-4">
                  <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[color:var(--color-accent-700)]">
                    <Icon className="h-3.5 w-3.5" strokeWidth={2.25} />
                    {label}
                  </p>
                  {trimmedContent ? (
                    <div className="text-[13.5px] leading-relaxed text-[color:var(--color-ink-soft)]">
                      <ReactMarkdown remarkPlugins={[remarkGfm]} components={sectionComponents}>
                        {trimmedContent}
                      </ReactMarkdown>
                    </div>
                  ) : (
                    <p className="text-[13.5px] italic text-[color:var(--color-ink-faint)]">
                      Not provided for this day.
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
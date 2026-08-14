/**
 * SummaryResult.jsx
 * -------------------
 * Displays the Summary feature's current state: a loading indicator
 * while generating, an error message on failure, or the generated
 * summary rendered as formatted markdown on success. Renders nothing
 * while idle. No API logic — purely presentational, driven entirely
 * by props from Home.jsx (sourced from useSummary).
 */

import ReactMarkdown from "react-markdown";
import { FileText } from "lucide-react";
import LoadingSpinner from "../common/LoadingSpinner";

const markdownComponents = {
  h1: ({ children }) => <h2>{children}</h2>,
  h2: ({ children }) => <h2>{children}</h2>,
  h3: ({ children }) => <h3>{children}</h3>,
  h4: ({ children }) => <h4>{children}</h4>,

  p: ({ children }) => <p>{children}</p>,

  strong: ({ children }) => <strong>{children}</strong>,

  ul: ({ children }) => <ul>{children}</ul>,
  ol: ({ children }) => <ol>{children}</ol>,
  li: ({ children }) => <li>{children}</li>,
};

export default function SummaryResult({ status, error, summary }) {
  if (status === "loading") {
    return (
      <div className="mt-4 flex items-center gap-2 text-sm text-[color:var(--color-ink-soft)]">
        <LoadingSpinner />
        Generating summary...
      </div>
    );
  }

  if (status === "error") {
    return <div className="status-banner-error fade-in">{error}</div>;
  }

  if (status === "success" && summary) {
    return (
      <div className="ai-response-card fade-in">
        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide opacity-80">
          <FileText className="h-3.5 w-3.5" strokeWidth={2.25} />
          Summary
        </p>
        <div className="mt-2 text-[13.5px] leading-relaxed">
          <ReactMarkdown components={markdownComponents}>{summary}</ReactMarkdown>
        </div>
      </div>
    );
  }

  return null;
}
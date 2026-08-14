import ReactMarkdown from "react-markdown";

export default function AskResponse({ status, error, answer }) {
  if (status === "error") {
    return (
      <div className="status-banner-error fade-in">
        <div className="flex items-center gap-2 mb-2">
          <span className="text-lg">⚠️</span>
          <h3 className="font-semibold">Something went wrong</h3>
        </div>

        <p>{error}</p>
      </div>
    );
  }

  if (status === "success" && answer) {
    return (
      <div className="ask-response-card fade-in">
        <div className="response-header">
          <div className="response-icon">🤖</div>

          <div>
            <h3 className="response-title">AI Answer</h3>
            <p className="response-subtitle">
              Generated from your uploaded study notes
            </p>
          </div>
        </div>

        <div className="response-content">
          <ReactMarkdown>{answer}</ReactMarkdown>
        </div>
      </div>
    );
  }

  return null;
}
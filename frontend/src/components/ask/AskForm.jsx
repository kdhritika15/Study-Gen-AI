import { MessageCircle, Sparkles } from "lucide-react";
import LoadingSpinner from "../common/LoadingSpinner";

export default function AskForm({
  question,
  onQuestionChange,
  onSubmit,
  isLoading,
}) {
  return (
    <div className="space-y-5">

      <div>
        <label
          htmlFor="ask-question"
          className="flex items-center gap-2 text-sm font-semibold text-slate-700 uppercase tracking-wide"
        >
          <MessageCircle size={18} />
          Ask AI about your notes
        </label>

        <textarea
          id="ask-question"
          rows={4}
          value={question}
          onChange={(e) => onQuestionChange(e.target.value)}
          placeholder="Ask anything from your uploaded notes..."
          className="input-field mt-3 w-full resize-none"
        />
      </div>

      <button
        type="button"
        onClick={onSubmit}
        disabled={isLoading || !question.trim()}
        className="btn-primary flex items-center justify-center gap-2"
      >
        {isLoading ? (
          <>
            <LoadingSpinner />
            Asking AI...
          </>
        ) : (
          <>
            <Sparkles size={18} />
            Ask AI
          </>
        )}
      </button>

    </div>
  );
}
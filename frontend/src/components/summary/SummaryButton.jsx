import { Sparkles } from "lucide-react";
import LoadingSpinner from "../common/LoadingSpinner";

export default function SummaryButton({ isLoading, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={isLoading}
      className="btn-primary flex items-center justify-center gap-2"
    >
      {isLoading ? (
        <>
          <LoadingSpinner />
          Generating Summary...
        </>
      ) : (
        <>
          <Sparkles className="h-4 w-4" />
          Generate Summary
        </>
      )}
    </button>
  );
}
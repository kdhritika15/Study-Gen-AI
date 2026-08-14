/**
 * UploadButton.jsx
 * ------------------
 * The submit button for the upload form. Purely presentational —
 * receives everything as props, contains no upload logic itself.
 * Disabled when there's no file selected, or while an upload is
 * already in progress (prevents duplicate submissions).
 *
 * Self-contained styling: every class here is a plain/built-in
 * Tailwind utility (no custom classes from index.css).
 */

import { UploadCloud } from "lucide-react";
import LoadingSpinner from "../common/LoadingSpinner";

export default function UploadButton({ disabled, isLoading, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || isLoading}
      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-violet-500/30 transition-all duration-200 hover:from-violet-700 hover:to-indigo-700 hover:shadow-violet-500/40 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none sm:w-auto"
    >
      {isLoading ? <LoadingSpinner /> : <UploadCloud className="h-4 w-4" strokeWidth={2.25} />}
      {isLoading ? "Uploading..." : "Upload"}
    </button>
  );
}
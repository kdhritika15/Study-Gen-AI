/**
 * UploadStatus.jsx
 * ------------------
 * Displays the outcome of an upload: either a success summary or an
 * error message. Renders nothing while idle or loading (UploadForm
 * already shows the loading/progress state).
 *
 * Deliberately does NOT render extracted_text, per the requirement
 * that the full extracted text stays out of the UI. The session ID
 * itself is also kept out of this display — it still flows from
 * useUpload's result into every other hook exactly as before
 * (Home.jsx reads result.sessionId directly), it's just not shown
 * to the user here.
 *
 * Self-contained styling: every class here is a plain/built-in
 * Tailwind utility (no custom classes from index.css).
 */

import { CheckCircle2, AlertCircle, FileCheck2 } from "lucide-react";

export default function UploadStatus({ status, error, result }) {
  if (status === "error") {
    return (
      <div className="mt-4 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        <AlertCircle className="mt-0.5 h-4 w-4 flex-none" strokeWidth={2} />
        <div>
          <p className="font-semibold text-red-800">Upload failed</p>
          <p className="mt-0.5 text-red-700">{error}</p>
        </div>
      </div>
    );
  }

  if (status === "success" && result) {
    return (
      <div className="mt-4 flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm">
        <div className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
          <CheckCircle2 className="h-5 w-5" strokeWidth={2} />
        </div>
        <div className="flex-1">
          <p className="font-semibold text-emerald-800">Upload successful</p>
          <p className="mt-1 flex items-center gap-1.5 text-emerald-700">
            <FileCheck2 className="h-3.5 w-3.5 flex-none" strokeWidth={2} />
            <span className="truncate font-medium">{result.filename}</span>
          </p>
          <p className="mt-0.5 text-xs text-emerald-600">
            {result.characterCount.toLocaleString()} characters extracted — ready to use below.
          </p>
        </div>
      </div>
    );
  }

  return null;
}
/**
 * UploadForm.jsx
 * ---------------
 * Renders the PDF file picker (click-to-browse and drag & drop), the
 * selected file preview with upload progress, and the submit button.
 * Contains NO upload logic itself — it receives the selected file, a
 * callback for when a new file is chosen, and a callback for
 * submitting, all as props from Home.jsx (which gets them from the
 * useUpload hook). This keeps the component reusable and easy to
 * test in isolation.
 *
 * Drag & drop and the "isDragging" highlight are local, purely
 * visual UI state — they don't call the API or touch upload logic;
 * a drop just calls the same onSelectFile prop the file input does.
 *
 * Self-contained styling: every class here is a plain/built-in
 * Tailwind utility (no custom classes from index.css), so this file
 * can be dropped in without touching any other stylesheet.
 */

import { useRef, useState } from "react";
import { UploadCloud, FileText, X } from "lucide-react";
import UploadButton from "./UploadButton";

function formatFileSize(bytes) {
  if (!bytes && bytes !== 0) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function UploadForm({ file, onSelectFile, onSubmit, isLoading }) {
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef(null);

  const handleFileChange = (event) => {
    const selected = event.target.files?.[0] ?? null;
    onSelectFile(selected);
  };

  const handleDragOver = (event) => {
    event.preventDefault();
    if (!isLoading) setIsDragging(true);
  };

  const handleDragLeave = (event) => {
    event.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    if (isLoading) return;
    const dropped = event.dataTransfer.files?.[0] ?? null;
    if (dropped) onSelectFile(dropped);
  };

  const handleBrowseClick = () => {
    inputRef.current?.click();
  };

  const handleRemove = () => {
    onSelectFile(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  return (
    <div>
      {/* Scoped keyframes for the indeterminate progress bar — kept
          local to this file so no shared stylesheet needs editing. */}
      <style>{`
        @keyframes upload-progress-slide {
          0% { left: -33%; }
          50% { left: 50%; }
          100% { left: 100%; }
        }
      `}</style>

      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        onChange={handleFileChange}
        className="hidden"
      />

      {!file && (
        <div
          onClick={handleBrowseClick}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          role="button"
          tabIndex={0}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") handleBrowseClick();
          }}
          className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors duration-200 ${
            isDragging
              ? "border-violet-400 bg-violet-50"
              : "border-slate-200 bg-slate-50/60 hover:border-violet-300 hover:bg-violet-50/40"
          }`}
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-violet-100 text-violet-600">
            <UploadCloud className="h-6 w-6" strokeWidth={2} />
          </div>
          <p className="text-sm font-medium text-slate-700">Drag &amp; drop your PDF here</p>
          <p className="text-xs text-slate-400">
            or <span className="font-medium text-violet-600">click to browse</span> — PDF files only
          </p>
        </div>
      )}

      {file && (
        <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex h-11 w-11 flex-none items-center justify-center rounded-xl bg-violet-100 text-violet-600">
            <FileText className="h-5 w-5" strokeWidth={2} />
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-slate-800">{file.name}</p>
            <p className="text-xs text-slate-400">{formatFileSize(file.size)}</p>

            {isLoading && (
              <div className="relative mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="absolute inset-y-0 w-1/3 rounded-full bg-gradient-to-r from-violet-500 to-indigo-500"
                  style={{ animation: "upload-progress-slide 1.2s ease-in-out infinite" }}
                />
              </div>
            )}
          </div>

          {!isLoading && (
            <button
              type="button"
              onClick={handleRemove}
              aria-label="Remove selected file"
              className="flex h-8 w-8 flex-none items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-4 w-4" strokeWidth={2} />
            </button>
          )}
        </div>
      )}

      <div className="mt-4">
        <UploadButton disabled={!file} isLoading={isLoading} onClick={onSubmit} />
      </div>
    </div>
  );
}
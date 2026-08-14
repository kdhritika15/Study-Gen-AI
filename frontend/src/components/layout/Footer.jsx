/**
 * Footer.jsx
 * -----------
 * Site footer, shared across every page.
 */

export default function Footer() {
  return (
    <footer className="border-t border-[color:var(--color-border)] bg-[color:var(--color-paper)]">
      <div className="mx-auto max-w-5xl px-4 py-5 text-xs text-[color:var(--color-ink-faint)] sm:px-6 lg:px-8">
        StudyGen AI — an AI-powered study assistant.
      </div>
    </footer>
  );
}

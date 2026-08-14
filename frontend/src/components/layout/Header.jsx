/**
 * Header.jsx
 * -----------
 * Top-level site header, shared across every page.
 *
 * IMPORTANT CONTEXT: this app currently has only ONE real route
 * ("/" -- see src/routes/AppRoutes.jsx). Every feature (Upload, Ask
 * AI, Summary, Quiz, Flashcards, Study Plan) is a SECTION within the
 * single Home.jsx page, not a separate page/route. So "navigation"
 * and "active page highlighting" here mean in-page scroll
 * navigation ("scroll-spy"): clicking a nav item smooth-scrolls to
 * that section's id (added to each SectionCard in Home.jsx), and
 * the nav highlights whichever section is currently in view as the
 * user scrolls. This is a pure UI/DOM concern -- it does not read
 * from, call, or modify any hook, API client, or feature state.
 * Home.jsx's hooks (useUpload, useAsk, etc.) are completely
 * untouched by this file.
 *
 * Sections other than Upload only exist in the DOM once a PDF has
 * been uploaded (Home.jsx only renders them once sessionId exists).
 * Clicking a nav link for a section that isn't mounted yet is a
 * harmless no-op (guarded below) rather than an error.
 */

import { useState, useEffect, useCallback } from "react";
import {
  Sparkles,
  UploadCloud,
  MessageCircle,
  FileText,
  Brain,
  Layers,
  CalendarDays,
  Menu,
  X,
} from "lucide-react";

const NAV_ITEMS = [
  { id: "upload", label: "Upload", icon: UploadCloud },
  { id: "ask", label: "Ask AI", icon: MessageCircle },
  { id: "summary", label: "Summary", icon: FileText },
  { id: "quiz", label: "Quiz", icon: Brain },
  { id: "flashcards", label: "Flashcards", icon: Layers },
  { id: "study-plan", label: "Study Plan", icon: CalendarDays },
];

// How far from the top of the viewport a section's top edge can be
// while still counting as "the current section" for highlighting.
// Matches the header's own height plus a little breathing room, so
// a section is marked active right as it settles in below the
// sticky header rather than only once it's dead-center.
const SCROLL_SPY_OFFSET = 140;

export default function Header() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [activeId, setActiveId] = useState("upload");

  // Tracks scroll position for two purposes: (1) elevate the
  // header's shadow once the page has scrolled past the very top,
  // and (2) determine which section is "active" for nav highlighting.
  useEffect(() => {
    let ticking = false;

    const updateFromScroll = () => {
      setIsScrolled(window.scrollY > 8);

      // Scroll-spy: find the LAST section (in nav order) whose top
      // edge has crossed above SCROLL_SPY_OFFSET -- i.e. the section
      // currently occupying the top of the viewport. Sections that
      // aren't mounted yet (not uploaded past Upload) simply return
      // null from getElementById and are skipped.
      let current = NAV_ITEMS[0].id;
      for (const item of NAV_ITEMS) {
        const element = document.getElementById(item.id);
        if (!element) continue;
        const top = element.getBoundingClientRect().top;
        if (top <= SCROLL_SPY_OFFSET) {
          current = item.id;
        }
      }
      setActiveId(current);
      ticking = false;
    };

    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(updateFromScroll);
        ticking = true;
      }
    };

    updateFromScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleNavClick = useCallback((event, id) => {
    event.preventDefault();
    const element = document.getElementById(id);
    // Guard: the section may not be mounted yet (e.g. clicking
    // "Quiz" before a PDF has been uploaded). Do nothing rather than
    // throwing -- no functionality is affected either way.
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    setIsMobileMenuOpen(false);
  }, []);

  return (
    <header
      className={`sticky top-0 z-20 border-b backdrop-blur-md transition-shadow duration-300 ${
        isScrolled ? "shadow-nav" : ""
      }`}
      style={{ borderColor: "var(--color-border)", background: "rgba(245, 246, 251, 0.78)" }}
    >
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        {/* Brand logo */}
        <a
          href="#upload"
          onClick={(event) => handleNavClick(event, "upload")}
          className="flex items-center gap-2.5"
        >
          <span
            className="flex h-8 w-8 items-center justify-center rounded-lg text-white"
            style={{ background: "var(--gradient-brand)" }}
          >
            <Sparkles className="h-4 w-4" strokeWidth={2.25} />
          </span>
          <span className="text-[15px] font-semibold tracking-tight text-[color:var(--color-ink)]">
            StudyGen <span className="text-[color:var(--color-accent-600)]">AI</span>
          </span>
        </a>

        {/* Desktop navigation */}
        <nav className="hidden items-center gap-1 md:flex">
          {NAV_ITEMS.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              onClick={(event) => handleNavClick(event, item.id)}
              className={activeId === item.id ? "nav-link nav-link-active" : "nav-link"}
            >
              <item.icon className="h-3.5 w-3.5" strokeWidth={2} />
              {item.label}
            </a>
          ))}
        </nav>

        {/* Mobile hamburger toggle */}
        <button
          type="button"
          onClick={() => setIsMobileMenuOpen((open) => !open)}
          aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
          aria-expanded={isMobileMenuOpen}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-[color:var(--color-ink)] transition-colors hover:bg-[color:var(--color-border-soft)] md:hidden"
        >
          {isMobileMenuOpen ? (
            <X className="h-5 w-5" strokeWidth={2} />
          ) : (
            <Menu className="h-5 w-5" strokeWidth={2} />
          )}
        </button>
      </div>

      {/* Mobile menu panel */}
      {isMobileMenuOpen && (
        <nav className="border-t md:hidden" style={{ borderColor: "var(--color-border)" }}>
          <div className="mx-auto flex max-w-5xl flex-col gap-1 px-4 py-3 sm:px-6">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(event) => handleNavClick(event, item.id)}
                className={
                  activeId === item.id
                    ? "nav-link-mobile nav-link-mobile-active"
                    : "nav-link-mobile"
                }
              >
                <item.icon className="h-4 w-4" strokeWidth={2} />
                {item.label}
              </a>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}
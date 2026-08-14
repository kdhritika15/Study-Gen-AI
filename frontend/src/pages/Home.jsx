/**
 * Home.jsx
 * ---------
 * Composes Upload, Ask AI, Summary, Quiz, Flashcards, and Study Plan,
 * in that order. Deliberately thin — no API logic or fetch calls of
 * its own; each feature's state/logic lives entirely in its own hook
 * (useUpload.js, useAsk.js, useSummary.js, useQuiz.js,
 * useFlashcards.js, useStudyPlan.js).
 *
 * Ask AI, Summary, Quiz, Flashcards, and Study Plan are all only
 * rendered once uploadResult?.sessionId exists — i.e. only after a
 * successful upload. sessionId flows directly from useUpload's result
 * into each other hook's argument here; there is no form field
 * anywhere that lets the user type a session ID themselves.
 */

import {
  UploadCloud,
  MessageCircle,
  FileText,
  Brain,
  Layers,
  CalendarDays,
  Sparkles,
  Wand2,
} from "lucide-react";

import useUpload from "../hooks/useUpload";
import useAsk from "../hooks/useAsk";
import useSummary from "../hooks/useSummary";
import useQuiz from "../hooks/useQuiz";
import useFlashcards from "../hooks/useFlashcards";
import useStudyPlan from "../hooks/useStudyPlan";
import UploadForm from "../components/upload/UploadForm";
import UploadStatus from "../components/upload/UploadStatus";
import AskForm from "../components/ask/AskForm";
import AskResponse from "../components/ask/AskResponse";
import SummaryButton from "../components/summary/SummaryButton";
import SummaryResult from "../components/summary/SummaryResult";
import QuizButton from "../components/quiz/QuizButton";
import QuizQuestion from "../components/quiz/QuizQuestion";
import QuizResult from "../components/quiz/QuizResult";
import FlashcardCountSelect from "../components/flashcards/FlashcardCountSelect";
import FlashcardButton from "../components/flashcards/FlashcardButton";
import FlashcardCard from "../components/flashcards/FlashcardCard";
import FlashcardNavigation from "../components/flashcards/FlashcardNavigation";
import StudyPlanDaysInput from "../components/StudyPlan/StudyPlanDaysInput";
import StudyPlanButton from "../components/StudyPlan/StudyPlanButton";
import StudyPlanResult from "../components/StudyPlan/StudyPlanResult";

/**
 * SectionCard
 * Purely presentational wrapper used only within this file, to give
 * every feature section (Ask, Summary, Quiz, Flashcards, Study Plan)
 * a consistent icon + title + description + card shell. Does not
 * touch any hook, prop, or API logic.
 *
 * `id` is passed through to the underlying <section> so the header
 * nav (see Header.jsx) can scroll to it and detect which section is
 * currently in view for active-link highlighting -- purely a DOM
 * anchor, unrelated to any application state.
 */
function SectionCard({ id, icon: Icon, title, description, children, delay = 0 }) {
  return (
    <section id={id} className="card scroll-mt-24" style={{ animationDelay: `${delay}ms` }}>
      <div className="card-header">
        <div className="card-icon">
          <Icon className="h-5 w-5" strokeWidth={2} />
        </div>
        <div>
          <h2 className="card-title">{title}</h2>
          {description && <p className="card-description">{description}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

export default function Home() {
  const {
    file,
    selectFile,
    upload,
    status: uploadStatus,
    error: uploadError,
    result: uploadResult,
    isLoading: isUploading,
  } = useUpload();

  const sessionId = uploadResult?.sessionId ?? null;

  const {
    question,
    setQuestion,
    ask,
    status: askStatus,
    error: askError,
    answer,
    isLoading: isAsking,
  } = useAsk(sessionId);

  const {
    generateSummary,
    status: summaryStatus,
    error: summaryError,
    summary,
    isLoading: isSummarizing,
  } = useSummary(sessionId);

  const {
    generateQuiz,
    status: quizStatus,
    error: quizError,
    isLoading: isGeneratingQuiz,
    questions: quizQuestions,
    selectedAnswers,
    selectAnswer,
    submitted: quizSubmitted,
    submitQuiz,
    score,
    totalQuestions,
    wrongCount,
    numQuestions,
    setNumQuestions,
  } = useQuiz(sessionId);

  const allQuestionsAnswered =
    quizQuestions.length > 0 &&
    quizQuestions.every((_, index) => selectedAnswers[index] !== undefined);

  const {
    numberOfFlashcards,
    setNumberOfFlashcards,
    generateFlashcards,
    status: flashcardsStatus,
    error: flashcardsError,
    isLoading: isGeneratingFlashcards,
    currentCard,
    currentIndex: flashcardIndex,
    totalCards,
    isFlipped,
    flipCard,
    goToNext: goToNextFlashcard,
    goToPrevious: goToPreviousFlashcard,
    hasNext: hasNextFlashcard,
    hasPrevious: hasPreviousFlashcard,
  } = useFlashcards(sessionId);

  const {
    numDays,
    setNumDays,
    generateStudyPlan,
    status: studyPlanStatus,
    error: studyPlanError,
    studyPlan,
    isLoading: isGeneratingStudyPlan,
    minDays,
    maxDays,
  } = useStudyPlan(sessionId);

  return (
    <div className="app-shell">
      <header className="app-header fade-in">
        <span className="hero-eyebrow">
          <Wand2 className="h-3.5 w-3.5" strokeWidth={2.25} />
          AI-Powered Study Assistant
        </span>

        <div className="app-logo-badge">
          <Sparkles className="h-7 w-7 text-white" strokeWidth={2} />
        </div>

        <h1 className="app-title">StudyGen AI</h1>
        <p className="app-subtitle">
          Upload a PDF of your notes and let AI turn it into answers, summaries,
          quizzes, flashcards, and a personalized study plan.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          <span className="feature-chip">
            <MessageCircle className="h-3.5 w-3.5" strokeWidth={2} /> Ask AI
          </span>
          <span className="feature-chip">
            <FileText className="h-3.5 w-3.5" strokeWidth={2} /> Summaries
          </span>
          <span className="feature-chip">
            <Brain className="h-3.5 w-3.5" strokeWidth={2} /> Quizzes
          </span>
          <span className="feature-chip">
            <Layers className="h-3.5 w-3.5" strokeWidth={2} /> Flashcards
          </span>
          <span className="feature-chip">
            <CalendarDays className="h-3.5 w-3.5" strokeWidth={2} /> Study Plans
          </span>
        </div>
      </header>

      <div className="section-stack">
        {/* Upload */}
        <section id="upload" className="card fade-in scroll-mt-24">
          <div className="card-header">
            <div className="card-icon-ink">
              <UploadCloud className="h-5 w-5" strokeWidth={2} />
            </div>
            <div>
              <h2 className="card-title">Upload your notes</h2>
              <p className="card-description">
                PDF only. This powers every feature below.
              </p>
            </div>
          </div>

          <UploadForm
            file={file}
            onSelectFile={selectFile}
            onSubmit={upload}
            isLoading={isUploading}
          />
          <UploadStatus status={uploadStatus} error={uploadError} result={uploadResult} />

          {!sessionId && (
            <p className="mt-4 text-xs text-[color:var(--color-ink-faint)]">
              Ask AI, Summary, Quiz, Flashcards, and Study Plan unlock once your PDF is uploaded.
            </p>
          )}
        </section>

        {/* Ask AI */}
        {sessionId && (
          <SectionCard
            id="ask"
            icon={MessageCircle}
            title="Ask AI"
            description="Ask anything about your uploaded notes."
            delay={40}
          >
            <AskForm
              question={question}
              onQuestionChange={setQuestion}
              onSubmit={ask}
              isLoading={isAsking}
            />
            <AskResponse status={askStatus} error={askError} answer={answer} />
          </SectionCard>
        )}

        {/* Summary */}
        {sessionId && (
          <SectionCard
            id="summary"
            icon={FileText}
            title="Summary"
            description="Generate a concise summary of your uploaded notes."
            delay={80}
          >
            <SummaryButton isLoading={isSummarizing} onClick={generateSummary} />
            <SummaryResult status={summaryStatus} error={summaryError} summary={summary} />
          </SectionCard>
        )}

        {/* Quiz */}
        {sessionId && (
          <SectionCard
            id="quiz"
            icon={Brain}
            title="Quiz"
            description="Test yourself with a multiple-choice quiz based on your notes."
            delay={120}
          >
            <div className="flex flex-wrap items-end gap-3">
              <div className="field-group">
                <label htmlFor="quiz-num-questions" className="field-label">
                  Number of questions
                </label>
                <input
                  id="quiz-num-questions"
                  type="number"
                  min={1}
                  max={20}
                  value={numQuestions}
                  onChange={(event) => setNumQuestions(Number(event.target.value))}
                  disabled={isGeneratingQuiz}
                  className="input-field w-24"
                />
              </div>
              <QuizButton
                label="Generate Quiz"
                loadingLabel="Generating..."
                isLoading={isGeneratingQuiz}
                onClick={generateQuiz}
              />
            </div>

            {quizStatus === "error" && <div className="status-banner-error fade-in">{quizError}</div>}

            {quizQuestions.length > 0 && !quizSubmitted && (
              <div className="mt-5 space-y-1">
                {quizQuestions.map((q, index) => (
                  <QuizQuestion
                    key={index}
                    questionNumber={index + 1}
                    question={q}
                    selectedOption={selectedAnswers[index] ?? null}
                    onSelect={(optionKey) => selectAnswer(index, optionKey)}
                  />
                ))}
                <div className="pt-3">
                  <QuizButton
                    label="Submit Quiz"
                    loadingLabel="Submit Quiz"
                    isLoading={false}
                    disabled={!allQuestionsAnswered}
                    onClick={submitQuiz}
                  />
                </div>
              </div>
            )}

            {quizSubmitted && (
              <div className="mt-5 fade-in">
                <QuizResult
                  questions={quizQuestions}
                  selectedAnswers={selectedAnswers}
                  score={score}
                  totalQuestions={totalQuestions}
                  wrongCount={wrongCount}
                />
              </div>
            )}
          </SectionCard>
        )}

        {/* Flashcards */}
        {sessionId && (
          <SectionCard
            id="flashcards"
            icon={Layers}
            title="Flashcards"
            description="Generate flashcards to review key terms and definitions from your notes."
            delay={160}
          >
            <div className="flex flex-wrap items-end gap-3">
              <FlashcardCountSelect
                value={numberOfFlashcards}
                onChange={setNumberOfFlashcards}
                disabled={isGeneratingFlashcards}
              />
              <FlashcardButton isLoading={isGeneratingFlashcards} onClick={generateFlashcards} />
            </div>

            {flashcardsStatus === "error" && (
              <div className="status-banner-error fade-in">{flashcardsError}</div>
            )}

            {totalCards > 0 && (
              <div className="mt-6 max-w-md fade-in">
                <FlashcardCard card={currentCard} isFlipped={isFlipped} onFlip={flipCard} />
                <FlashcardNavigation
                  currentIndex={flashcardIndex}
                  totalCards={totalCards}
                  onPrevious={goToPreviousFlashcard}
                  onNext={goToNextFlashcard}
                  hasPrevious={hasPreviousFlashcard}
                  hasNext={hasNextFlashcard}
                />
              </div>
            )}
          </SectionCard>
        )}

        {/* Study Plan */}
        {sessionId && (
          <SectionCard
            id="study-plan"
            icon={CalendarDays}
            title="Study Plan"
            description="Generate a day-by-day study plan based on your notes."
            delay={200}
          >
            <div className="flex flex-wrap items-end gap-3">
              <StudyPlanDaysInput
                value={numDays}
                onChange={setNumDays}
                disabled={isGeneratingStudyPlan}
                min={minDays}
                max={maxDays}
              />
              <StudyPlanButton isLoading={isGeneratingStudyPlan} onClick={generateStudyPlan} />
            </div>

            <StudyPlanResult
              status={studyPlanStatus}
              error={studyPlanError}
              studyPlan={studyPlan}
              requestedDays={numDays}
            />
          </SectionCard>
        )}
      </div>
    </div>
  );
}
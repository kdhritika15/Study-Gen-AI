/**
 * QuizResult.jsx
 * ----------------
 * Renders the post-submission summary: overall score, total
 * questions, correct/wrong counts, and a per-question breakdown
 * showing the user's answer vs. the correct answer, colored green
 * (correct) or red (incorrect). Purely presentational — all scoring
 * was already computed by useQuiz.js; this component only displays
 * it.
 *
 * "explanation" is rendered only when present, since the real
 * backend doesn't currently return one for each question — this
 * keeps the component correct today and forward-compatible.
 */

import { CheckCircle2, XCircle, Trophy } from "lucide-react";

export default function QuizResult({ questions, selectedAnswers, score, totalQuestions, wrongCount }) {
  return (
    <div className="mt-4">
      <div
        className="flex items-center gap-3 rounded-xl border p-4 transition-shadow duration-200 hover:shadow-sm"
        style={{ borderColor: "var(--color-border)", background: "var(--color-border-soft)" }}
      >
        <div
          className="flex h-9 w-9 flex-none items-center justify-center rounded-full text-white"
          style={{ background: "var(--gradient-brand)" }}
        >
          <Trophy className="h-4 w-4" strokeWidth={2.25} />
        </div>
        <div>
          <p className="text-sm font-semibold text-[color:var(--color-ink)]">
            Score: {score} / {totalQuestions}
          </p>
          <p className="mt-0.5 text-sm text-[color:var(--color-ink-soft)]">
            Correct answers: {score} &nbsp;•&nbsp; Wrong answers: {wrongCount}
          </p>
        </div>
      </div>

      <div className="mt-4 space-y-3">
        {questions.map((question, index) => {
          const userAnswerKey = selectedAnswers[index] ?? null;
          const isCorrect = userAnswerKey === question.correctAnswer;
          const userAnswerText =
            question.options.find((option) => option.key === userAnswerKey)?.text ??
            "No answer selected";
          const correctAnswerText =
            question.options.find((option) => option.key === question.correctAnswer)?.text ?? "";

          return (
            <div
              key={index}
              className="rounded-xl border p-4 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
              style={
                isCorrect
                  ? { borderColor: "var(--color-accent-200)", background: "var(--color-accent-50)" }
                  : { borderColor: "#fecaca", background: "#fef2f2" }
              }
            >
              <p className="flex items-start gap-2 text-sm font-medium text-[color:var(--color-ink)]">
                {isCorrect ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 flex-none text-[color:var(--color-accent-600)]" strokeWidth={2} />
                ) : (
                  <XCircle className="mt-0.5 h-4 w-4 flex-none text-red-500" strokeWidth={2} />
                )}
                <span>
                  {index + 1}. {question.question}
                </span>
              </p>

              <p className={`mt-2 pl-6 text-sm ${isCorrect ? "text-[color:var(--color-accent-800)]" : "text-red-800"}`}>
                <span className="font-medium">Your answer:</span>{" "}
                {userAnswerKey ? `${userAnswerKey}. ${userAnswerText}` : userAnswerText}
              </p>

              {!isCorrect && (
                <p className="mt-1 pl-6 text-sm text-[color:var(--color-accent-800)]">
                  <span className="font-medium">Correct answer:</span>{" "}
                  {question.correctAnswer}. {correctAnswerText}
                </p>
              )}

              {question.explanation && (
                <p className="mt-2 pl-6 text-sm text-[color:var(--color-ink-soft)]">
                  <span className="font-medium">Explanation:</span> {question.explanation}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
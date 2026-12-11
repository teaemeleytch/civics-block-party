import { useState, type FormEvent, type ReactNode } from "react";
import { CheckCircle2, MessageSquareText, Printer, XCircle } from "lucide-react";
import type { ActivityEntry, FeedbackEntry, UDLPreferences } from "@/lib/learner-profiles";
import { ActivityHighlights, PreferenceSummary } from "./PrintableSummary";
import { QUESTIONS_1_TO_10 } from "./quiz-questions";

interface ResultsProps {
  attemptId: string;
  studentName: string;
  completedAt: string;
  matchedCount: number;
  lockedCount: number;
  timeUsedLabel: string;
  focusNotes: number;
  badgeTitle: string;
  answers: Record<number, string>;
  preferences: UDLPreferences;
  activity: ActivityEntry[];
  panelClass: string;
  onFeedback: (feedback: FeedbackEntry) => void;
  onHome: () => void;
  reward?: ReactNode;
}

export function QuizResults({ attemptId, studentName, completedAt, matchedCount, lockedCount, timeUsedLabel, focusNotes, badgeTitle, answers, preferences, activity, panelClass, onFeedback, onHome, reward }: ResultsProps) {
  const [rating, setRating] = useState(0);
  const [comments, setComments] = useState("");
  const [suggestions, setSuggestions] = useState("");
  const [savedFeedback, setSavedFeedback] = useState<FeedbackEntry | null>(null);
  const [error, setError] = useState("");

  const submitFeedback = (event: FormEvent) => {
    event.preventDefault();
    if (!rating) return setError("Choose an experience rating from 1 to 5.");
    if (!comments.trim() && !suggestions.trim()) return setError("Share a comment or suggestion before saving.");
    const feedback = { id: crypto.randomUUID(), attemptId, createdAt: new Date().toISOString(), rating, comments: comments.trim(), suggestions: suggestions.trim() };
    onFeedback(feedback);
    setSavedFeedback(feedback);
    setError("");
  };

  return (
    <div className="space-y-5 print:space-y-3">
      <section className={`rounded-2xl border-2 p-5 shadow-xl sm:p-6 print:shadow-none ${panelClass}`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>{!preferences.minimalistMode && <span className="inline-block rounded-full bg-emerald-400 px-3 py-0.5 text-xs font-extrabold uppercase text-slate-950 print-hidden">{badgeTitle}</span>}<h2 className="mt-1.5 text-2xl font-bold">Accomplishment Summary — {studentName}</h2><p className="mt-1 text-xs opacity-80 sm:text-sm">Completed {new Date(completedAt).toLocaleString()}. Your verified score and answers are saved to your Learner Profile.</p></div>
          <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white print-hidden"><Printer className="h-4 w-4" />Print / Save PDF Summary</button>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2 text-center sm:grid-cols-5">
          <div className="rounded-xl border border-slate-500/30 px-3.5 py-2"><div className="text-[11px] uppercase opacity-75">Verified Matched</div><div className="text-lg font-extrabold">{matchedCount}/10</div></div>
          <div className="rounded-xl border border-slate-500/30 px-3.5 py-2"><div className="text-[11px] uppercase opacity-75">Answered</div><div className="text-lg font-extrabold">{lockedCount}/10</div></div>
          <div className="rounded-xl border border-slate-500/30 px-3.5 py-2"><div className="text-[11px] uppercase opacity-75">Time Used</div><div className="text-lg font-extrabold">{timeUsedLabel}</div></div>
          <div className="rounded-xl border border-slate-500/30 px-3.5 py-2"><div className="text-[11px] uppercase opacity-75">Focus Notes</div><div className="text-lg font-extrabold">{focusNotes}</div></div>
          <div className="rounded-xl border border-slate-500/30 px-3.5 py-2"><div className="text-[11px] uppercase opacity-75">Jar Tokens</div><div className="text-lg font-extrabold">{matchedCount}</div></div>
        </div>
        <div className="print-only"><PreferenceSummary preferences={preferences} /></div>
        {!preferences.minimalistMode && <div className="mt-4 grid grid-cols-5 gap-2 sm:grid-cols-10 print-hidden">{QUESTIONS_1_TO_10.map((question) => { const answer = answers[question.qNumber]; return <div key={question.qNumber} className={`rounded-xl border-2 p-2 text-center text-xs font-bold ${answer ? question.tetrominoClass : "border-dashed border-slate-500 opacity-50"}`}><div>Q{question.qNumber}</div><div className="text-[10px]">{answer ? "Whole" : "Open"}</div></div>; })}</div>}
        <h3 className="mt-6 text-lg font-bold">Your answers, answer key & explanations</h3>
        <p className="mt-1 text-xs opacity-75">Every score and jar token below comes only from an exact match with the 10-item answer key.</p>
        <div className="mt-3 space-y-3">{QUESTIONS_1_TO_10.map((question) => {
          const chosen = answers[question.qNumber];
          const correct = chosen === question.correctAnswer;
          return <article key={question.qNumber} className="rounded-xl border border-slate-500/30 p-4 text-xs sm:text-sm print:break-inside-avoid"><div className="flex items-start justify-between gap-3 font-bold"><span>Q{question.qNumber}: {question.situationTitle}</span><span className={`flex shrink-0 items-center gap-1 ${correct ? "text-emerald-500" : "text-amber-400"}`}>{correct ? <CheckCircle2 className="h-4 w-4 print-hidden" /> : <XCircle className="h-4 w-4 print-hidden" />}{correct ? "Matched" : chosen ? "Unmatched" : "Unanswered"}</span></div><p className="mt-2 opacity-90"><strong>Your Answer:</strong> {chosen ?? "None"}</p><p className="mt-1 font-semibold text-cyan-600"><strong>Answer Key:</strong> {question.correctAnswer}</p><p className="mt-2 border-t border-current/10 pt-2 leading-relaxed opacity-80"><strong>Why:</strong> {question.rationale}</p></article>;
        })}</div>
        <div className="print-only"><ActivityHighlights entries={activity} />{savedFeedback && <section className="mt-5"><h3 className="text-lg font-bold">Respondent feedback</h3><p className="text-xs">Rating: {savedFeedback.rating}/5</p><p className="text-xs">Comments: {savedFeedback.comments || "None"}</p><p className="text-xs">Suggestions: {savedFeedback.suggestions || "None"}</p></section>}</div>
      </section>

      {reward}
      <section className={`rounded-2xl border-2 p-5 shadow-xl sm:p-6 print-hidden ${panelClass}`}>
        <div className="flex items-center gap-2"><MessageSquareText className="h-5 w-5" /><h2 className="text-xl font-bold">Respondent Feedback & Suggestions</h2></div>
        <p className="mt-1 text-xs opacity-75 sm:text-sm">Help improve THEKPER. Your response is linked to this assessment in your Learner Profile on this device.</p>
        {savedFeedback ? <div role="status" className="mt-5 rounded-xl border border-emerald-500 bg-emerald-500/10 p-5 text-center"><CheckCircle2 className="mx-auto h-8 w-8 text-emerald-500" /><h3 className="mt-2 font-bold">Thank you, {studentName}.</h3><p className="mt-1 text-sm opacity-80">Your feedback and suggestions are in this assessment record and Activity Log.</p></div> : <form onSubmit={submitFeedback} className="mt-5 space-y-4">
          <fieldset><legend className="text-sm font-bold">How was your assessment experience?</legend><div className="mt-2 flex flex-wrap gap-2">{[1, 2, 3, 4, 5].map((value) => <button key={value} type="button" aria-pressed={rating === value} onClick={() => setRating(value)} className={`h-11 w-11 rounded-xl border font-extrabold ${rating === value ? "border-emerald-500 bg-emerald-500 text-slate-950" : "border-slate-500/40"}`}>{value}</button>)}</div><div className="mt-1 flex w-[238px] justify-between text-[10px] uppercase opacity-60"><span>Needs work</span><span>Excellent</span></div></fieldset>
          <label className="block text-sm font-bold">What worked well or felt difficult?<textarea value={comments} onChange={(event) => setComments(event.target.value)} rows={3} className="mt-1.5 w-full select-text rounded-xl border border-slate-400 bg-white p-3 font-normal text-slate-900" placeholder="Tell us about the questions, blocks, or accessibility tools…" /></label>
          <label className="block text-sm font-bold">Suggestions for THEKPER<textarea value={suggestions} onChange={(event) => setSuggestions(event.target.value)} rows={3} className="mt-1.5 w-full select-text rounded-xl border border-slate-400 bg-white p-3 font-normal text-slate-900" placeholder="What would make your learning experience better?" /></label>
          {error && <p role="alert" className="text-sm font-bold text-amber-700">{error}</p>}
          <button type="submit" className="rounded-xl bg-emerald-500 px-5 py-3 font-extrabold text-slate-950 hover:bg-emerald-400">Save Feedback to My Profile</button>
        </form>}
      </section>
      <button type="button" onClick={onHome} className="w-full rounded-xl border-2 border-slate-500/40 px-5 py-3 font-bold print-hidden">Return to THEKPER Home</button>
    </div>
  );
}

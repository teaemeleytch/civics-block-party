import { useState } from "react";
import { JAR_TOKENS, tokenParts } from "@/lib/exam-session";
import { QUESTIONS_1_TO_10 } from "./quiz-questions";

interface ScoreJarProps {
  answers: Record<number, string>;
  tokens: number;
  jarToken: string;
  onTokenChange: (token: string) => void;
  panelClass: string;
}

export function ScoreJar({ answers, tokens, jarToken, onTokenChange, panelClass }: ScoreJarProps) {
  const [custom, setCustom] = useState("");
  const { icon, label } = tokenParts(jarToken);
  const placed = QUESTIONS_1_TO_10.filter((q) => answers[q.qNumber]);
  return (
    <section aria-label="Block tower and results score jar" className={`rounded-2xl border p-4 shadow-md print:shadow-none ${panelClass}`}>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <h3 className="text-xs font-extrabold uppercase tracking-wider">Block Tower</h3>
          <div className="mt-2 flex h-40 flex-col-reverse gap-0.5 rounded-lg border border-dashed border-current/25 p-1.5">
            {placed.length === 0 && <p className="m-auto text-center text-[11px] opacity-60">No blocks were placed in this assessment.</p>}
            {placed.map((q) => <div key={q.qNumber} className={`h-3.5 rounded-sm border text-center text-[9px] font-extrabold leading-3 ${q.tetrominoClass}`}>Q{q.qNumber}</div>)}
          </div>
        </div>
        <div>
          <h3 className="text-xs font-extrabold uppercase tracking-wider">My Verified Score Jar</h3>
          <div className="relative mt-2 h-40 rounded-b-3xl rounded-t-lg border-2 border-current/40 bg-white/40 p-2" data-testid="score-jar">
            <div className="absolute -top-2 left-1/2 h-2 w-2/3 -translate-x-1/2 rounded-t border-2 border-b-0 border-current/40" aria-hidden="true" />
            <div className="flex h-full flex-wrap-reverse content-start items-end justify-center gap-0.5 overflow-hidden" aria-hidden="true">
              {Array.from({ length: tokens }, (_, i) => <span key={i} className="animate-in zoom-in text-lg leading-none" title={label}>{icon}</span>)}
            </div>
            {tokens === 0 && <p className="absolute inset-0 m-auto h-fit text-center text-[11px] opacity-60">Your next match can start your jar.</p>}
          </div>
          <p className="mt-1 text-center text-xs font-bold" aria-live="polite">{tokens} {label} earned</p>
        </div>
      </div>
      <div className="mt-3 border-t border-current/15 pt-3 print-hidden">
        <p className="text-xs font-bold">Fill my jar with:</p>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {JAR_TOKENS.map((token) => <button key={token} type="button" aria-pressed={jarToken === token} onClick={() => onTokenChange(token)} className={`rounded-lg border px-2 py-1 text-xs font-semibold ${jarToken === token ? "border-emerald-500 bg-emerald-500 text-slate-950" : "border-current/30"}`}>{token}</button>)}
        </div>
        <form className="mt-2 flex gap-1.5" onSubmit={(e) => { e.preventDefault(); if (custom.trim()) { onTokenChange(custom.trim().slice(0, 24)); setCustom(""); } }}>
          <input aria-label="Custom token label" value={custom} onChange={(e) => setCustom(e.target.value)} maxLength={24} placeholder="Or type your own (e.g. Mangoes)" className="min-w-0 flex-1 select-text rounded-lg border border-stone-400 bg-white px-2 py-1 text-xs text-slate-900" />
          <button type="submit" className="shrink-0 rounded-lg border border-current/30 px-2 py-1 text-xs font-bold">Use</button>
        </form>
      </div>
      <p className="mt-2 text-[11px] opacity-70">Your jar appears only after submission and contains one token for each answer verified against the 10-item answer key.</p>
    </section>
  );
}

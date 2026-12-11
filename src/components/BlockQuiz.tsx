import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { SpeechRecognition, SpeechRecognitionEvent } from "./speech-types";
import { QUESTIONS_1_TO_10 } from "./quiz-questions";
import { useLearnerProfiles } from "@/hooks/use-learner-profiles";
import type { FontMode, MusicTrack, TextSizeMode, ThemeMode, UDLPreferences } from "@/lib/learner-profiles";
import { LearnerAvatar } from "./LearnerAvatar";
import { ScenarioVisual } from "./ScenarioVisual";
import { ThekperHome } from "./ThekperHome";
import { QuizResults } from "./QuizResults";
import { ScoreJar } from "./ScoreJar";
import { DEFAULT_PROGRESS, jarTokenCount, loadProgress, matchSpokenOption, saveProgress } from "@/lib/exam-session";
import { MusicControls } from "./MusicControls";
import { useBackgroundMusic } from "@/hooks/use-background-music";

interface DragState {
  optionText: string;
  x: number;
  y: number;
  overBlank: boolean;
}

const TWENTY_MINUTES_SECONDS = 20 * 60;

export function BlockQuiz() {
  const { profiles, activeProfile, isLoaded, storageAvailable, createProfile, signIn, signOut, changeAvatar, changePreferences, logActivity, saveAttempt, saveFeedback, changeAttemptJar } = useLearnerProfiles();
  const [studentName, setStudentName] = useState("");
  const [hasStarted, setHasStarted] = useState(false);
  const attemptIdRef = useRef<string | null>(null);
  const completionRecordedRef = useRef(false);
  const [focusNotes, setFocusNotes] = useState(0);
  const [focusMessage, setFocusMessage] = useState("");

  const audioCtxRef = useRef<AudioContext | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(false);

  const playSound = useCallback(
    (type: "pickup" | "blast" | "miss" | "finish") => {
      if (!soundEnabled) return;
      try {
        const AudioContextClass =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioContextClass) return;
        if (!audioCtxRef.current) audioCtxRef.current = new AudioContextClass();
        const ctx = audioCtxRef.current;
        if (ctx.state === "suspended") void ctx.resume();
        const now = ctx.currentTime;
        const tone = (freq: number, offset: number, dur: number, wave: OscillatorType, vol: number) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = wave;
          osc.frequency.setValueAtTime(freq, now + offset);
          gain.gain.setValueAtTime(0.001, now + offset);
          gain.gain.exponentialRampToValueAtTime(vol, now + offset + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + dur);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + offset);
          osc.stop(now + offset + dur + 0.02);
        };
        if (type === "pickup") {
          tone(587.33, 0, 0.08, "square", 0.05);
        } else if (type === "blast") {
          tone(523.25, 0, 0.1, "square", 0.06);
          tone(659.25, 0.06, 0.1, "square", 0.06);
          tone(783.99, 0.12, 0.16, "triangle", 0.09);
        } else if (type === "miss") {
          tone(196, 0, 0.14, "sawtooth", 0.04);
        } else {
          tone(523.25, 0, 0.12, "triangle", 0.08);
          tone(659.25, 0.1, 0.12, "triangle", 0.08);
          tone(783.99, 0.2, 0.14, "triangle", 0.08);
          tone(1046.5, 0.32, 0.25, "triangle", 0.1);
        }
      } catch {
        // Ignore audio restrictions
      }
    },
    [soundEnabled],
  );

  const [currentIndex, setCurrentIndex] = useState(0);
  const [lockedAnswers, setLockedAnswers] = useState<Record<number, string>>({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [completedAt, setCompletedAt] = useState("");
  const [autoFlyingBlock, setAutoFlyingBlock] = useState<string | null>(null);
  const [spokenTranscript, setSpokenTranscript] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(TWENTY_MINUTES_SECONDS);

  const [theme, setTheme] = useState<ThemeMode>("neutral");
  const [fontMode, setFontMode] = useState<FontMode>("sans");
  const [textSize, setTextSize] = useState<TextSizeMode>("normal");
  const [extraSpacing, setExtraSpacing] = useState(false);
  const [scenarioVisuals, setScenarioVisuals] = useState(true);
  const [minimalistMode, setMinimalistMode] = useState(false);
  const [musicEnabled, setMusicEnabled] = useState(false);
  const [musicTrack, setMusicTrack] = useState<MusicTrack>("soft-ambient");
  const [readAloudEnabled, setReadAloudEnabled] = useState(true);
  const [speechEnabled, setSpeechEnabled] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [jarToken, setJarToken] = useState(DEFAULT_PROGRESS.jarToken);
  const [speechDraft, setSpeechDraft] = useState<number | null>(null);
  const [speechSupported, setSpeechSupported] = useState(true);
  const [micBlocked, setMicBlocked] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState<"reset" | "submit" | null>(null);
  const restoredForRef = useRef<string | null>(null);
  const musicMessage = useBackgroundMusic(musicEnabled, musicTrack);

  const blankSlotRef = useRef<HTMLSpanElement | null>(null);
  const [dragState, setDragState] = useState<DragState | null>(null);

  const currentQuestion = QUESTIONS_1_TO_10[currentIndex]!;
  const lockedBlockText = lockedAnswers[currentQuestion.qNumber];
  const isLocked = Boolean(lockedBlockText);

  useEffect(() => {
    if (!hasStarted || isSubmitted) return;
    let lastNoteAt = 0;
    const recordFocusNote = (detail: string) => {
      const now = Date.now();
      if (now - lastNoteAt < 3000) return;
      lastNoteAt = now;
      setFocusNotes((count) => count + 1);
      setFocusMessage("A gentle focus note was saved. Your progress is safe.");
      logActivity("focus-note", detail);
    };
    const onVisibilityChange = () => {
      if (document.hidden) recordFocusNote("Switched away from the assessment tab; no answers were changed.");
      else setFocusMessage("Welcome back. Your assessment is still here.");
    };
    const onWindowBlur = () => {
      if (!document.hidden) recordFocusNote("Changed window focus during the assessment; no answers were changed.");
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("blur", onWindowBlur);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("blur", onWindowBlur);
    };
  }, [hasStarted, isSubmitted, logActivity]);

  useEffect(() => {
    if (!hasStarted || isSubmitted) return;
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(interval);
          setFocusMessage("Time is up. Review your blocks and press Submit Exam when you are ready.");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, [hasStarted, isSubmitted]);

  useEffect(() => {
    const w = window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown };
    setSpeechSupported(Boolean(w.SpeechRecognition || w.webkitSpeechRecognition));
  }, []);

  // Restore saved exam progress and jar for the signed-in learner after reloads.
  useEffect(() => {
    if (!isLoaded) return;
    const id = activeProfile?.id ?? null;
    if (restoredForRef.current === id) return;
    restoredForRef.current = id;
    if (!id) return;
    const { session, jarToken: savedToken } = loadProgress(id);
    setJarToken(savedToken);
    if (!session) return;
    attemptIdRef.current = session.attemptId;
    completionRecordedRef.current = session.completionRecorded;
    setCurrentIndex(Math.min(Math.max(0, session.currentIndex), QUESTIONS_1_TO_10.length - 1));
    setLockedAnswers(session.answers);
    setSecondsLeft(session.secondsLeft);
    setFocusNotes(session.focusNotes);
    setIsSubmitted(session.isSubmitted);
    setCompletedAt(session.completedAt ?? "");
    setHasStarted(true);
  }, [isLoaded, activeProfile?.id]);


  const stopSpeech = useCallback(() => {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setIsSpeaking(false);
  }, []);

  useEffect(() => () => stopSpeech(), [stopSpeech]);

  useEffect(() => {
    if (!activeProfile) return;
    const preferences = activeProfile.preferences;
    setStudentName(activeProfile.name);
    setTheme(preferences.theme);
    setFontMode(preferences.fontMode);
    setTextSize(preferences.textSize);
    setExtraSpacing(preferences.extraSpacing);
    setSoundEnabled(preferences.soundEnabled);
    setScenarioVisuals(preferences.scenarioVisuals);
    setMinimalistMode(preferences.minimalistMode);
    setMusicEnabled(preferences.musicEnabled);
    setMusicTrack(preferences.musicTrack);
    setReadAloudEnabled(preferences.readAloudEnabled);
    setSpeechEnabled(preferences.speechEnabled);
  }, [activeProfile]);

  const updatePreferences = (patch: Partial<UDLPreferences>) => {
    if (patch.theme !== undefined) setTheme(patch.theme);
    if (patch.fontMode !== undefined) setFontMode(patch.fontMode);
    if (patch.textSize !== undefined) setTextSize(patch.textSize);
    if (patch.extraSpacing !== undefined) setExtraSpacing(patch.extraSpacing);
    if (patch.soundEnabled !== undefined) setSoundEnabled(patch.soundEnabled);
    if (patch.scenarioVisuals !== undefined) setScenarioVisuals(patch.scenarioVisuals);
    if (patch.minimalistMode !== undefined) setMinimalistMode(patch.minimalistMode);
    if (patch.musicEnabled !== undefined) setMusicEnabled(patch.musicEnabled);
    if (patch.musicTrack !== undefined) setMusicTrack(patch.musicTrack);
    if (patch.readAloudEnabled !== undefined) setReadAloudEnabled(patch.readAloudEnabled);
    if (patch.speechEnabled !== undefined) setSpeechEnabled(patch.speechEnabled);
    changePreferences(patch);
  };

  useEffect(() => {
    const id = activeProfile?.id;
    if (!id || restoredForRef.current !== id) return;
    const session = hasStarted && attemptIdRef.current
      ? { attemptId: attemptIdRef.current, currentIndex, answers: lockedAnswers, secondsLeft, focusNotes, isSubmitted, completionRecorded: isSubmitted, ...(completedAt ? { completedAt } : {}) }
      : null;
    saveProgress(id, { session, jarToken });
  }, [activeProfile?.id, hasStarted, currentIndex, lockedAnswers, secondsLeft, focusNotes, isSubmitted, completedAt, jarToken]);

  const handleStartQuiz = () => {
    if (!activeProfile) return;
    window.scrollTo({ top: 0, behavior: "auto" });
    setStudentName(activeProfile.name);
    setHasStarted(true);
    setSecondsLeft(TWENTY_MINUTES_SECONDS);
    setCurrentIndex(0);
    setLockedAnswers({});
    setIsSubmitted(false);
    setCompletedAt("");
    setSpokenTranscript("");
    setAutoFlyingBlock(null);
    setFocusNotes(0);
    setFocusMessage("");
    setSpeechDraft(null);
    attemptIdRef.current = crypto.randomUUID();
    completionRecordedRef.current = false;
    logActivity("exam-started", "Started the 10-question CESC Block Blast assessment.");
    playSound("pickup");
  };

  const handleReturnHome = () => {
    window.scrollTo({ top: 0, behavior: "auto" });
    stopSpeech();
    setHasStarted(false);
    setIsSubmitted(false);
    setCompletedAt("");
    setCurrentIndex(0);
    setLockedAnswers({});
    setDragState(null);
    setFocusMessage("");
    setSpeechDraft(null);
    setSpokenTranscript("");
    attemptIdRef.current = null;
  };

  const handleResetProgress = () => {
    setConfirmDialog(null);
    logActivity("progress-reset", "Started fresh: cleared saved exam progress on this device after confirmation.");
    handleReturnHome();
  };

  const handleReadAloud = () => {
    if (!("speechSynthesis" in window)) return;
    if (isSpeaking) {
      stopSpeech();
      return;
    }
    stopSpeech();
    const fullQuestion = `${currentQuestion.questionBeforeBlank} missing block ${currentQuestion.questionAfterBlank}`;
    const text = [
      `Question ${currentQuestion.qNumber}. ${currentQuestion.situationTitle}.`,
      ...currentQuestion.situationLines,
      fullQuestion,
      "Answer blocks:",
      ...currentQuestion.options.map((o, i) => `Block ${i + 1}: ${o}`),
    ].join(" ");
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = fontMode === "dyslexia" ? 0.9 : 1.0;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const commitBlockToMissingSlot = useCallback(
    (optionText: string) => {
      if (isSubmitted) return;
      const previous = lockedAnswers[currentQuestion.qNumber];
      stopSpeech();
      setSpeechDraft(null);
      setAutoFlyingBlock(optionText);
      playSound("blast");
      window.setTimeout(() => {
        setLockedAnswers((prev) => ({ ...prev, [currentQuestion.qNumber]: optionText }));
        logActivity("answer-updated", `${previous ? "Updated" : "Selected"} Item ${currentQuestion.qNumber}: "${optionText}".${previous ? ` Previous choice: "${previous}".` : ""}`);
        setAutoFlyingBlock(null);
      }, 360);
    },
    [currentQuestion.qNumber, isSubmitted, lockedAnswers, logActivity, playSound, stopSpeech],
  );

  const clearBlock = () => {
    const previous = lockedAnswers[currentQuestion.qNumber];
    if (!previous) return;
    setLockedAnswers((prev) => {
      const next = { ...prev };
      delete next[currentQuestion.qNumber];
      return next;
    });
    logActivity("answer-updated", `Cleared Item ${currentQuestion.qNumber}. Previous choice: "${previous}".`);
  };

  const handleVoiceAnswer = () => {
    if (isSubmitted || autoFlyingBlock || isListening) return;
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognition;
      webkitSpeechRecognition?: new () => SpeechRecognition;
    };
    const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SpeechRec) {
      setSpeechSupported(false);
      setSpokenTranscript("Voice input isn't available in this browser. You can drag, tap, or use the keyboard to place a block.");
      return;
    }
    stopSpeech();
    const recognition = new SpeechRec();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    setIsListening(true);
    setSpeechDraft(null);
    setSpokenTranscript('Listening… say a block number (like "block two") or words from the answer.');
    playSound("pickup");

    recognition.onresult = (event: SpeechRecognitionEvent) => {
      const transcript = event.results[0]?.[0]?.transcript?.toLowerCase().trim() ?? "";
      const match = matchSpokenOption(transcript, currentQuestion.options);
      if (match === null) {
        setSpokenTranscript(`Heard: "${transcript}" — no block matched. Try again or pick a block yourself.`);
        return;
      }
      setSpokenTranscript(`Heard: "${transcript}"`);
      setSpeechDraft(match);
    };
    recognition.onerror = (event) => {
      const code = event.error;
      if (code === "not-allowed" || code === "service-not-allowed") {
        setMicBlocked(true);
        setSpokenTranscript("Microphone permission is off. Allow the microphone in your browser, or pick a block by dragging or tapping.");
      } else setSpokenTranscript("Could not catch that clearly. Try again or pick a block yourself.");
      setIsListening(false);
    };
    recognition.onend = () => setIsListening(false);
    recognition.start();
  };

  const checkOverBlank = useCallback((clientX: number, clientY: number) => {
    const el = blankSlotRef.current;
    if (!el) return false;
    const rect = el.getBoundingClientRect();
    return (
      clientX >= rect.left - 28 &&
      clientX <= rect.right + 28 &&
      clientY >= rect.top - 28 &&
      clientY <= rect.bottom + 28
    );
  }, []);

  useEffect(() => {
    if (!dragState) return;
    const onMove = (e: PointerEvent) => {
      setDragState((prev) =>
        prev ? { ...prev, x: e.clientX, y: e.clientY, overBlank: checkOverBlank(e.clientX, e.clientY) } : null,
      );
    };
    const onUp = (e: PointerEvent) => {
      const dropped = dragState.optionText;
      const hitBlank = checkOverBlank(e.clientX, e.clientY);
      setDragState(null);
      if (hitBlank) commitBlockToMissingSlot(dropped);
      else playSound("miss");
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [dragState, checkOverBlank, commitBlockToMissingSlot, playSound]);

  const handleBlockPointerDown = (e: React.PointerEvent<HTMLDivElement>, optionText: string) => {
    if (isSubmitted || autoFlyingBlock) return;
    e.preventDefault();
    playSound("pickup");
    setDragState({ optionText, x: e.clientX, y: e.clientY, overBlank: checkOverBlank(e.clientX, e.clientY) });
  };

  const goTo = (index: number) => {
    window.scrollTo({ top: 0, behavior: "auto" });
    stopSpeech();
    setSpokenTranscript("");
    setSpeechDraft(null);
    setCurrentIndex(Math.min(Math.max(0, index), QUESTIONS_1_TO_10.length - 1));
  };

  const handleSubmitExam = () => {
    setConfirmDialog(null);
    stopSpeech();
    setSpeechDraft(null);
    setCompletedAt(new Date().toISOString());
    setIsSubmitted(true);
    playSound("finish");
  };

  const formattedTimer = useMemo(() => {
    const mins = Math.floor(secondsLeft / 60);
    const secs = secondsLeft % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  }, [secondsLeft]);

  const timeUsedLabel = useMemo(() => {
    const used = Math.max(0, TWENTY_MINUTES_SECONDS - secondsLeft);
    return `${Math.floor(used / 60)}m ${(used % 60).toString().padStart(2, "0")}s`;
  }, [secondsLeft]);

  const matchedCount = useMemo(
    () => QUESTIONS_1_TO_10.reduce((acc, q) => (lockedAnswers[q.qNumber] === q.correctAnswer ? acc + 1 : acc), 0),
    [lockedAnswers],
  );
  const lockedCount = Object.keys(lockedAnswers).length;
  const currentPreferences = useMemo<UDLPreferences>(() => ({ theme, fontMode, textSize, extraSpacing, soundEnabled, scenarioVisuals, minimalistMode, readAloudEnabled, speechEnabled, musicEnabled, musicTrack }), [theme, fontMode, textSize, extraSpacing, soundEnabled, scenarioVisuals, minimalistMode, readAloudEnabled, speechEnabled, musicEnabled, musicTrack]);

  useEffect(() => {
    if (isSubmitted) window.scrollTo({ top: 0, behavior: "auto" });
  }, [isSubmitted]);

  useEffect(() => {
    if (!isSubmitted || completionRecordedRef.current || !activeProfile || !attemptIdRef.current) return;
    completionRecordedRef.current = true;
    saveAttempt({
      id: attemptIdRef.current,
      completedAt: completedAt || new Date().toISOString(),
      score: matchedCount,
      total: QUESTIONS_1_TO_10.length,
      answered: lockedCount,
      timeUsedSeconds: TWENTY_MINUTES_SECONDS - secondsLeft,
      focusNotes,
      answers: lockedAnswers,
      matchedItems: QUESTIONS_1_TO_10.filter((question) => lockedAnswers[question.qNumber] === question.correctAnswer).map((question) => question.qNumber),
      jarTokensEarned: matchedCount,
      jarToken,
      preferences: { ...currentPreferences },
    });
  }, [isSubmitted, activeProfile, saveAttempt, matchedCount, lockedCount, secondsLeft, focusNotes, lockedAnswers, completedAt, jarToken, currentPreferences]);

  const badgeTitle = useMemo(() => {
    if (matchedCount >= 9) return "Block Blast Grandmaster";
    if (matchedCount >= 7) return "Tetromino Builder";
    if (matchedCount >= 5) return "Grid Explorer";
    return "Block Finisher";
  }, [matchedCount]);

  const bgStyle: React.CSSProperties =
    theme === "neutral"
      ? { backgroundColor: "#f5f5f3" }
      : theme === "arcade"
      ? {
          backgroundColor: "#090d1a",
          backgroundImage:
            "radial-gradient(circle at 15% 20%, rgba(34, 211, 238, 0.16), transparent 35%), radial-gradient(circle at 85% 25%, rgba(192, 132, 252, 0.16), transparent 35%), radial-gradient(circle at 50% 85%, rgba(250, 204, 21, 0.12), transparent 40%), linear-gradient(to right, rgba(148, 163, 184, 0.07) 1px, transparent 1px), linear-gradient(to bottom, rgba(148, 163, 184, 0.07) 1px, transparent 1px)",
          backgroundSize: "100% 100%, 100% 100%, 100% 100%, 28px 28px, 28px 28px",
        }
      : theme === "calm"
        ? {
            backgroundColor: "#f6efe2",
            backgroundImage:
              "linear-gradient(to right, rgba(120, 113, 108, 0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(120, 113, 108, 0.08) 1px, transparent 1px)",
            backgroundSize: "28px 28px",
          }
        : {
            backgroundColor: "#eef2ff",
            backgroundImage:
              "linear-gradient(to right, rgba(79, 70, 229, 0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(79, 70, 229, 0.08) 1px, transparent 1px)",
            backgroundSize: "28px 28px",
          };

  const panelClass =
    theme === "neutral"
      ? "bg-white/95 border-stone-300 text-stone-900"
      : theme === "arcade"
        ? "bg-slate-900/90 border-slate-700/90 text-slate-100"
        : theme === "calm"
          ? "bg-white/95 border-stone-300 text-stone-900"
          : "bg-white/95 border-indigo-200 text-slate-900";

  const fontClass = `${fontMode === "serif" ? "font-serif" : "font-sans"} ${fontMode === "dyslexia" || extraSpacing ? "tracking-wider leading-loose" : "leading-snug"}`;

  const sizeClass = textSize === "xlarge" ? "text-lg" : textSize === "large" ? "text-base" : "text-sm";

  const activeFilledBlock = lockedBlockText ?? autoFlyingBlock;
  const isWholeBlock = Boolean(activeFilledBlock);
  const resultCompletedAt = completedAt || activeProfile?.attempts.find((attempt) => attempt.id === attemptIdRef.current)?.completedAt || new Date().toISOString();

  const handleJarTokenChange = (token: string) => {
    setJarToken(token);
    logActivity("jar-updated", `Chose ${token} for the results Score Jar.`);
    if (isSubmitted && attemptIdRef.current) changeAttemptJar(attemptIdRef.current, token);
  };

  return (
    <div
      style={bgStyle}
      className={`min-h-screen select-none transition-all ${theme === "arcade" ? "text-slate-100" : "text-stone-900"} ${fontClass} ${sizeClass}`}
    >
      <header className={`top-0 z-30 border-b px-3 py-2 backdrop-blur sm:sticky ${panelClass}`}>
        <div className="mx-auto max-w-7xl">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <div className="grid shrink-0 grid-cols-2 gap-0.5 rounded border border-stone-500 bg-stone-800 p-1" aria-hidden="true"><span className="h-2.5 w-2.5 rounded-[2px] bg-stone-300" /><span className="h-2.5 w-2.5 rounded-[2px] bg-emerald-400" /><span className="h-2.5 w-2.5 rounded-[2px] bg-stone-400" /><span className="h-2.5 w-2.5 rounded-[2px] bg-emerald-600" /></div>
              <div className="min-w-0"><h1 className="font-editorial text-2xl tracking-[0.16em]">THEKPER</h1><p className="max-w-xl text-[10px] leading-tight opacity-75 sm:text-xs">The keeper of learning where learners can show their knowledge in their own way.</p></div>
            </div>
            {activeProfile && <div className="hidden items-center gap-2 sm:flex"><LearnerAvatar avatar={activeProfile.avatar} name={activeProfile.name} size="small" /><span className="max-w-32 truncate text-xs font-bold">{activeProfile.name}</span></div>}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
            {hasStarted && !isSubmitted && readAloudEnabled && <button type="button" onClick={handleReadAloud} className="rounded-lg bg-sky-500 px-2.5 py-1 font-bold text-slate-950 hover:bg-sky-400">{isSpeaking ? "Stop Voice" : "Read Aloud"}</button>}
            {hasStarted && !isSubmitted && speechEnabled && <button type="button" onClick={handleVoiceAnswer} disabled={Boolean(autoFlyingBlock) || isListening} title={!speechSupported ? "Voice input isn't available in this browser" : micBlocked ? "Microphone permission is off" : undefined} className={`rounded-lg px-2.5 py-1 font-bold ${isListening ? "bg-rose-500 text-white" : !speechSupported || micBlocked ? "border border-dashed border-fuchsia-400 text-fuchsia-600" : "bg-fuchsia-500 text-white hover:bg-fuchsia-400 disabled:opacity-40"}`}>{isListening ? "Listening..." : !speechSupported ? "Speak Answer (unavailable)" : micBlocked ? "Speak Answer (mic off)" : "Speak Answer"}</button>}
            <button type="button" onClick={() => updatePreferences({ soundEnabled: !soundEnabled })} className={`rounded-lg border px-2.5 py-1 font-semibold ${panelClass}`}>SFX: {soundEnabled ? "On" : "Off"}</button>
            {hasStarted && <MusicControls compact enabled={musicEnabled} track={musicTrack} onChange={updatePreferences} />}
            <select aria-label="Font style" value={fontMode} onChange={(event) => updatePreferences({ fontMode: event.target.value as FontMode })} className={`rounded-lg border px-2 py-1 text-xs font-semibold ${theme === "arcade" ? "border-slate-500/40 bg-slate-800 text-white" : "border-stone-400 bg-white text-stone-900"}`}><option value="sans">Sans Font</option><option value="dyslexia">Dyslexia Font</option><option value="serif">Serif Font</option></select>
            <select aria-label="Color theme" value={theme} onChange={(event) => updatePreferences({ theme: event.target.value as ThemeMode })} className={`rounded-lg border px-2 py-1 text-xs font-semibold ${theme === "arcade" ? "border-slate-500/40 bg-slate-800 text-white" : "border-stone-400 bg-white text-stone-900"}`}><option value="neutral">THEKPER Neutral</option><option value="arcade">Tetris Neon</option><option value="calm">Warm Blocks</option><option value="light">Soft Grid</option></select>
            <button type="button" onClick={() => updatePreferences({ textSize: textSize === "normal" ? "large" : textSize === "large" ? "xlarge" : "normal" })} className={`rounded-lg border px-2.5 py-1 font-semibold ${panelClass}`}>Size: {textSize === "normal" ? "1x" : textSize === "large" ? "1.2x" : "1.4x"}</button>
            {activeProfile && (hasStarted || isSubmitted) && <button type="button" onClick={() => setConfirmDialog("reset")} className="rounded-lg border border-rose-400 px-2.5 py-1 font-semibold text-rose-600">Start Fresh / Reset Progress</button>}
            <div aria-live="polite" className={`ml-auto rounded-lg border px-3 py-1 font-mono text-xs font-bold sm:text-sm ${secondsLeft <= 120 && hasStarted ? "border-rose-400 bg-rose-500 text-white" : theme === "arcade" ? "border-cyan-400/60 bg-cyan-500/15 text-cyan-300" : "border-stone-400 bg-stone-100 text-stone-800"}`}>{formattedTimer}</div>
          </div>
        </div>
        {musicMessage && <p role="status" className="mx-auto mt-2 max-w-7xl text-xs font-semibold text-amber-700 print-hidden">{musicMessage}</p>}
      </header>

      <main className="mx-auto max-w-7xl px-3 py-3 print:max-w-none print:p-0">
        {!hasStarted ? (
          <ThekperHome profiles={profiles} activeProfile={activeProfile} isLoaded={isLoaded} storageAvailable={storageAvailable} onCreateProfile={createProfile} onSignIn={signIn} onSignOut={signOut} onAvatarChange={changeAvatar} onPreferencesChange={updatePreferences} onStart={handleStartQuiz} />
        ) : isSubmitted ? (
          <QuizResults attemptId={attemptIdRef.current ?? ""} completedAt={resultCompletedAt} preferences={currentPreferences} activity={activeProfile?.activity ?? []} reward={<ScoreJar answers={lockedAnswers} tokens={jarTokenCount(matchedCount, true)} jarToken={jarToken} onTokenChange={handleJarTokenChange} panelClass={panelClass} />} studentName={studentName} matchedCount={matchedCount} lockedCount={lockedCount} timeUsedLabel={timeUsedLabel} focusNotes={focusNotes} badgeTitle={badgeTitle} answers={lockedAnswers} panelClass={panelClass} onFeedback={saveFeedback} onHome={handleReturnHome} />
        ) : (
          <div className="space-y-2.5">
            <div className={`rounded-xl border px-3 py-2 ${panelClass}`}>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span>
                  <strong>Rules:</strong> Drag or tap a block into the <strong>[MISSING BLOCK]</strong>, or use <strong>Speak Answer</strong> and confirm the spoken draft. You can change or clear any block and move between items until you press <strong>Submit Exam</strong>.
                </span>
                {spokenTranscript && <span className="rounded bg-fuchsia-500/20 px-2 py-0.5 font-semibold text-fuchsia-500">{spokenTranscript}</span>}
                {focusMessage && <span aria-live="polite" className="rounded bg-emerald-500/15 px-2 py-0.5 font-semibold text-emerald-600">{focusMessage}</span>}
              </div>
              <div className="mt-2 grid grid-cols-10 gap-1.5">
                {QUESTIONS_1_TO_10.map((q, idx) => {
                  const done = Boolean(lockedAnswers[q.qNumber]);
                  const active = idx === currentIndex;
                  return (
                    <button
                      type="button"
                      key={q.qNumber}
                      onClick={() => goTo(idx)}
                      aria-current={active ? "step" : undefined}
                      aria-label={`Go to question ${q.qNumber}${done ? " (placed)" : ""}`}
                      className={`rounded-lg border py-1 text-center text-xs font-extrabold ${
                        done ? q.tetrominoClass : active ? "border-cyan-400 bg-cyan-500/20 text-cyan-200 ring-2 ring-cyan-400/60" : "border-slate-600/50 opacity-50"
                      }`}
                    >
                      Q{q.qNumber}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 items-stretch gap-3 lg:grid-cols-12">
              <section className="flex flex-col gap-3 lg:col-span-7">
                <div className={`rounded-2xl border p-4 shadow-md ${panelClass}`}>
                  <div className="text-xs font-extrabold uppercase tracking-wider text-cyan-400">
                    Question {currentQuestion.qNumber} of 10 • {currentQuestion.situationTitle}
                  </div>
                  <ul className="mt-1.5 list-disc space-y-1 pl-4">
                    {currentQuestion.situationLines.map((line, i) => (
                      <li key={i}>{line}</li>
                    ))}
                  </ul>
                  {scenarioVisuals && !minimalistMode && <ScenarioVisual questionNumber={currentQuestion.qNumber} title={currentQuestion.situationTitle} />}
                </div>

                <div
                  className={`flex flex-1 flex-col justify-between rounded-2xl border-2 p-4 shadow-lg transition ${isWholeBlock ? currentQuestion.tetrominoClass : panelClass}`}
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-1 text-xs font-extrabold uppercase tracking-wider">
                      <span>Question Block #{currentQuestion.qNumber}</span>
                      <span>{isWholeBlock ? "Block placed — change or clear it anytime" : "Missing Block Slot — Drop, Tap or Speak"}</span>
                    </div>
                    <div className="mt-2.5 font-bold leading-relaxed">
                      <span>{currentQuestion.questionBeforeBlank}</span>
                      <span
                        ref={blankSlotRef}
                        className={`mx-1 inline-flex min-w-[160px] items-center justify-center rounded-xl border-2 px-3 py-1.5 text-center transition ${
                          autoFlyingBlock
                            ? `${currentQuestion.tetrominoClass} scale-105 animate-pulse`
                            : isLocked
                              ? "border-slate-950/30 bg-white/90 font-extrabold text-slate-950"
                              : dragState?.overBlank
                                ? "scale-105 border-cyan-300 bg-cyan-400/30 text-cyan-200"
                                : "border-dashed border-amber-400 bg-amber-400/15 text-amber-300"
                        }`}
                      >
                        {activeFilledBlock ? activeFilledBlock : "[ MISSING BLOCK ]"}
                      </span>
                      <span>{currentQuestion.questionAfterBlank}</span>
                    </div>
                  </div>
                  {speechDraft !== null && currentQuestion.options[speechDraft] && (
                    <div role="status" className="mt-4 rounded-xl border-2 border-dashed border-fuchsia-500 bg-fuchsia-500/10 p-3 text-stone-900">
                      <div className="text-[11px] font-extrabold uppercase tracking-wider text-fuchsia-700">Spoken Draft Preview — not placed yet</div>
                      <p className="mt-1 font-semibold">Block {speechDraft + 1}: {currentQuestion.options[speechDraft]}</p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <button type="button" onClick={() => commitBlockToMissingSlot(currentQuestion.options[speechDraft] ?? "")} className="rounded-lg bg-fuchsia-600 px-3 py-1.5 text-xs font-extrabold text-white">Confirm / Place Draft</button>
                        <button type="button" onClick={() => { setSpeechDraft(null); setSpokenTranscript(""); }} className="rounded-lg border border-stone-400 px-3 py-1.5 text-xs font-bold">Discard Draft</button>
                      </div>
                      <p className="mt-1.5 text-[11px] opacity-75">Or pick a different block yourself on the right.</p>
                    </div>
                  )}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-current/15 pt-2">
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={() => goTo(currentIndex - 1)} disabled={currentIndex === 0} className="rounded-xl border border-current/30 px-3 py-2 text-xs font-bold disabled:opacity-40">← Previous</button>
                      {isLocked && <button type="button" onClick={clearBlock} className="rounded-xl border border-current/30 px-3 py-2 text-xs font-bold">Clear Block</button>}
                    </div>
                    {currentIndex < QUESTIONS_1_TO_10.length - 1 ? (
                      <button type="button" onClick={() => goTo(currentIndex + 1)} className="shrink-0 rounded-xl bg-slate-950 px-4 py-2 text-xs font-extrabold text-white shadow hover:bg-slate-800 sm:text-sm">Next Question →</button>
                    ) : (
                      <button type="button" onClick={() => setConfirmDialog("submit")} className="shrink-0 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-extrabold text-white shadow hover:bg-emerald-500 sm:text-sm">Submit Exam</button>
                    )}
                  </div>
                </div>
              </section>

              <aside className={`rounded-2xl border p-4 shadow-md lg:col-span-5 ${panelClass}`}>
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-extrabold sm:text-base">Answer Blocks</h2>
                  <span className="text-xs opacity-75">{isLocked ? "Pick another to change" : "Uncolored until placed"}</span>
                </div>
                <div className="mt-2.5 grid grid-cols-1 gap-2.5">
                  {currentQuestion.options.map((opt, idx) => {
                    const isPlacedHere = lockedBlockText === opt || autoFlyingBlock === opt;
                    const isDraggingThis = dragState?.optionText === opt;
                    return (
                      <div
                        key={opt}
                        role="button"
                        tabIndex={0}
                        aria-pressed={isPlacedHere}
                        aria-label={`Block ${idx + 1}: ${opt}`}
                        onPointerDown={(e) => handleBlockPointerDown(e, opt)}
                        onKeyDown={(e) => {
                          if ((e.key === "Enter" || e.key === " ") && !autoFlyingBlock) {
                            e.preventDefault();
                            commitBlockToMissingSlot(opt);
                          }
                        }}
                        className={`touch-none rounded-xl border-2 p-3 transition-all ${
                          isPlacedHere
                            ? `${currentQuestion.tetrominoClass} scale-[1.01]`
                            : speechDraft !== null && currentQuestion.options[speechDraft] === opt
                              ? "border-dashed border-fuchsia-500 bg-fuchsia-500/10 ring-2 ring-fuchsia-400"
                            : theme === "arcade"
                              ? "border-slate-600 bg-slate-800/90 text-slate-200 hover:border-cyan-400"
                              : "border-stone-400 bg-stone-100 text-stone-900 hover:border-sky-600"
                        } ${isDraggingThis ? "opacity-35" : "opacity-100"} cursor-grab active:cursor-grabbing`}
                      >
                        <div className="flex items-center justify-between text-[11px] font-extrabold uppercase tracking-wider opacity-80">
                          <span>Block {idx + 1}</span>
                          <span>{isPlacedHere ? "Placed" : speechDraft !== null && currentQuestion.options[speechDraft] === opt ? "Spoken Draft" : "Drag or press Enter"}</span>
                        </div>
                        <div className="mt-1 font-semibold leading-snug">{opt}</div>
                      </div>
                    );
                  })}
                </div>
                <p className="mt-3 text-[11px] opacity-70">{lockedCount}/10 blocks placed. Unplaced items stay open until you submit.</p>
              </aside>
            </div>
          </div>
        )}
      </main>

      {confirmDialog && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/50 p-4" role="presentation">
          <div role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" className="w-full max-w-md rounded-2xl bg-white p-5 text-stone-900 shadow-2xl">
            <h2 id="confirm-title" className="text-lg font-bold">{confirmDialog === "reset" ? "Start fresh?" : "Submit your exam?"}</h2>
            <p className="mt-2 text-sm">{confirmDialog === "reset" ? "This clears your placed blocks, timer and unsubmitted results for this exam on this device. Your profile, settings, saved attempts and activity log stay." : `You placed ${lockedCount} of 10 blocks. After submitting, you'll see your answers next to the answer key.`}</p>
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" autoFocus onClick={() => setConfirmDialog(null)} className="rounded-xl border border-stone-400 px-4 py-2 text-sm font-bold">{confirmDialog === "reset" ? "Keep My Progress" : "Keep Working"}</button>
              <button type="button" onClick={confirmDialog === "reset" ? handleResetProgress : handleSubmitExam} className={`rounded-xl px-4 py-2 text-sm font-bold text-white ${confirmDialog === "reset" ? "bg-rose-600" : "bg-emerald-600"}`}>{confirmDialog === "reset" ? "Yes, Reset Progress" : "Yes, Submit Exam"}</button>
            </div>
          </div>
        </div>
      )}

      {dragState && (
        <div
          style={{ left: dragState.x, top: dragState.y, transform: "translate(-50%, -50%)" }}
          className={`pointer-events-none fixed z-50 w-72 rounded-xl border-2 p-3 shadow-2xl ${
            dragState.overBlank ? `${currentQuestion.tetrominoClass} scale-105` : "border-slate-400 bg-slate-800 text-white"
          }`}
        >
          <div className="text-[10px] font-extrabold uppercase">{dragState.overBlank ? "Drop to Complete Block!" : "Moving Block..."}</div>
          <div className="mt-0.5 text-xs font-bold sm:text-sm">{dragState.optionText}</div>
        </div>
      )}
    </div>
  );
}

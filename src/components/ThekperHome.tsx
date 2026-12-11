import { useId, useState, type FormEvent } from "react";
import { BookOpen, Check, Clock3, Eye, MessageSquareText, Mic2, MousePointer2, Printer, Volume2 } from "lucide-react";
import { AVATAR_PRESETS, DEFAULT_PREFERENCES, type LearnerProfile, type UDLPreferences } from "@/lib/learner-profiles";
import { LearnerAvatar } from "./LearnerAvatar";
import { MusicControls } from "./MusicControls";
import { ProfilePrintSummary } from "./PrintableSummary";

interface HomeProps {
  profiles: LearnerProfile[];
  activeProfile: LearnerProfile | null;
  isLoaded: boolean;
  storageAvailable: boolean;
  onCreateProfile: (name: string, avatar: string) => void;
  onSignIn: (id: string) => void;
  onSignOut: () => void;
  onAvatarChange: (avatar: string) => void;
  onPreferencesChange: (patch: Partial<UDLPreferences>) => void;
  onStart: () => void;
}

function PreferenceToggle({ label, description, checked, onChange }: { label: string; description: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)} className="flex w-full items-center justify-between gap-3 rounded-xl border border-stone-300 bg-white p-3 text-left transition hover:border-stone-500">
      <span><span className="block text-sm font-bold">{label}</span><span className="mt-0.5 block text-xs opacity-70">{description}</span></span>
      <span className={`relative h-6 w-11 shrink-0 rounded-full transition ${checked ? "bg-emerald-600" : "bg-stone-300"}`} aria-hidden="true"><span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${checked ? "left-[22px]" : "left-0.5"}`} /></span>
    </button>
  );
}

export function PreferenceControls({ preferences, onChange }: { preferences: UDLPreferences; onChange: (patch: Partial<UDLPreferences>) => void }) {
  return (
    <div className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-2">
        <PreferenceToggle label="Visuals / Photos" description="Show or hide scenario photos and visual cards." checked={preferences.scenarioVisuals} onChange={(value) => onChange({ scenarioVisuals: value })} />
        <PreferenceToggle label="Simple & Minimalist Mode" description="Reduce badges and decorative cards; keep questions and answer blocks focused." checked={preferences.minimalistMode} onChange={(value) => onChange({ minimalistMode: value })} />
        <PreferenceToggle label="Read Aloud" description="Hear the scenario, question, and answer blocks." checked={preferences.readAloudEnabled} onChange={(value) => onChange({ readAloudEnabled: value })} />
        <PreferenceToggle label="Speech-to-Text" description="Speak an answer instead of dragging, when supported." checked={preferences.speechEnabled} onChange={(value) => onChange({ speechEnabled: value })} />
        <PreferenceToggle label="Game Sound Effects" description="Off by default; enables block and completion sounds." checked={preferences.soundEnabled} onChange={(value) => onChange({ soundEnabled: value })} />
        <PreferenceToggle label="Extra Spacing" description="More space between letters and lines." checked={preferences.extraSpacing} onChange={(value) => onChange({ extraSpacing: value })} />
        <MusicControls enabled={preferences.musicEnabled} track={preferences.musicTrack} onChange={onChange} />
      </div>
      <div className="grid gap-2 sm:grid-cols-3">
        <label className="text-xs font-bold">Font style
          <select value={preferences.fontMode} onChange={(event) => onChange({ fontMode: event.target.value as UDLPreferences["fontMode"] })} className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-slate-900">
            <option value="sans">Clear sans</option><option value="dyslexia">Dyslexia-friendly</option><option value="serif">Editorial serif</option>
          </select>
        </label>
        <label className="text-xs font-bold">Text size
          <select value={preferences.textSize} onChange={(event) => onChange({ textSize: event.target.value as UDLPreferences["textSize"] })} className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-slate-900">
            <option value="normal">Standard</option><option value="large">Large</option><option value="xlarge">Extra large</option>
          </select>
        </label>
        <label className="text-xs font-bold">Color theme
          <select value={preferences.theme} onChange={(event) => onChange({ theme: event.target.value as UDLPreferences["theme"] })} className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-slate-900">
            <option value="neutral">THEKPER Neutral</option><option value="calm">Warm Blocks</option><option value="light">Soft Grid</option><option value="arcade">Tetris Neon</option>
          </select>
        </label>
      </div>
    </div>
  );
}

function AvatarPicker({ value, onChange }: { value: string; onChange: (avatar: string) => void }) {
  const inputId = useId();
  const [error, setError] = useState("");
  const upload = (file: File | undefined) => {
    if (!file) return;
    setError("");
    if (!file.type.startsWith("image/") || file.size > 4 * 1024 * 1024) {
      setError("Choose an image smaller than 4 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => setError("That image could not be read. Try another one.");
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => setError("That image could not be opened. Try another one.");
      image.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = 192;
        canvas.height = 192;
        const context = canvas.getContext("2d");
        if (!context) return setError("Image upload is unavailable in this browser.");
        const side = Math.min(image.width, image.height);
        context.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, 192, 192);
        onChange(canvas.toDataURL("image/jpeg", 0.82));
      };
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };
  return (
    <div>
      <div className="flex flex-wrap gap-2" aria-label="Choose a preset avatar">
        {AVATAR_PRESETS.map((avatar) => <button key={avatar} type="button" aria-label={`Choose ${avatar} avatar`} aria-pressed={value === avatar} onClick={() => onChange(avatar)} className={`flex h-11 w-11 items-center justify-center rounded-xl border text-2xl ${value === avatar ? "border-emerald-600 bg-emerald-50 ring-2 ring-emerald-600/20" : "border-stone-300 bg-white"}`}>{avatar}</button>)}
      </div>
      <label htmlFor={inputId} className="mt-3 inline-block cursor-pointer rounded-lg border border-stone-400 px-3 py-2 text-xs font-bold hover:bg-stone-100">Upload a profile picture</label>
      <input id={inputId} type="file" accept="image/*" className="sr-only" onChange={(event) => upload(event.target.files?.[0])} />
      {error && <p role="alert" className="mt-2 text-xs font-semibold text-red-700">{error}</p>}
    </div>
  );
}

function ActivityLog({ profile }: { profile: LearnerProfile }) {
  const entries = profile.activity.slice().reverse();
  return (
    <section className="rounded-2xl border border-stone-300 bg-white/85 p-5 text-slate-900">
      <div className="flex items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-stone-500">Your learning record</p><h2 className="mt-1 font-serif text-2xl">Activity Log</h2></div><div className="flex items-center gap-2"><Clock3 className="h-6 w-6 text-stone-500" /><button type="button" disabled={!profile.attempts.length} onClick={() => window.print()} className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-bold text-white disabled:opacity-40 print-hidden"><Printer className="h-4 w-4" />Print / Save PDF Summary</button></div></div>
      <div className="mt-4 grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl bg-stone-100 p-3"><div className="text-xl font-extrabold">{profile.attempts.length}</div><div className="text-[11px] uppercase tracking-wide opacity-70">Attempts</div></div>
        <div className="rounded-xl bg-stone-100 p-3"><div className="text-xl font-extrabold">{profile.attempts.length ? Math.max(...profile.attempts.map((attempt) => attempt.score)) : "—"}</div><div className="text-[11px] uppercase tracking-wide opacity-70">Best match</div></div>
        <div className="rounded-xl bg-stone-100 p-3"><div className="text-xl font-extrabold">{profile.feedback.length}</div><div className="text-[11px] uppercase tracking-wide opacity-70">Feedback</div></div>
      </div>
      {profile.attempts.length > 0 && <p className="mt-3 rounded-xl border border-stone-200 p-3 text-xs">Latest verified score: <strong>{profile.attempts.at(-1)?.score}/10</strong> · Jar tokens earned: <strong>{profile.attempts.at(-1)?.jarTokensEarned ?? profile.attempts.at(-1)?.score}</strong></p>}
      {entries.length ? <ol className="mt-5 space-y-3">{entries.map((entry) => <li key={entry.id} className="border-l-2 border-stone-300 pl-3"><time className="block text-[11px] font-semibold text-stone-500" dateTime={entry.timestamp}>{new Date(entry.timestamp).toLocaleString()}</time><p className="mt-0.5 text-sm">{entry.detail}</p></li>)}</ol> : <p className="mt-4 text-sm opacity-70">Your sign-ins, preferences, attempts, and feedback will appear here.</p>}
    </section>
  );
}

export function ThekperHome(props: HomeProps) {
  const { activeProfile, profiles, isLoaded, storageAvailable } = props;
  const [step, setStep] = useState<"home" | "checkup">("home");
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState(AVATAR_PRESETS[0] ?? "🦉");
  const [error, setError] = useState("");
  const preferences = activeProfile?.preferences ?? DEFAULT_PREFERENCES;

  const create = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return setError("Enter your name to create a Learner Profile.");
    props.onCreateProfile(name, avatar);
    setName("");
    setError("");
  };

  if (!isLoaded) return <div className="mx-auto max-w-3xl rounded-2xl border border-stone-300 bg-white p-8 text-center text-slate-900">Opening your learning space…</div>;

  if (step === "checkup" && activeProfile) return (
    <section className="mx-auto max-w-3xl rounded-2xl border border-stone-300 bg-white p-5 text-slate-900 shadow-sm sm:p-8">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">Pre-Assessment Preference Checkup</p>
      <h2 className="mt-2 font-serif text-3xl">Make this assessment work for you, {activeProfile.name}.</h2>
      <p className="mt-2 text-sm leading-relaxed opacity-75">Confirm your choices below, including Visuals/Photos, Simple & Minimalist Mode, and Background Music. You can still change the font, theme, size, sound, and music from the quiz header.</p>
      <div className="mt-6"><PreferenceControls preferences={preferences} onChange={props.onPreferencesChange} /></div>
      <div className="mt-6 rounded-xl border border-stone-200 bg-stone-50 p-4 text-sm leading-relaxed"><strong>Ready?</strong> You will answer 10 questions in 20 minutes. You can change, clear, or revisit any block until you press Submit Exam. Your progress saves automatically if the page reloads. Switching tabs only adds a gentle note; it never locks you out.</div>
      <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-between"><button type="button" onClick={() => setStep("home")} className="rounded-xl border border-stone-400 px-5 py-3 font-bold">Back</button><button type="button" onClick={props.onStart} className="rounded-xl bg-slate-900 px-5 py-3 font-bold text-white hover:bg-slate-700"><Check className="mr-2 inline h-4 w-4" />Confirm & Start Exam</button></div>
    </section>
  );

  return (
    <>
    <div className="grid gap-5 lg:grid-cols-[1.35fr_1fr] print-hidden">
      <div className="space-y-5">
        <section className="rounded-2xl border border-stone-300 bg-white/90 p-5 text-slate-900 shadow-sm sm:p-7">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-700">CESC Block Blast · Questions 1–10</p>
          <h2 className="mt-2 font-serif text-3xl sm:text-4xl">Show what you know, your way.</h2>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-stone-600">Complete each statement by moving one answer block into its missing space. Your choices, results, explanations, and feedback stay in your Learner Profile on this device.</p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl bg-stone-100 p-4"><MousePointer2 className="h-5 w-5" /><h3 className="mt-2 text-sm font-bold">Complete the block</h3><p className="mt-1 text-xs leading-relaxed opacity-75">Drag an answer into [MISSING BLOCK], use Speak Answer and confirm the spoken draft, or focus a block and press Enter. Nothing is placed or changed unless you choose it.</p></div>
            <div className="rounded-xl bg-stone-100 p-4"><Clock3 className="h-5 w-5" /><h3 className="mt-2 text-sm font-bold">20-minute assessment</h3><p className="mt-1 text-xs leading-relaxed opacity-75">Try to finish in 20 minutes; you decide when to submit. At the end, review matched and unmatched answers with an explanation for every question.</p></div>
            <div className="rounded-xl bg-stone-100 p-4"><Volume2 className="h-5 w-5" /><h3 className="mt-2 text-sm font-bold">Listen or speak</h3><p className="mt-1 text-xs leading-relaxed opacity-75">Read Aloud uses your device voice. Speech-to-Text needs a supported browser such as Chrome and may ask for microphone permission.</p></div>
            <div className="rounded-xl bg-stone-100 p-4"><Eye className="h-5 w-5" /><h3 className="mt-2 text-sm font-bold">A gentle focus note</h3><p className="mt-1 text-xs leading-relaxed opacity-75">Tab or window changes are only noted in your activity. Your answers and timer state remain available and you are never locked out.</p></div>
          </div>
        </section>

        <section className="rounded-2xl border border-stone-300 bg-white/90 p-5 text-slate-900 sm:p-7">
          <div className="flex items-center gap-2"><BookOpen className="h-5 w-5" /><h2 className="font-serif text-2xl">Learner Profile</h2></div>
          {activeProfile ? (
            <div className="mt-4">
              <div className="flex flex-wrap items-center gap-4 rounded-xl bg-stone-100 p-4"><LearnerAvatar avatar={activeProfile.avatar} name={activeProfile.name} /><div className="min-w-0 flex-1"><p className="text-xs uppercase tracking-wide opacity-60">Signed in on this device</p><h3 className="truncate text-xl font-bold">{activeProfile.name}</h3><button type="button" onClick={props.onSignOut} className="mt-1 text-xs font-bold underline underline-offset-4">Switch learner</button></div></div>
              <details className="mt-3 rounded-xl border border-stone-200 p-3"><summary className="cursor-pointer text-sm font-bold">Change avatar or profile picture</summary><div className="mt-3"><AvatarPicker value={activeProfile.avatar} onChange={props.onAvatarChange} /></div></details>
              <h3 className="mb-3 mt-6 text-sm font-bold">Accessibility & display choices</h3>
              <PreferenceControls preferences={preferences} onChange={props.onPreferencesChange} />
              <button type="button" onClick={() => setStep("checkup")} className="mt-5 w-full rounded-xl bg-slate-900 px-5 py-3.5 font-bold text-white shadow-sm hover:bg-slate-700">Review Preferences & Start</button>
              <p className={`mt-2 text-center text-xs ${storageAvailable ? "text-stone-500" : "font-bold text-red-700"}`}>{storageAvailable ? "Saved automatically on this device." : "This browser is blocking local saving. Keep this tab open to retain this session."}</p>
            </div>
          ) : (
            <div className="mt-4 grid gap-5 md:grid-cols-2">
              <form onSubmit={create} className="rounded-xl bg-stone-100 p-4"><h3 className="font-bold">Create your profile</h3><p className="mt-1 text-xs opacity-70">No email or password needed. This browser remembers you.</p><label htmlFor="learner-name" className="mt-4 block text-xs font-bold">Your name</label><input id="learner-name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Enter your full name" className="mt-1 w-full select-text rounded-lg border border-stone-400 bg-white px-3 py-2.5 text-slate-900" /><div className="mt-4"><AvatarPicker value={avatar} onChange={setAvatar} /></div>{error && <p role="alert" className="mt-2 text-xs font-bold text-red-700">{error}</p>}<button type="submit" className="mt-4 w-full rounded-xl bg-slate-900 px-4 py-3 font-bold text-white">Create & Sign In</button></form>
              <div className="rounded-xl border border-stone-200 p-4"><h3 className="font-bold">Returning learner</h3><p className="mt-1 text-xs opacity-70">Choose your saved profile to sign in.</p>{profiles.length ? <div className="mt-3 space-y-2">{profiles.map((profile) => <button key={profile.id} type="button" onClick={() => props.onSignIn(profile.id)} className="flex w-full items-center gap-3 rounded-xl border border-stone-300 bg-white p-3 text-left hover:border-emerald-600"><LearnerAvatar avatar={profile.avatar} name={profile.name} size="small" /><span className="min-w-0 flex-1"><span className="block truncate text-sm font-bold">{profile.name}</span><span className="text-xs opacity-65">{profile.attempts.length} saved attempt{profile.attempts.length === 1 ? "" : "s"}</span></span></button>)}</div> : <p className="mt-4 rounded-lg bg-stone-100 p-3 text-sm opacity-70">No saved profiles yet. Create your first one to begin.</p>}</div>
            </div>
          )}
        </section>
      </div>
      <div className="space-y-5">
        {activeProfile ? <ActivityLog profile={activeProfile} /> : <section className="rounded-2xl border border-stone-300 bg-white/85 p-5 text-slate-900"><MessageSquareText className="h-6 w-6" /><h2 className="mt-2 font-serif text-2xl">Your work stays yours</h2><p className="mt-2 text-sm leading-relaxed opacity-75">THEKPER records sign-ins, picture and preference changes, exam starts, gentle focus notes, completions, scores, and feedback in a chronological Activity Log.</p></section>}
        <section className="rounded-2xl border border-stone-300 bg-stone-100/90 p-5 text-slate-900"><Mic2 className="h-5 w-5" /><h2 className="mt-2 font-serif text-xl">A note on voice access</h2><p className="mt-1 text-xs leading-relaxed opacity-75">Voice availability depends on your browser and device. Every voice action has a drag and keyboard alternative.</p></section>
      </div>
    </div>
    {activeProfile && <ProfilePrintSummary profile={activeProfile} />}
    </>
  );
}

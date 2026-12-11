import { Music2 } from "lucide-react";
import { MUSIC_TRACK_LABELS, type MusicTrack, type UDLPreferences } from "@/lib/learner-profiles";

interface MusicControlsProps {
  enabled: boolean;
  track: MusicTrack;
  onChange: (patch: Partial<UDLPreferences>) => void;
  compact?: boolean;
}

export function MusicControls({ enabled, track, onChange, compact = false }: MusicControlsProps) {
  if (compact) return (
    <div className="flex items-center gap-1.5 print-hidden">
      <button type="button" role="switch" aria-checked={enabled} aria-label="Background music" onClick={() => onChange({ musicEnabled: !enabled })} className="rounded-lg border border-current/30 px-2.5 py-1 text-xs font-semibold">
        Music: {enabled ? "On" : "Off"}
      </button>
      <select aria-label="Background music track" value={track} onChange={(event) => onChange({ musicTrack: event.target.value as MusicTrack })} className="max-w-32 rounded-lg border border-current/30 bg-transparent px-2 py-1 text-xs font-semibold text-inherit">
        {Object.entries(MUSIC_TRACK_LABELS).map(([value, label]) => <option key={value} value={value} className="text-slate-900">{label}</option>)}
      </select>
    </div>
  );

  return (
    <div className="rounded-xl border border-stone-300 bg-white p-3 sm:col-span-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-2"><Music2 className="mt-0.5 h-5 w-5 shrink-0" /><div><div className="text-sm font-bold">Background Music</div><div className="mt-0.5 text-xs opacity-70">Off by default. Gentle synthesized tracks work offline.</div></div></div>
        <button type="button" role="switch" aria-checked={enabled} onClick={() => onChange({ musicEnabled: !enabled })} className={`relative h-6 w-11 shrink-0 rounded-full transition ${enabled ? "bg-emerald-600" : "bg-stone-300"}`} aria-label="Background music"><span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${enabled ? "left-[22px]" : "left-0.5"}`} aria-hidden="true" /></button>
      </div>
      <label className="mt-3 block text-xs font-bold">Music track
        <select value={track} onChange={(event) => onChange({ musicTrack: event.target.value as MusicTrack })} className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-slate-900">
          {Object.entries(MUSIC_TRACK_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select>
      </label>
    </div>
  );
}

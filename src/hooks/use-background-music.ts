import { useEffect, useState } from "react";
import type { MusicTrack } from "@/lib/learner-profiles";

const TRACKS: Record<MusicTrack, { notes: number[]; interval: number; wave: OscillatorType; duration: number }> = {
  "soft-ambient": { notes: [174.61, 220, 261.63, 220], interval: 3200, wave: "sine", duration: 3.6 },
  "calm-piano": { notes: [261.63, 329.63, 392, 329.63, 293.66, 349.23], interval: 1500, wave: "triangle", duration: 1.8 },
  "gentle-focus": { notes: [196, 246.94, 293.66, 246.94], interval: 2400, wave: "sine", duration: 2.8 },
};

/** Gentle, fully local Web Audio loops. No media files or network requests are needed. */
export function useBackgroundMusic(enabled: boolean, track: MusicTrack): string {
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!enabled) {
      setMessage("");
      return;
    }
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) {
      setMessage("Background music is not supported in this browser. The assessment still works without it.");
      return;
    }

    const context = new AudioContextClass();
    const master = context.createGain();
    master.gain.value = 0.12;
    master.connect(context.destination);
    const settings = TRACKS[track];
    let noteIndex = 0;

    const playNote = () => {
      if (context.state === "closed") return;
      const now = context.currentTime;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = settings.wave;
      oscillator.frequency.value = settings.notes[noteIndex % settings.notes.length] ?? 220;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.055, now + 0.18);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + settings.duration);
      oscillator.connect(gain);
      gain.connect(master);
      oscillator.start(now);
      oscillator.stop(now + settings.duration + 0.05);
      noteIndex += 1;
    };

    void context.resume().then(() => {
      setMessage("");
      playNote();
    }).catch(() => setMessage("Your browser paused music. Toggle Music Off and On to try again."));
    const interval = window.setInterval(playNote, settings.interval);

    return () => {
      window.clearInterval(interval);
      void context.close().catch(() => undefined);
    };
  }, [enabled, track]);

  return message;
}

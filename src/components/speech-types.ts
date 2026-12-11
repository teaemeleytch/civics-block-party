// Minimal Web Speech API types (not in the default TS DOM lib).
export interface SpeechRecognitionResultLike {
  readonly [index: number]: { transcript: string } | undefined;
}
export interface SpeechRecognitionEvent {
  readonly results: { readonly [index: number]: SpeechRecognitionResultLike | undefined };
}
export interface SpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
}

export const ROUND_MS = 90_000;
export const MAX_TURNS = 5;
export const MAX_RECORDING_MS = 25_000;
export const MAX_AUDIO_BYTES = 3_000_000;

export const LANGUAGES = [
  { code: "en-IN", name: "English" },
  { code: "hi-IN", name: "Hindi · हिन्दी" },
] as const;

export type Language = (typeof LANGUAGES)[number]["code"];
export type ModelChoice = { id: string; name: string };
export type Exchange = { transcript: string; reply: string };
export type Result = { actual: ModelChoice; guessed: ModelChoice; score: number; correct: boolean };
export type RoundView = {
  id: string;
  language: Language;
  options: ModelChoice[];
  phase: "ready" | "thinking" | "speaking" | "guess" | "revealed" | "void";
  remainingMs: number;
  resumesInMs: number;
  questionsLeft: number;
  history: Exchange[];
  result?: Result;
};
export type TurnResponse = { round: RoundView; audio?: { base64: string; mime: "audio/wav" } };

import "server-only";
import { GameError } from "@/lib/game/rounds";
import { sarvam } from "./client";

export async function transcribe(file: File, abortSignal: AbortSignal) {
  const result = await sarvam().speechToText.transcribe({
    file,
    model: "saaras:v4",
    mode: "transcribe",
  }, { abortSignal, maxRetries: 0 });
  const transcript = result.transcript?.trim();
  if (!transcript || !/[\p{L}\p{N}]/u.test(transcript)) {
    throw new GameError(422, "No speech came through. Hold the mic and try again.");
  }
  return transcript;
}

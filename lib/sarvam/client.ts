import "server-only";
import { SarvamAIClient } from "sarvamai";
import { GameError } from "@/lib/game/rounds";

let client: SarvamAIClient | undefined;

export function sarvam() {
  const key = process.env.SARVAM_API_KEY;
  if (!key) throw new GameError(503, "Live voice isn't configured. Set SARVAM_API_KEY on the server.");
  return client ??= new SarvamAIClient({ apiSubscriptionKey: key, timeoutInSeconds: 90 });
}

export function voiceError(error: unknown): GameError {
  if (error instanceof GameError) return error;
  const status = error && typeof error === "object" && "statusCode" in error ? error.statusCode : undefined;
  console.error("Sarvam turn failed:", status ?? (error instanceof Error ? error.name : "unknown error"));
  if (status === 402) return new GameError(503, "The live voice service is out of credits.");
  if (status === 403 || status === 404 || status === 422) {
    return new GameError(503, "A live voice model is unavailable on this account.");
  }
  if (status === 429) return new GameError(503, "The live voice service is busy. Please try again shortly.");
  return new GameError(502, "The voice turn didn't complete. You can retry without using a question.");
}

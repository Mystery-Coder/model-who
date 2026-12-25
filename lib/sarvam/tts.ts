import "server-only";
import { GameError } from "@/lib/game/rounds";
import type { Language } from "@/lib/game/types";
import { sarvam } from "./client";

export function spokenText(reply: string) {
  const plain = reply
    .replace(/<[^>]*>|\[[A-Z_]+\]/g, "")
    .replace(/[`*_#]/g, "")
    .replace(/[<>\[\]]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (plain.length <= 480) return plain;
  const prefix = plain.slice(0, 477);
  const sentenceEnd = Math.max(prefix.lastIndexOf("।"), prefix.lastIndexOf("."), prefix.lastIndexOf("?"), prefix.lastIndexOf("!"));
  if (sentenceEnd >= 180) return prefix.slice(0, sentenceEnd + 1);
  const space = prefix.lastIndexOf(" ");
  return `${prefix.slice(0, space > 0 ? space : 475).replace(/[\uD800-\uDBFF]$/, "")}…`;
}

function wavDuration(audio: Buffer) {
  if (audio.toString("ascii", 0, 4) !== "RIFF" || audio.toString("ascii", 8, 12) !== "WAVE") return 0;
  let byteRate = 0;
  let dataSize = 0;
  for (let offset = 12; offset + 8 <= audio.length;) {
    const chunk = audio.toString("ascii", offset, offset + 4);
    const size = audio.readUInt32LE(offset + 4);
    const start = offset + 8;
    if (start + size > audio.length) return 0;
    if (chunk === "fmt " && size >= 16) byteRate = audio.readUInt32LE(start + 8);
    if (chunk === "data") dataSize = size;
    offset = start + size + (size % 2);
  }
  return byteRate ? Math.ceil((dataSize / byteRate) * 1000) : 0;
}

export async function speak(text: string, language: Language, abortSignal: AbortSignal) {
  if (!text) throw new GameError(502, "The contestant didn't return a spoken reply. Please try again.");
  const response = await sarvam().textToSpeech.convert({
    text,
    model: "bulbul:v4-pro",
    language_code: language,
    speaker: "shubh_enhi_companion",
    output_audio_codec: "wav",
    speech_sample_rate: 16000,
    pace: 1,
  }, { abortSignal, maxRetries: 0 });
  const base64 = response.audios?.[0];
  const duration = base64 ? wavDuration(Buffer.from(base64, "base64")) : 0;
  if (!base64 || !duration || duration > 90_000) {
    throw new GameError(502, "The voice service didn't return a playable reply. Please try again.");
  }
  return { audio: { base64, mime: "audio/wav" as const }, duration };
}

import { handle, isId, readJson, reply } from "@/lib/game/http";
import { disclosesIdentity } from "@/lib/game/models";
import { finishPlayback, finishTurn, GameError, publicRound, releaseTurn, reserveTurn } from "@/lib/game/rounds";
import { changeRound } from "@/lib/game/store";
import { MAX_AUDIO_BYTES } from "@/lib/game/types";
import { voiceError } from "@/lib/sarvam/client";
import { answer } from "@/lib/sarvam/llm";
import { transcribe } from "@/lib/sarvam/stt";
import { speak, spokenText } from "@/lib/sarvam/tts";

export const runtime = "nodejs";
export const maxDuration = 120;
const AUDIO_TYPES = new Set(["audio/webm", "audio/mp4", "audio/ogg", "audio/wav", "audio/x-wav", "audio/mpeg"]);

async function upload(request: Request) {
  const limit = MAX_AUDIO_BYTES + 8_192;
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > limit) throw new GameError(413, "That recording is too large.");
  if (!request.body) throw new GameError(400, "Upload a voice recording.");

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.length;
      if (bytes > limit) {
        await reader.cancel();
        throw new GameError(413, "That recording is too large.");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }

  const form = await new Response(Buffer.concat(chunks), {
    headers: { "Content-Type": request.headers.get("content-type") ?? "" },
  }).formData().catch(() => null);
  const turnId = form?.get("turnId");
  const file = form?.get("audio");
  if (!isId(turnId) || !(file instanceof File) || !file.size) throw new GameError(400, "Upload a voice recording.");
  if (file.size > MAX_AUDIO_BYTES) throw new GameError(413, "That recording is too large.");
  const mime = file.type.split(";")[0].trim();
  if (!AUDIO_TYPES.has(mime)) throw new GameError(415, "This audio format isn't supported.");
  // Saaras accepts the base MIME type, but rejects codec parameters added by MediaRecorder.
  return { turnId, file: file.type === mime ? file : new File([file], file.name, { type: mime }) };
}

export function POST(request: Request, { params }: RouteContext<"/api/rounds/[id]/turns">) {
  return handle(async () => {
    const { id } = await params;
    if (request.headers.get("content-type")?.startsWith("application/json")) {
      const { turnId, action } = await readJson(request);
      if (!isId(turnId) || action !== "playback-ended") throw new GameError(400, "Invalid playback update.");
      return reply(publicRound(await changeRound(id, (round) => finishPlayback(round, turnId))));
    }

    const { turnId, file } = await upload(request);
    const reserved = await changeRound(id, (round) => round.lastTurn?.id === turnId ? round : reserveTurn(round, turnId));
    if (reserved.lastTurn?.id === turnId) {
      return reply({ round: publicRound(reserved), audio: reserved.lastTurn.audio });
    }

    try {
      const signal = AbortSignal.timeout(100_000);
      const transcript = await transcribe(file, signal);
      const rawReply = await answer(reserved, transcript, signal);
      const text = spokenText(rawReply);
      if (disclosesIdentity(rawReply) || disclosesIdentity(text)) {
        const flagged = await changeRound(id, (round) => {
          if (round.pending?.id !== turnId || round.pending.until <= Date.now()) {
            throw new GameError(409, "That turn expired. Please try again.");
          }
          return { ...releaseTurn(round, turnId), void: true, lastTurn: undefined };
        });
        return reply({ round: publicRound(flagged) });
      }

      const { audio, duration } = await speak(text, reserved.language, signal);
      const completed = await changeRound(id, (round) =>
        finishTurn(round, turnId, { transcript, reply: text }, audio, duration));
      return reply({ round: publicRound(completed), audio });
    } catch (error) {
      await changeRound(id, (round) => releaseTurn(round, turnId));
      throw voiceError(error);
    }
  });
}

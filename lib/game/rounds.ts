import { randomInt, randomUUID } from "node:crypto";
import { MODELS, publicChoice } from "./models";
import { scoreGuess } from "./scoring";
import { MAX_TURNS, ROUND_MS, type Exchange, type Language, type Result, type RoundView, type TurnResponse } from "./types";

export type Round = {
  id: string;
  language: Language;
  model: string;
  options: string[];
  remainingMs: number;
  runningSince: number;
  pending?: { id: string; until: number };
  playback?: { until: number };
  lastTurn?: { id: string; audio: NonNullable<TurnResponse["audio"]> };
  history: Exchange[];
  result?: Result;
  void?: true;
};

export class GameError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

function choice(id: string) {
  return publicChoice(MODELS.find((model) => model.id === id)!);
}

export function createRound(language: Language, now = Date.now()): Round {
  const options = MODELS.map(({ id }) => id);
  const model = options[randomInt(options.length)];
  for (let index = options.length - 1; index > 0; index--) {
    const swap = randomInt(index + 1);
    [options[index], options[swap]] = [options[swap], options[index]];
  }

  return { id: randomUUID(), language, model, options, remainingMs: ROUND_MS, runningSince: now, history: [] };
}

export function publicRound(round: Round, now = Date.now()): RoundView {
  const questionsLeft = MAX_TURNS - round.history.length;
  const pauseUntil = round.pending?.until ?? round.playback?.until ?? 0;
  const resumesInMs = Math.max(0, pauseUntil - now);
  const timeElapsed = Math.max(0, now - Math.max(round.runningSince, pauseUntil));
  const remainingMs = round.result || round.void || questionsLeft === 0
    ? round.remainingMs
    : Math.max(0, round.remainingMs - timeElapsed);

  let phase: RoundView["phase"] = "ready";
  if (round.result) phase = "revealed";
  else if (round.void) phase = "void";
  else if (round.pending && resumesInMs) phase = "thinking";
  else if (round.playback && resumesInMs) phase = "speaking";
  else if (!remainingMs || !questionsLeft) phase = "guess";

  return {
    id: round.id,
    language: round.language,
    options: round.options.map(choice),
    phase,
    remainingMs,
    resumesInMs,
    questionsLeft,
    history: round.history,
    ...(round.result && { result: round.result }),
  };
}

export function reserveTurn(round: Round, id: string, now = Date.now()): Round {
  const state = publicRound(round, now);
  if (state.phase !== "ready") throw new GameError(409, "This round isn't accepting questions right now.");
  return {
    ...round,
    remainingMs: state.remainingMs,
    pending: { id, until: now + 110_000 },
    playback: undefined,
  };
}

export function finishTurn(
  round: Round,
  id: string,
  exchange: Exchange,
  audio: NonNullable<TurnResponse["audio"]>,
  playbackMs: number,
  now = Date.now(),
): Round {
  if (round.pending?.id !== id || round.pending.until <= now) {
    throw new GameError(409, "That turn expired. Please try again.");
  }
  return {
    ...round,
    pending: undefined,
    playback: { until: now + playbackMs + 2_000 },
    history: [...round.history, exchange],
    lastTurn: { id, audio },
  };
}

export function releaseTurn(round: Round, id: string, now = Date.now()): Round {
  if (round.pending?.id !== id) return round;
  return { ...round, pending: undefined, runningSince: Math.min(now, round.pending.until) };
}

export function finishPlayback(round: Round, id: string, now = Date.now()): Round {
  if (round.lastTurn?.id !== id || !round.playback) return round;
  return { ...round, playback: undefined, runningSince: Math.min(now, round.playback.until) };
}

export function submitGuess(round: Round, guess: string, now = Date.now()): Round {
  const state = publicRound(round, now);
  if (state.phase !== "ready" && state.phase !== "guess") {
    throw new GameError(409, "This round isn't accepting guesses right now.");
  }
  if (!round.options.includes(guess)) throw new GameError(400, "Choose a model from this round.");
  const correct = guess === round.model;
  return {
    ...round,
    remainingMs: state.remainingMs,
    pending: undefined,
    playback: undefined,
    lastTurn: undefined,
    result: {
      correct,
      guessed: choice(guess),
      actual: choice(round.model),
      score: scoreGuess(correct, state.questionsLeft),
    },
  };
}

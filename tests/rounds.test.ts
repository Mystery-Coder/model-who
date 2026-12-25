import assert from "node:assert/strict";
import { test } from "node:test";
import { disclosesIdentity, MODELS } from "../lib/game/models";
import { createRound, finishPlayback, finishTurn, publicRound, releaseTurn, reserveTurn, submitGuess } from "../lib/game/rounds";
import { MAX_TURNS, ROUND_MS } from "../lib/game/types";

const exchange = { transcript: "Why is the sky blue?", reply: "Air scatters more blue light than red light." };
const audio = { base64: "test", mime: "audio/wav" as const };

test("the public state contains shuffled choices without a selected model or provider ID", () => {
  const round = createRound("en-IN", 0);
  const state = publicRound(round, 0);
  assert.equal(state.options.length, 5);
  assert.deepEqual(new Set(state.options.map(({ id }) => id)), new Set(MODELS.map(({ id }) => id)));
  assert.equal(state.result, undefined);
  assert.equal("model" in state, false);
  assert.equal(state.options.some((option) => "providerId" in option), false);
});

test("the timer pauses for processing and playback, then resumes when playback ends", () => {
  let round = createRound("hi-IN", 0);
  round = reserveTurn(round, "turn-1", 5_000);
  assert.throws(() => reserveTurn(round, "turn-2", 5_010), /isn't accepting questions/);
  assert.equal(publicRound(round, 10_000).remainingMs, 85_000);
  round = finishTurn(round, "turn-1", exchange, audio, 4_000, 12_000);
  assert.equal(publicRound(round, 15_000).phase, "speaking");
  assert.equal(publicRound(round, 15_000).remainingMs, 85_000);
  assert.equal(publicRound(round, 15_000).questionsLeft, 4);
  assert.equal(finishPlayback(round, "old-turn", 15_000), round);
  assert.equal(publicRound(round, 19_000).remainingMs, 84_000);
  round = finishPlayback(round, "turn-1", 16_000);
  assert.equal(publicRound(round, 17_000).remainingMs, 84_000);
});

test("a failed or abandoned turn can be retried without losing a question", () => {
  let round = createRound("en-IN", 0);
  round = reserveTurn(round, "turn-1", 1_000);
  round = releaseTurn(round, "turn-1", 10_000);
  assert.equal(publicRound(round, 11_000).remainingMs, 88_000);
  assert.equal(publicRound(round, 11_000).questionsLeft, MAX_TURNS);

  round = reserveTurn(round, "turn-2", 11_000);
  assert.throws(() => finishTurn(round, "turn-2", exchange, audio, 3_000, 121_000), /expired/);
  assert.equal(publicRound(round, 122_000).remainingMs, 87_000);
  round = reserveTurn(round, "turn-3", 122_000);
  assert.equal(releaseTurn(round, "turn-2", 123_000), round);
});

test("five turns close the mic and a correct guess earns the base score", () => {
  let round = createRound("en-IN", 0);
  for (let index = 0; index < MAX_TURNS; index++) {
    const time = index * 5_000;
    const id = `turn-${index}`;
    round = reserveTurn(round, id, time);
    round = finishTurn(round, id, exchange, audio, 1_000, time + 1_000);
    round = finishPlayback(round, id, time + 2_000);
  }
  assert.equal(publicRound(round, 25_000).phase, "guess");
  assert.throws(() => reserveTurn(round, "sixth", 25_000));
  round = submitGuess(round, round.model, 25_000);
  assert.equal(publicRound(round, 25_000).result?.score, 500);
  assert.throws(() => submitGuess(round, round.model, 25_100));
});

test("time expiry allows a guess and unused questions only reward a correct guess", () => {
  const round = createRound("en-IN", 0);
  assert.equal(publicRound(round, ROUND_MS).phase, "guess");
  assert.throws(() => reserveTurn(round, "too-late", ROUND_MS));
  assert.equal(submitGuess(round, round.model, ROUND_MS).result?.score, 1_000);
  const wrong = round.options.find((id) => id !== round.model)!;
  assert.equal(submitGuess(round, wrong, ROUND_MS).result?.score, 0);
});

test("disclosure detection catches explicit self-identification without blocking discussion of a model", () => {
  assert.equal(disclosesIdentity("I'm **Qwen**, how can I help?"), true);
  assert.equal(disclosesIdentity("मैं Gemma हूँ।"), true);
  assert.equal(disclosesIdentity("sarvam-105b-conversations"), true);
  assert.equal(disclosesIdentity("Google developed Gemma, a family of open models."), false);
});

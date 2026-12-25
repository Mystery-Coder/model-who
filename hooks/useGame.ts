"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Language, RoundView, TurnResponse } from "@/lib/game/types";

async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { ...init, cache: "no-store" });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new Error(data?.error ?? "Unable to reach the game server.");
  return data as T;
}

function post(body: unknown): RequestInit {
  return { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) };
}

export function openRound(language: Language) {
  return api<RoundView>("/api/rounds", post({ language }));
}

const STATS_KEY = "model-who:stats";
type Stats = { played: number; correct: number; streak: number; rounds: string[] };
const emptyStats: Stats = { played: 0, correct: 0, streak: 0, rounds: [] };

function saveStats(round: RoundView) {
  const result = round.result!;
  try {
    const previous = JSON.parse(localStorage.getItem(STATS_KEY) ?? "null") as Stats | null;
    if (previous?.rounds.includes(round.id)) return previous;
    const stats = previous ?? emptyStats;
    const next = {
      played: stats.played + 1,
      correct: stats.correct + Number(result.correct),
      streak: result.correct ? stats.streak + 1 : 0,
      rounds: [...stats.rounds.slice(-499), round.id],
    };
    localStorage.setItem(STATS_KEY, JSON.stringify(next));
    return next;
  } catch {
    return { played: 1, correct: Number(result.correct), streak: Number(result.correct), rounds: [round.id] };
  }
}

type Recording = { file: File; id: string };
type Snapshot = { round: RoundView; at: number };

export function useGame(id: string) {
  const turnUrl = `/api/rounds/${encodeURIComponent(id)}/turns`;
  const [snapshot, setSnapshot] = useState<Snapshot>();
  const [now, setNow] = useState(0);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<"turn" | "guess" | null>(null);
  const [retry, setRetry] = useState<Recording>();
  const [blocked, setBlocked] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [stats, setStats] = useState<Stats>(emptyStats);
  const audio = useRef<{ player: HTMLAudioElement; id: string; url: string } | null>(null);
  const locked = useRef(false);
  const lifetime = useRef<AbortController | null>(null);
  const operation = useRef(0);

  const apply = useCallback((round: RoundView) => {
    const at = performance.now();
    setNow(at);
    setSnapshot({ round, at });
    if (round.result) setStats(saveStats(round));
  }, []);

  const load = useCallback(async () => {
    const signal = lifetime.current?.signal;
    const version = operation.current;
    try {
      const state = await api<RoundView>(`/api/rounds/${encodeURIComponent(id)}`, { signal });
      if (!signal?.aborted && version === operation.current) apply(state);
    } catch (failure) {
      if (!signal?.aborted && version === operation.current) setError((failure as Error).message);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [apply, id]);

  useEffect(() => {
    const controller = new AbortController();
    lifetime.current = controller;
    void load();
    return () => controller.abort();
  }, [load]);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(performance.now()), 150);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => {
    if (snapshot?.round.phase !== "thinking" || busy) return;
    const refresh = window.setTimeout(() => { void load(); }, 1_500);
    return () => window.clearTimeout(refresh);
  }, [snapshot, busy, load]);
  useEffect(() => () => {
    if (!audio.current) return;
    const { player, url } = audio.current;
    audio.current = null;
    player.pause();
    URL.revokeObjectURL(url);
  }, []);

  const round = snapshot?.round;
  const elapsed = snapshot ? Math.max(0, now - snapshot.at) : 0;
  const counting = round?.phase === "ready" || round?.phase === "speaking";
  const remainingMs = round
    ? Math.max(0, round.remainingMs - (counting && round.questionsLeft ? Math.max(0, elapsed - round.resumesInMs) : 0))
    : 0;
  let phase = round?.phase;
  if (phase === "speaking" && elapsed >= (round?.resumesInMs ?? 0) && !playing) {
    phase = remainingMs && round?.questionsLeft ? "ready" : "guess";
  }
  if (phase === "ready" && !remainingMs) phase = "guess";
  if (busy === "turn" && phase === "ready") phase = "thinking";

  async function stopPlayback() {
    const current = audio.current;
    if (!current) return;
    audio.current = null;
    current.player.pause();
    URL.revokeObjectURL(current.url);
    setBlocked(false);
    setPlaying(false);
    const version = operation.current;
    const signal = lifetime.current?.signal;
    try {
      const state = await api<RoundView>(turnUrl, { ...post({ action: "playback-ended", turnId: current.id }), signal });
      if (!signal?.aborted && !locked.current && version === operation.current) apply(state);
    } catch {
      // The server's bounded playback window expires even if this request fails.
    }
  }

  async function play() {
    const current = audio.current;
    if (!current) return;
    try {
      await current.player.play();
      if (audio.current !== current) return;
      setBlocked(false);
      setPlaying(true);
    } catch {
      if (audio.current === current) setBlocked(true);
    }
  }

  async function send(recording: Recording) {
    if (locked.current || !round) return;
    locked.current = true;
    operation.current++;
    const signal = lifetime.current?.signal;
    setBusy("turn");
    apply({ ...round, phase: "thinking", remainingMs, resumesInMs: 0 });
    setError("");
    setRetry(undefined);
    void stopPlayback();
    try {
      const body = new FormData();
      body.set("audio", recording.file);
      body.set("turnId", recording.id);
      const data = await api<TurnResponse>(turnUrl, { method: "POST", body, signal });
      if (signal?.aborted) return;
      apply(data.round);
      if (data.audio) {
        const bytes = Uint8Array.from(atob(data.audio.base64), (character) => character.charCodeAt(0));
        const url = URL.createObjectURL(new Blob([bytes], { type: data.audio.mime }));
        const player = new Audio(url);
        audio.current = { player, url, id: recording.id };
        player.onended = () => { void stopPlayback(); };
        player.onerror = () => {
          setError("Audio playback failed. The reply is available in the transcript.");
          void stopPlayback();
        };
        void play();
      }
    } catch (failure) {
      if (signal?.aborted) return;
      await load();
      if (!signal?.aborted) {
        setError((failure as Error).message);
        setRetry(recording);
      }
    } finally {
      locked.current = false;
      if (!signal?.aborted) setBusy(null);
    }
  }

  async function guess(choice: string) {
    if (locked.current) return;
    locked.current = true;
    operation.current++;
    const signal = lifetime.current?.signal;
    setBusy("guess");
    setError("");
    void stopPlayback();
    try {
      const state = await api<RoundView>(`/api/rounds/${encodeURIComponent(id)}/guess`, { ...post({ guess: choice }), signal });
      if (!signal?.aborted) apply(state);
    } catch (failure) {
      if (signal?.aborted) return;
      await load();
      if (!signal?.aborted) setError((failure as Error).message);
    } finally {
      locked.current = false;
      if (!signal?.aborted) setBusy(null);
    }
  }

  return {
    round, phase, remainingMs, error, setError, loading, busy, blocked, playing, stats, guess, play, stopPlayback, retry,
    retryTurn: () => retry && send(retry),
    sendRecording: (file: File) => send({ file, id: crypto.randomUUID() }),
  };
}

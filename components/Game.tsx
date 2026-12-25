"use client";

import { ArrowLeft, Play, RotateCcw, Square } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { openRound, useGame } from "@/hooks/useGame";
import { useRecorder } from "@/hooks/useRecorder";
import { GameTimer } from "./GameTimer";
import { ModelChoices } from "./ModelChoices";
import { PushToTalk } from "./PushToTalk";
import { RevealScreen, Transcript } from "./RevealScreen";
import { VoiceVisualizer } from "./VoiceVisualizer";

export function Game({ id }: { id: string }) {
  const router = useRouter();
  const game = useGame(id);
  const [selected, setSelected] = useState("");
  const [starting, setStarting] = useState(false);
  const recorder = useRecorder(game.sendRecording, game.setError);
  const cancelRecording = useRef(recorder.stop);
  cancelRecording.current = recorder.stop;

  useEffect(() => {
    if (game.phase !== "ready") cancelRecording.current(true);
  }, [game.phase]);

  async function replay() {
    if (!game.round) return;
    setStarting(true);
    game.setError("");
    try {
      const round = await openRound(game.round.language);
      router.replace(`/game?round=${round.id}`);
    } catch (failure) {
      game.setError((failure as Error).message);
      setStarting(false);
    }
  }

  if (!game.round || game.phase === "void") {
    const flagged = game.phase === "void";
    return (
      <section className="empty-state">
        <p className="eyebrow">{game.loading ? "ACQUIRING SIGNAL" : "CHANNEL OFFLINE"}</p>
        <h1>{game.loading ? "Connecting…" : flagged ? "Cover blown." : "Round unavailable."}</h1>
        {flagged && <p>The contestant disclosed an identity. Start a fresh round to keep the game fair.</p>}
        {game.error && <p className="notice" role="alert">{game.error}</p>}
        {flagged && <button className="primary" onClick={() => void replay()} disabled={starting}>
          {starting ? "Connecting…" : "Start fresh"} <RotateCcw size={17} />
        </button>}
        <Link className="text-link" href="/"><ArrowLeft size={17} /> Back to the lineup</Link>
      </section>
    );
  }

  const round = game.round;
  if (round.result) {
    return <RevealScreen result={round.result} history={round.history} stats={game.stats} replay={() => void replay()} starting={starting} error={game.error} />;
  }

  const status = recorder.recording ? "listening" : game.phase ?? "ready";
  const micDisabled = game.phase !== "ready" || Boolean(game.busy);
  const guessDisabled = Boolean(game.busy) || recorder.recording || recorder.requesting
    || (game.phase !== "ready" && game.phase !== "guess");

  return (
    <section className="game">
      <div className="game-head">
        <div><p className="eyebrow"><span>01</span> THE INTERROGATION</p><h1>Blind call<span className="accent">.</span></h1></div>
        <GameTimer remainingMs={game.remainingMs} questionsLeft={round.questionsLeft} paused={status === "thinking" || status === "speaking"} />
      </div>
      <div className="game-grid">
        <div className="call">
          <VoiceVisualizer status={status === "guess" ? "call ended" : status} />
          <div className="call-controls">
            <div className="call-input">
              <PushToTalk active={recorder.recording} requesting={recorder.requesting} disabled={micDisabled}
                start={() => { game.setError(""); void recorder.start(); }} stop={recorder.stop} />
              <span className="micro" id="mic-instructions">HOLD SPACE OR PRESS AND HOLD</span>
            </div>
            <div className="call-status" aria-live="polite">
              {status === "guess" ? "Time to lock a guess." : status === "thinking" ? "Awaiting the contestant…" : status === "listening" ? "Mic is live." : status === "speaking" ? "Contestant reply" : "Mic is ready."}
              {game.blocked && <button className="text-link" onClick={() => void game.play()}><Play size={15} /> Play reply</button>}
              {(game.playing || game.blocked) && <button className="text-link" onClick={() => void game.stopPlayback()}><Square size={13} /> End playback</button>}
            </div>
          </div>
          {(game.error || game.retry) && <div className="notice">
            {game.error && <p role="alert">{game.error}</p>}
            {game.retry && <button className="text-link" disabled={micDisabled || recorder.recording || recorder.requesting}
              onClick={() => void game.retryTurn()}><RotateCcw size={15} /> Retry recording</button>}
          </div>}
          <Transcript history={round.history} />
        </div>
        <ModelChoices options={round.options} selected={selected} select={setSelected} disabled={guessDisabled}
          submitting={game.busy === "guess"} onGuess={() => void game.guess(selected)} />
      </div>
    </section>
  );
}

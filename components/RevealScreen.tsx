import { ArrowUpRight, RotateCcw } from "lucide-react";
import Link from "next/link";
import type { Exchange, Result } from "@/lib/game/types";

export function Transcript({ history, recap = false }: { history: Exchange[]; recap?: boolean }) {
  return (
    <details className="transcript" open={recap || undefined}>
      <summary>{recap ? "Conversation recap" : "Conversation transcript"} <span>{history.length} TURN{history.length !== 1 ? "S" : ""}</span></summary>
      {history.length ? (
        <ol>
          {history.map(({ transcript, reply }, index) => <li key={index}>
            <div><b>YOU</b><p>{transcript}</p></div>
            <div><b>MYSTERY MODEL</b><p>{reply}</p></div>
          </li>)}
        </ol>
      ) : <p>No questions were recorded this round.</p>}
    </details>
  );
}

export function RevealScreen({ result, history, stats, replay, starting, error }: {
  result: Result;
  history: Exchange[];
  stats: { played: number; correct: number; streak: number };
  replay: () => void;
  starting: boolean;
  error: string;
}) {
  return (
    <section className="reveal">
      <div className="reveal-top">
        <div>
          <p className="eyebrow"><span>03</span> SOURCE REVEALED</p>
          <h1>{result.actual.name}<span className="accent">.</span></h1>
          <p>{result.correct ? "You called it." : `You guessed ${result.guessed.name}.`} {result.correct && `Your guess: ${result.guessed.name}.`}</p>
        </div>
        <div className="score"><span>ROUND SCORE</span><strong>{result.score}</strong><span>POINTS</span></div>
      </div>
      <div className="stats">
        <span>PLAYED <b>{stats.played}</b></span>
        <span>ACCURACY <b>{stats.played ? Math.round(stats.correct / stats.played * 100) : 0}%</b></span>
        <span>STREAK <b>{stats.streak}</b></span>
      </div>
      <Transcript history={history} recap />
      {error && <p className="notice" role="alert">{error}</p>}
      <div className="replay-actions">
        <button className="primary" onClick={replay} disabled={starting}>{starting ? "Connecting…" : "Play again"} <RotateCcw size={17} /></button>
        <Link href="/" className="text-link">Back to lineup <ArrowUpRight size={17} /></Link>
      </div>
    </section>
  );
}

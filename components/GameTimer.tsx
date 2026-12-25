import { Clock3 } from "lucide-react";
import { MAX_TURNS, ROUND_MS } from "@/lib/game/types";

export function GameTimer({ remainingMs, questionsLeft, paused }: {
  remainingMs: number;
  questionsLeft: number;
  paused: boolean;
}) {
  const seconds = Math.ceil(remainingMs / 1_000);
  const time = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
  return (
    <div className="round-meters">
      <div className={`meter ${seconds <= 10 ? "meter-urgent" : ""}`}>
        <span><Clock3 size={14} /> {paused ? "TIME PAUSED" : "ACTIVE TIME"}</span>
        <strong role="timer" aria-label={`${seconds} seconds remaining`}>{time}</strong>
        <progress aria-label="Active time remaining" value={remainingMs} max={ROUND_MS} />
      </div>
      <div className="meter">
        <span>QUESTIONS LEFT</span>
        <strong>{questionsLeft}<small> / {MAX_TURNS}</small></strong>
        <div className="question-pips" aria-hidden="true">
          {Array.from({ length: MAX_TURNS }, (_, index) => <i key={index} className={index < questionsLeft ? "available" : ""} />)}
        </div>
      </div>
    </div>
  );
}

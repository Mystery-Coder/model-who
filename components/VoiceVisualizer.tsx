import type { CSSProperties } from "react";

const bars = [14, 22, 31, 56, 30, 47, 78, 110, 65, 41, 72, 134, 96, 62, 34, 72, 121, 170, 127, 71, 48, 92, 139, 104, 52, 34, 57, 91, 65, 39, 56, 29, 19, 11];

export function VoiceVisualizer({ status = "idle" }: { status?: string }) {
  return (
    <div className={`signal signal-${status}`} aria-hidden="true">
      <span className="signal-label">FIG. 01 <b>/</b> SIGNAL MONITOR</span>
      <span className="signal-index">CH<span> 01</span></span>
      <div className="scope">
        <div className="scope-ring ring-outer" />
        <div className="scope-ring ring-middle" />
        <div className="scope-ring ring-inner" />
        <div className="scope-axis x-axis" />
        <div className="scope-axis y-axis" />
        <span className="scope-question">?</span>
        <div className="waveform">
          {bars.map((height, index) => (
            <i key={index} style={{ "--height": `${height / 1.7}%`, "--delay": `${-(index % 9) * 0.095}s` } as CSSProperties} />
          ))}
        </div>
      </div>
      <span className="signal-status"><i /> {status === "idle" ? "SOURCE MASKED" : status.toUpperCase()}</span>
      <span className="signal-cross">+</span>
    </div>
  );
}

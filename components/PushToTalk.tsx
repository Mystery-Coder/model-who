import { Mic, MicOff } from "lucide-react";

export function PushToTalk({ start, stop, active, requesting, disabled }: {
  start: () => void;
  stop: (cancelled?: boolean) => void;
  active: boolean;
  requesting: boolean;
  disabled: boolean;
}) {
  return (
    <button
      className={`push-to-talk ${active ? "mic-active" : ""}`}
      type="button"
      disabled={disabled}
      aria-pressed={active}
      aria-describedby="mic-instructions"
      onPointerDown={(event) => {
        if (event.button !== 0 || !event.isPrimary) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        start();
      }}
      onPointerUp={(event) => { if (event.isPrimary) stop(); }}
      onPointerCancel={() => stop(true)}
      onLostPointerCapture={() => stop()}
      onKeyDown={(event) => {
        if (event.code !== "Space") return;
        event.preventDefault();
        if (!event.repeat) start();
      }}
      onKeyUp={(event) => {
        if (event.code !== "Space") return;
        event.preventDefault();
        stop();
      }}
      onBlur={() => stop(true)}
      onClick={(event) => {
        if (event.detail !== 0) return;
        if (active || requesting) stop();
        else start();
      }}
    >
      {disabled ? <MicOff size={21} /> : <Mic size={21} />}
      {requesting ? "Waiting for microphone…" : active ? "Release to send" : "Hold to talk"}
    </button>
  );
}

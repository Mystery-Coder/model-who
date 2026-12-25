"use client";

import { useEffect, useRef, useState } from "react";
import { MAX_RECORDING_MS } from "@/lib/game/types";

const FORMATS = [
  { mime: "audio/webm;codecs=opus", extension: "webm" },
  { mime: "audio/mp4", extension: "m4a" },
  { mime: "audio/ogg;codecs=opus", extension: "ogg" },
];

type Session = {
  recorder?: MediaRecorder;
  stream?: MediaStream;
  timer?: ReturnType<typeof setTimeout>;
  released?: boolean;
  cancelled?: boolean;
};

export function useRecorder(onRecording: (file: File) => void, onError: (message: string) => void) {
  const [recording, setRecording] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const current = useRef<Session | null>(null);

  function stop(cancelled = false) {
    const session = current.current;
    if (!session) return;
    session.released = true;
    if (cancelled) session.cancelled = true;
    clearTimeout(session.timer);
    if (session.recorder?.state === "recording") session.recorder.stop();
  }

  async function start() {
    if (current.current) return;
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      onError("Microphone recording requires a supported browser on HTTPS or localhost.");
      return;
    }
    const format = FORMATS.find(({ mime }) => MediaRecorder.isTypeSupported(mime));
    if (!format) {
      onError("This browser has no supported microphone recording format.");
      return;
    }

    const session: Session = {};
    current.current = session;
    setRequesting(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1 }, video: false });
      session.stream = stream;
      if (session.released || current.current !== session) {
        stream.getTracks().forEach((track) => track.stop());
        if (current.current === session) {
          current.current = null;
          setRequesting(false);
          if (!session.cancelled) onError("Mic is ready. Hold it again to ask your question.");
        }
        return;
      }
      const recorder = new MediaRecorder(stream, { mimeType: format.mime, audioBitsPerSecond: 64_000 });
      const chunks: Blob[] = [];
      session.recorder = recorder;
      recorder.ondataavailable = ({ data }) => { if (data.size) chunks.push(data); };
      recorder.onerror = () => {
        session.cancelled = true;
        stop(true);
        if (current.current === session) onError("The microphone stopped recording. Please try again.");
      };
      recorder.onstop = () => {
        clearTimeout(session.timer);
        stream.getTracks().forEach((track) => track.stop());
        if (current.current !== session) return;
        current.current = null;
        setRecording(false);
        if (session.cancelled) return;
        if (!chunks.length) {
          onError("No audio was recorded. Hold the mic a little longer.");
          return;
        }
        onRecording(new File(chunks, `question.${format.extension}`, { type: recorder.mimeType || format.mime }));
      };
      recorder.start();
      setRequesting(false);
      setRecording(true);
      session.timer = setTimeout(() => stop(), MAX_RECORDING_MS);
    } catch (error) {
      session.stream?.getTracks().forEach((track) => track.stop());
      if (current.current !== session) return;
      current.current = null;
      setRequesting(false);
      if (session.cancelled) return;
      const denied = error instanceof DOMException && error.name === "NotAllowedError";
      onError(denied ? "Microphone access was denied. Allow it in your browser and try again." : "Couldn't open the microphone. Check that a mic is connected.");
    }
  }

  useEffect(() => () => {
    const session = current.current;
    current.current = null;
    if (!session) return;
    clearTimeout(session.timer);
    session.stream?.getTracks().forEach((track) => track.stop());
  }, []);

  return { start, stop, recording, requesting };
}

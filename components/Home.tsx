"use client";

import { ArrowDownRight, ArrowUpRight, ChevronDown, Mic, Radio, ScanLine } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LANGUAGES, type Language, type ModelChoice } from "@/lib/game/types";
import { openRound } from "@/hooks/useGame";
import { VoiceVisualizer } from "./VoiceVisualizer";

export function Home({ models }: { models: ModelChoice[] }) {
  const router = useRouter();
  const [language, setLanguage] = useState<Language>("en-IN");
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");

  async function start() {
    setStarting(true);
    setError("");
    try {
      const round = await openRound(language);
      router.push(`/game?round=${round.id}`);
    } catch (failure) {
      setError((failure as Error).message);
      setStarting(false);
    }
  }

  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><span>01</span> THE IDENTIFICATION GAME</div>
          <h1>MODEL<br />WHO<span className="accent">?</span></h1>
          <p className="hero-intro">Five AI models. One voice.<br />Can you tell who’s on the other end?</p>
          <div className="start-controls">
            <label className="language">
              <span>ROUND LANGUAGE</span>
              <span className="select-wrap">
                <select value={language} onChange={(event) => setLanguage(event.target.value as Language)}>
                  {LANGUAGES.map(({ code, name }) => <option key={code} value={code}>{name}</option>)}
                </select>
                <ChevronDown size={16} aria-hidden="true" />
              </span>
            </label>
            <button className="primary" disabled={starting} onClick={() => void start()}>
              {starting ? "Connecting…" : "Start a round"} <ArrowUpRight size={21} aria-hidden="true" />
            </button>
          </div>
          <p className="micro privacy"><Mic size={13} /> Microphone required. Speech is processed by Sarvam AI.</p>
          {error && <p className="notice" role="alert">{error}</p>}
        </div>
        <div className="hero-monitor">
          <VoiceVisualizer />
          <div className="monitor-caption"><span>01 / 05 <b>POSSIBLE SOURCES</b></span><span><Radio size={14} /> VOICE LOCKED</span></div>
        </div>
      </section>
      <section className="lineup" aria-label="Suspect lineup">
        <div className="lineup-label"><ScanLine size={18} /> SUSPECT LINEUP</div>
        <ol>
          {models.map((model, index) => <li key={model.id}><span>0{index + 1}</span>{model.name}</li>)}
        </ol>
      </section>
      <section className="brief" aria-label="How to play">
        <div><span>01 <ArrowDownRight size={15} /></span><strong>Ask anything.</strong><p>Hold the mic to talk. You have five questions and 90 active seconds.</p></div>
        <div><span>02 <ArrowDownRight size={15} /></span><strong>Listen for clues.</strong><p>Every contestant speaks in the same synthetic voice.</p></div>
        <div><span>03 <ArrowDownRight size={15} /></span><strong>Make the call.</strong><p>Lock in your guess. Unused questions earn bonus points if you’re right.</p></div>
      </section>
    </>
  );
}

import { AudioLines } from "lucide-react";
import Link from "next/link";

export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="shell">
      <header className="masthead">
        <Link href="/" className="brand"><span className="brand-icon"><AudioLines size={21} /></span> MODEL WHO<span className="accent">?</span></Link>
        <span className="edition">THE BLIND AI VOICE GAME <span> / </span> VOL. 01</span>
        <span className="live-tag"><i /> ON AIR</span>
      </header>
      <main className="main">{children}</main>
      <footer className="footer">
        <span>MODEL WHO? <span className="accent">/</span> OPEN INITIATIVE</span>
        <span>VOICE &amp; MODELS POWERED BY <strong>SARVAM AI</strong></span>
      </footer>
    </div>
  );
}

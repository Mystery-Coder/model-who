import Link from "next/link";
import { Game } from "@/components/Game";
import { Shell } from "@/components/Shell";

export default async function GamePage({ searchParams }: { searchParams: Promise<{ round?: string }> }) {
  const { round } = await searchParams;
  const valid = typeof round === "string" && /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(round);
  return <Shell>{valid
    ? <Game key={round} id={round} />
    : <section className="empty-state"><p className="eyebrow">CHANNEL OFFLINE</p><h1>No round selected.</h1><Link href="/" className="primary">Back to the lineup</Link></section>}
  </Shell>;
}

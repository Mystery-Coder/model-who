import { Home } from "@/components/Home";
import { Shell } from "@/components/Shell";
import { MODELS, publicChoice } from "@/lib/game/models";

export default function HomePage() {
  return <Shell><Home models={MODELS.map(publicChoice)} /></Shell>;
}

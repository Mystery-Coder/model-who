import { reply } from "@/lib/game/http";
import { MODELS, publicChoice } from "@/lib/game/models";
import { LANGUAGES } from "@/lib/game/types";

export function GET() {
  return reply({ models: MODELS.map(publicChoice), languages: LANGUAGES });
}

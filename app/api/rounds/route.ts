import { handle, readJson, reply } from "@/lib/game/http";
import { createRound, GameError, publicRound } from "@/lib/game/rounds";
import { saveNewRound } from "@/lib/game/store";
import { LANGUAGES } from "@/lib/game/types";
import { sarvam } from "@/lib/sarvam/client";

export function POST(request: Request) {
  return handle(async () => {
    const { language } = await readJson(request);
    const selected = LANGUAGES.find(({ code }) => code === language);
    if (!selected) throw new GameError(400, "Choose a supported round language.");
    sarvam();
    const round = createRound(selected.code);
    await saveNewRound(round);
    return reply(publicRound(round), 201);
  });
}

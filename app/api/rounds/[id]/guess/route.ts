import { handle, readJson, reply } from "@/lib/game/http";
import { GameError, publicRound, submitGuess } from "@/lib/game/rounds";
import { changeRound } from "@/lib/game/store";

export function POST(request: Request, { params }: RouteContext<"/api/rounds/[id]/guess">) {
  return handle(async () => {
    const { id } = await params;
    const { guess } = await readJson(request);
    if (typeof guess !== "string") throw new GameError(400, "Choose a model first.");
    return reply(publicRound(await changeRound(id, (round) => submitGuess(round, guess))));
  });
}

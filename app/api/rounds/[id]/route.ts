import { handle, reply } from "@/lib/game/http";
import { publicRound } from "@/lib/game/rounds";
import { getRound } from "@/lib/game/store";

export function GET(_request: Request, { params }: RouteContext<"/api/rounds/[id]">) {
  return handle(async () => reply(publicRound(await getRound((await params).id))));
}

import "server-only";
import { GameError } from "./rounds";

export function reply(value: unknown, status = 200) {
  return Response.json(value, { status, headers: { "Cache-Control": "no-store" } });
}

export async function handle(work: () => Promise<Response>) {
  try {
    return await work();
  } catch (error) {
    if (error instanceof GameError) return reply({ error: error.message }, error.status);
    console.error("Game request failed:", error instanceof Error ? error.name : "unknown error");
    return reply({ error: "The game server couldn't complete that request. Please try again." }, 503);
  }
}

export async function readJson(request: Request) {
  const value: unknown = await request.json().catch(() => null);
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new GameError(400, "Send a JSON object.");
  }
  return value as Record<string, unknown>;
}

export function isId(value: unknown): value is string {
  return typeof value === "string" && /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(value);
}

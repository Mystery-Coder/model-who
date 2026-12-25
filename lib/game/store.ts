import "server-only";
import { createClient } from "redis";
import { GameError, type Round } from "./rounds";

const TTL_SECONDS = 60 * 60 * 2;
type RoundRedis = Pick<ReturnType<typeof createClient<{}, {}, {}, 3, {}>>, "get" | "set" | "eval">;
const local = globalThis as typeof globalThis & {
  modelWhoRounds?: Map<string, { raw: string; expires: number }>;
  modelWhoRedis?: Promise<RoundRedis>;
};

async function redis() {
  const url = process.env.REDIS_URL;
  if (!url) return undefined;

  if (!local.modelWhoRedis) {
    const client = createClient({ url, disableOfflineQueue: true, socket: { connectTimeout: 5_000, reconnectStrategy: false } });
    client.on("error", (error: Error) => {
      local.modelWhoRedis = undefined;
      console.error("Round store connection failed:", error.name);
    });
    local.modelWhoRedis = client.connect().then(() => client).catch((error) => {
      local.modelWhoRedis = undefined;
      throw error;
    });
  }
  return local.modelWhoRedis;
}

function memory() {
  return local.modelWhoRounds ??= new Map();
}

function record(raw: string) {
  return { raw, expires: Date.now() + TTL_SECONDS * 1_000 };
}

function redisKey(id: string) {
  return `model-who:round:${id}`;
}

async function read(id: string) {
  const db = await redis();
  if (db) return db.get(redisKey(id));
  const entry = memory().get(id);
  if (entry && entry.expires > Date.now()) return entry.raw;
  memory().delete(id);
  return null;
}

export async function saveNewRound(round: Round) {
  const db = await redis();
  const raw = JSON.stringify(round);
  if (db) {
    await db.set(redisKey(round.id), raw, { expiration: { type: "EX", value: TTL_SECONDS } });
    return;
  }
  const now = Date.now();
  for (const [id, entry] of memory()) {
    if (entry.expires <= now) memory().delete(id);
  }
  memory().set(round.id, record(raw));
}

export async function getRound(id: string): Promise<Round> {
  const raw = await read(id);
  if (!raw) throw new GameError(404, "Round expired or was not found.");
  return JSON.parse(raw) as Round;
}

export async function changeRound(id: string, change: (round: Round) => Round): Promise<Round> {
  const db = await redis();
  for (let attempt = 0; attempt < 5; attempt++) {
    const previous = await read(id);
    if (!previous) throw new GameError(404, "Round expired or was not found.");
    const round = JSON.parse(previous) as Round;
    const next = change(round);
    if (next === round) return round;
    const raw = JSON.stringify(next);

    if (db) {
      const updated = await db.eval(
        `if redis.call('GET', KEYS[1]) ~= ARGV[1] then return 0 end
         redis.call('SET', KEYS[1], ARGV[2], 'EX', ARGV[3])
         return 1`,
        { keys: [redisKey(id)], arguments: [previous, raw, String(TTL_SECONDS)] },
      );
      if (updated === 1) return next;
    } else {
      const current = memory().get(id);
      if (current?.raw === previous && current.expires > Date.now()) {
        memory().set(id, record(raw));
        return next;
      }
    }
  }
  throw new GameError(409, "The round changed. Please try again.");
}

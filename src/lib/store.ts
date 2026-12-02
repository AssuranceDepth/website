import type { BenchmarkSubmission } from "./validate";

export type StorageMode = "persistent_redis" | "ephemeral_preview";

const REDIS_KEY = "ad:benchmark:v1:submissions";
const MAX_STORED_RECORDS = 10000;

declare global {
  // eslint-disable-next-line no-var
  var __assuranceDepthEphemeralPool: BenchmarkSubmission[] | undefined;
}

function getRedisConfig(): { url: string; token: string } | null {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (!url || !token) return null;
  return { url: url.replace(/\/+$/, ""), token };
}

async function redisCommand<T>(args: (string | number)[]): Promise<T> {
  const cfg = getRedisConfig();
  if (!cfg) throw new Error("Redis not configured");
  const res = await fetch(cfg.url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(args),
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`Redis REST error ${res.status}`);
  }
  const data = (await res.json()) as { result: T; error?: string };
  if (data.error) throw new Error(data.error);
  return data.result;
}

function getEphemeralPool(): BenchmarkSubmission[] {
  if (!globalThis.__assuranceDepthEphemeralPool) {
    globalThis.__assuranceDepthEphemeralPool = [];
  }
  return globalThis.__assuranceDepthEphemeralPool;
}

export function getStorageMode(): StorageMode {
  return getRedisConfig() ? "persistent_redis" : "ephemeral_preview";
}

export async function appendSubmissions(
  items: BenchmarkSubmission[]
): Promise<{ storageMode: StorageMode; pool: BenchmarkSubmission[] }> {
  const cfg = getRedisConfig();
  if (cfg) {
    const serialized = items.map((item) => JSON.stringify(item));
    await redisCommand(["RPUSH", REDIS_KEY, ...serialized]);
    await redisCommand(["LTRIM", REDIS_KEY, -MAX_STORED_RECORDS, -1]);
    const pool = await listSubmissions();
    return { storageMode: "persistent_redis", pool };
  }

  const pool = getEphemeralPool();
  pool.push(...items);
  if (pool.length > MAX_STORED_RECORDS) {
    pool.splice(0, pool.length - MAX_STORED_RECORDS);
  }
  return { storageMode: "ephemeral_preview", pool: [...pool] };
}

export async function listSubmissions(): Promise<BenchmarkSubmission[]> {
  const cfg = getRedisConfig();
  if (cfg) {
    const rows = await redisCommand<string[]>(["LRANGE", REDIS_KEY, 0, -1]);
    const parsed: BenchmarkSubmission[] = [];
    for (const raw of rows ?? []) {
      try {
        parsed.push(JSON.parse(raw) as BenchmarkSubmission);
      } catch {
        // skip malformed entry
      }
    }
    return parsed;
  }

  return [...getEphemeralPool()];
}

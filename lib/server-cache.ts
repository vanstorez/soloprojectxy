type CacheRow = {
  cache_key: string;
  payload: unknown;
  fetched_at: string;
  expires_at: string;
};

type CacheHit<T> = {
  value: T;
  cachedAt: string;
  stale: boolean;
};

const memoryCache = new Map<string, CacheRow>();
const tableUrl = "/rest/v1/server_cache";

function supabaseConfig() {
  const projectUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!projectUrl && !serviceKey) return null;
  if (!projectUrl || !serviceKey) {
    throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be configured together.");
  }
  const parsedUrl = new URL(projectUrl);
  if (parsedUrl.protocol !== "https:" && parsedUrl.hostname !== "localhost") {
    throw new Error("SUPABASE_URL must use HTTPS outside local development.");
  }
  return { baseUrl: parsedUrl.toString().replace(/\/$/, ""), serviceKey };
}

function headers(serviceKey: string): HeadersInit {
  return {
    Accept: "application/json",
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    "Content-Type": "application/json",
  };
}

async function readRemote(key: string): Promise<CacheRow | null> {
  const config = supabaseConfig();
  if (!config) return null;
  const query = new URLSearchParams({
    cache_key: `eq.${key}`,
    select: "cache_key,payload,fetched_at,expires_at",
    limit: "1",
  });
  const response = await fetch(`${config.baseUrl}${tableUrl}?${query}`, {
    headers: headers(config.serviceKey),
    signal: AbortSignal.timeout(5_000),
  });
  if (!response.ok) throw new Error(`Supabase cache read returned HTTP ${response.status}.`);
  const rows: unknown = await response.json();
  if (!Array.isArray(rows) || !rows.length) return null;
  const row = rows[0] as Partial<CacheRow>;
  if (
    typeof row.cache_key !== "string" ||
    typeof row.fetched_at !== "string" ||
    typeof row.expires_at !== "string" ||
    !("payload" in row)
  ) {
    throw new Error("Supabase cache returned an invalid row.");
  }
  return row as CacheRow;
}

export async function readServerCache<T>(key: string): Promise<CacheHit<T> | null> {
  const now = Date.now();
  const local = memoryCache.get(key);
  if (local && Date.parse(local.expires_at) > now) {
    return { value: local.payload as T, cachedAt: local.fetched_at, stale: false };
  }

  try {
    const remote = await readRemote(key);
    if (remote) {
      memoryCache.set(key, remote);
      return {
        value: remote.payload as T,
        cachedAt: remote.fetched_at,
        stale: Date.parse(remote.expires_at) <= now,
      };
    }
  } catch (error) {
    console.error(`Supabase cache read failed for ${key}:`, error);
  }

  return local
    ? { value: local.payload as T, cachedAt: local.fetched_at, stale: true }
    : null;
}

export async function writeServerCache<T>(
  key: string,
  value: T,
  ttlMs: number,
): Promise<void> {
  const fetchedAt = new Date().toISOString();
  const row: CacheRow = {
    cache_key: key,
    payload: value,
    fetched_at: fetchedAt,
    expires_at: new Date(Date.now() + ttlMs).toISOString(),
  };
  memoryCache.set(key, row);

  try {
    const config = supabaseConfig();
    if (!config) return;
    const response = await fetch(`${config.baseUrl}${tableUrl}?on_conflict=cache_key`, {
      method: "POST",
      headers: {
        ...headers(config.serviceKey),
        Prefer: "resolution=merge-duplicates,return=minimal",
      },
      body: JSON.stringify(row),
      signal: AbortSignal.timeout(5_000),
    });
    if (!response.ok) {
      throw new Error(`Supabase cache write returned HTTP ${response.status}.`);
    }
  } catch (error) {
    console.error(`Supabase cache write failed for ${key}:`, error);
  }
}

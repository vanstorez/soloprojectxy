import { readServerCache, writeServerCache } from "../../../lib/server-cache.ts";

type MacroItem = {
  id: string;
  indicatorName: string;
  value: number;
  previousValue: number | null;
  changePct: number | null;
  unit: string;
  dataTypeLabel: "Official Release" | "EOD Close";
  observationDate: string;
  timestampLabel: string;
  sourceName: string;
  sourceUrl: string;
};

type MacroCache = {
  items: MacroItem[];
  fetchedAt: string;
};

type SeriesDefinition = {
  id: string;
  name: string;
  unit: string;
  sourceUrl: string;
};

const CACHE_KEY = "macro:official-and-eod:v1";
const CACHE_TTL_MS = 60 * 60 * 1000;
const FRED_SERIES: SeriesDefinition[] = [
  {
    id: "DGS10",
    name: "U.S. Treasury 10-Year Constant Maturity Rate",
    unit: "percent",
    sourceUrl: "https://fred.stlouisfed.org/series/DGS10",
  },
  {
    id: "DFF",
    name: "Effective Federal Funds Rate",
    unit: "percent",
    sourceUrl: "https://fred.stlouisfed.org/series/DFF",
  },
  {
    id: "CPIAUCSL",
    name: "U.S. Consumer Price Index for All Urban Consumers",
    unit: "index",
    sourceUrl: "https://fred.stlouisfed.org/series/CPIAUCSL",
  },
  {
    id: "UNRATE",
    name: "U.S. Civilian Unemployment Rate",
    unit: "percent",
    sourceUrl: "https://fred.stlouisfed.org/series/UNRATE",
  },
];
const ALPHA_VANTAGE_SERIES = [
  { function: "WTI", id: "wti", name: "WTI crude oil", unit: "USD/barrel" },
  { function: "BRENT", id: "brent", name: "Brent crude oil", unit: "USD/barrel" },
  { function: "COPPER", id: "copper", name: "Copper", unit: "USD/pound" },
  { function: "NATURAL_GAS", id: "natural-gas", name: "Natural gas", unit: "USD/MMBtu" },
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function numberValue(value: unknown): number | null {
  if (typeof value !== "string" && typeof value !== "number") return null;
  if (String(value).trim() === "." || String(value).trim() === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function response(body: unknown, status: number): Response {
  return Response.json(body, {
    status,
    headers: {
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

async function fetchFredSeries(
  definition: SeriesDefinition,
  apiKey: string,
): Promise<MacroItem | null> {
  const url = new URL("https://api.stlouisfed.org/fred/series/observations");
  url.searchParams.set("series_id", definition.id);
  url.searchParams.set("api_key", apiKey);
  url.searchParams.set("file_type", "json");
  url.searchParams.set("sort_order", "desc");
  url.searchParams.set("limit", "3");
  const upstream = await fetch(url, { signal: AbortSignal.timeout(12_000) });
  if (!upstream.ok) throw new Error(`FRED returned HTTP ${upstream.status} for ${definition.id}.`);
  const payload: unknown = await upstream.json();
  if (!isRecord(payload) || !Array.isArray(payload.observations)) {
    throw new Error(`FRED returned invalid observations for ${definition.id}.`);
  }
  const observations = payload.observations
    .filter(isRecord)
    .map((row) => ({
      date: typeof row.date === "string" ? row.date : "",
      value: numberValue(row.value),
    }))
    .filter((row) => /^\d{4}-\d{2}-\d{2}$/.test(row.date) && row.value !== null);
  const latest = observations[0];
  if (!latest || latest.value === null) return null;
  const previous = observations.find((row) => row.date < latest.date);
  return {
    id: `fred-${definition.id}`,
    indicatorName: definition.name,
    value: latest.value,
    previousValue: previous?.value ?? null,
    changePct: null,
    unit: definition.unit,
    dataTypeLabel: "Official Release",
    observationDate: latest.date,
    timestampLabel: `${latest.date} (observation date; release time not provided by FRED)`,
    sourceName: "Federal Reserve Bank of St. Louis FRED",
    sourceUrl: definition.sourceUrl,
  };
}

async function fetchAlphaVantageSeries(
  definition: (typeof ALPHA_VANTAGE_SERIES)[number],
  apiKey: string,
): Promise<MacroItem | null> {
  const url = new URL("https://www.alphavantage.co/query");
  url.searchParams.set("function", definition.function);
  url.searchParams.set("interval", "daily");
  url.searchParams.set("apikey", apiKey);
  const upstream = await fetch(url, { signal: AbortSignal.timeout(12_000) });
  if (!upstream.ok) {
    throw new Error(`Alpha Vantage returned HTTP ${upstream.status} for ${definition.id}.`);
  }
  const payload: unknown = await upstream.json();
  if (!isRecord(payload) || !Array.isArray(payload.data)) {
    if (isRecord(payload) && (payload.Note || payload.Information || payload["Error Message"])) {
      throw new Error(`Alpha Vantage did not return ${definition.id} data; check rate limits and entitlement.`);
    }
    throw new Error(`Alpha Vantage returned invalid data for ${definition.id}.`);
  }
  const observations = payload.data
    .filter(isRecord)
    .map((row) => ({
      date: typeof row.date === "string" ? row.date : "",
      value: numberValue(row.value),
    }))
    .filter((row) => /^\d{4}-\d{2}-\d{2}$/.test(row.date) && row.value !== null)
    .sort((a, b) => b.date.localeCompare(a.date));
  const latest = observations[0];
  if (!latest || latest.value === null) return null;
  const previous = observations.find((row) => row.date < latest.date);
  const changePct = previous?.value
    ? ((latest.value - previous.value) / Math.abs(previous.value)) * 100
    : null;
  return {
    id: `alpha-vantage-${definition.id}`,
    indicatorName: definition.name,
    value: latest.value,
    previousValue: previous?.value ?? null,
    changePct,
    unit: definition.unit,
    dataTypeLabel: "EOD Close",
    observationDate: latest.date,
    timestampLabel: `${latest.date} (daily observation; source does not provide an exact time)`,
    sourceName: "Alpha Vantage",
    sourceUrl: "https://www.alphavantage.co/documentation/",
  };
}

export async function GET(): Promise<Response> {
  const cacheHit = await readServerCache<MacroCache>(CACHE_KEY);
  if (cacheHit && !cacheHit.stale) {
    return response({ ...cacheHit.value, cached: true, stale: false }, 200);
  }
  const staleCache = cacheHit?.value ?? null;
  const fredKey = process.env.FRED_API_KEY;
  const alphaKey = process.env.ALPHA_VANTAGE_API_KEY;
  const alphaLicensed = process.env.ALPHA_VANTAGE_REDISTRIBUTION_ALLOWED === "true";
  const alphaEnabled = Boolean(alphaKey && alphaLicensed);

  if (!fredKey && !alphaEnabled) {
    if (staleCache) {
      return response({
        ...staleCache,
        cached: true,
        stale: true,
        warning: "Macro providers are not configured; serving the last cached response.",
      }, 200);
    }
    return response({
      items: [],
      fetchedAt: null,
      cached: false,
      stale: false,
      status: "unconfigured",
      warning: "Configure FRED_API_KEY or an Alpha Vantage key with confirmed EOD redistribution rights.",
    }, 503);
  }

  const requests: Promise<MacroItem | null>[] = [];
  if (fredKey) {
    requests.push(...FRED_SERIES.map((series) => fetchFredSeries(series, fredKey)));
  }
  if (alphaEnabled && alphaKey) {
    requests.push(...ALPHA_VANTAGE_SERIES.map((series) => fetchAlphaVantageSeries(series, alphaKey)));
  }
  const results = await Promise.allSettled(requests);
  const items = results.flatMap((result) =>
    result.status === "fulfilled" && result.value ? [result.value] : [],
  );
  const failedCount = results.filter((result) => result.status === "rejected").length;
  if (!items.length && failedCount) {
    if (staleCache) {
      return response({
        ...staleCache,
        cached: true,
        stale: true,
        warning: "Macro providers are temporarily unavailable; serving the last cached response.",
      }, 200);
    }
    return response({
      items: [],
      fetchedAt: null,
      cached: false,
      stale: false,
      status: "unavailable",
      warning: "Macro providers are temporarily unavailable.",
    }, 502);
  }

  const entry: MacroCache = { items, fetchedAt: new Date().toISOString() };
  await writeServerCache(CACHE_KEY, entry, CACHE_TTL_MS);
  return response({
    ...entry,
    cached: false,
    stale: false,
    warning: failedCount
      ? "Some macro series were unavailable; results may be incomplete."
      : undefined,
  }, 200);
}

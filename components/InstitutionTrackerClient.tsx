"use client";

import { ArrowUpRight, Landmark } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

type TrackerItem = {
  id: string;
  institution: string;
  institutionId: string;
  kind: string;
  category: "giant" | "central-banks" | "global-macro";
  publishedAt: string;
  timestampLabel?: string;
  headline: string;
  source: string;
  url: string;
  summaryLines: [string, string];
  summaryKind: "ai" | "source";
};

type TrackerResponse = {
  items?: TrackerItem[];
  cached?: boolean;
  stale?: boolean;
  warning?: string;
};

const filters = [
  ["all", "All Giants"],
  ["blackrock", "BlackRock"],
  ["vanguard", "Vanguard"],
  ["central-banks", "Central Banks"],
  ["global-macro", "Global Macro"],
] as const;

function formatTimestamp(item: TrackerItem) {
  if (item.timestampLabel) return item.timestampLabel;
  const date = new Date(item.publishedAt);
  if (Number.isNaN(date.getTime())) return item.publishedAt;
  return `${new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(date)} UTC`;
}

export function InstitutionTrackerClient() {
  const [items, setItems] = useState<TrackerItem[]>([]);
  const [filter, setFilter] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [warning, setWarning] = useState("");
  const [cached, setCached] = useState(false);
  const [stale, setStale] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/institutions", { signal: controller.signal })
      .then(async (response) => {
        const result = await response.json() as TrackerResponse;
        setItems(result.items ?? []);
        setWarning(result.warning ?? "");
        setCached(Boolean(result.cached));
        setStale(Boolean(result.stale));
      })
      .catch((error: unknown) => {
        if (error instanceof DOMException && error.name === "AbortError") return;
        setWarning("Institutional sources are temporarily unavailable.");
      })
      .finally(() => setLoading(false));
    return () => controller.abort();
  }, []);

  const visibleItems = useMemo(() => items.filter((item) => {
    if (filter === "all") return true;
    if (filter === "blackrock") return item.institutionId === "blackrock";
    if (filter === "vanguard") return item.institutionId === "vanguard";
    return item.category === filter;
  }), [filter, items]);

  return (
    <div className="dashboard-page">
      <section className="dashboard-hero">
        <div>
          <span className="eyebrow"><Landmark size={15} /> FILINGS &amp; PUBLIC REPORTING</span>
          <h1>Institutions</h1>
          <p>Public disclosures and reporting from major institutions, central banks, and macro sources.</p>
        </div>
        <span className={`cache-state${stale ? " stale" : ""}`}>
          {cached ? (stale ? "Cached · may be out of date" : "Cached source data") : "Source-linked records"}
        </span>
      </section>

      {warning && <p className="inline-notice" role="status">{warning}</p>}
      <section aria-label="Filter institutional records" className="filter-row institution-filters">
        {filters.map(([value, label]) => (
          <button
            aria-pressed={filter === value}
            className={`filter-pill${filter === value ? " active" : ""}`}
            key={value}
            onClick={() => setFilter(value)}
            type="button"
          >
            {label}
          </button>
        ))}
      </section>

      {loading ? (
        <div aria-label="Loading institutional records" className="institution-grid">
          {Array.from({ length: 4 }, (_, index) => <div className="institution-card skeleton" key={index} />)}
        </div>
      ) : visibleItems.length ? (
        <div className="institution-grid">
          {visibleItems.map((item) => (
            <article className="institution-card" key={item.id}>
              <div className="institution-card-top">
                <span className="institution-badge">{item.institution}</span>
                <span className="category-badge">{item.kind}</span>
              </div>
              <h2>{item.headline}</h2>
              <div className="summary-block">
                <span className={`summary-badge ${item.summaryKind === "ai" ? "ai-badge" : ""}`}>
                  {item.summaryKind === "ai" ? "AI-Generated Summary" : "Source-based summary"}
                </span>
                <p>{item.summaryLines[0]}</p>
                <p>{item.summaryLines[1]}</p>
              </div>
              <div className="institution-card-bottom">
                <span><strong>{item.source}</strong><time dateTime={item.publishedAt}>{formatTimestamp(item)}</time></span>
                <a href={item.url} rel="noreferrer" target="_blank">View official source <ArrowUpRight size={14} /></a>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="empty-panel">
          <Landmark aria-hidden="true" size={22} />
          <strong>{items.length ? "No records for this filter" : "No institutional records available"}</strong>
          <span>{items.length ? "Choose another institution or category." : "SEC and news-provider records will appear here when server configuration and reuse permissions are available."}</span>
        </div>
      )}
    </div>
  );
}

"use client";

import { ArrowUpRight, Globe2, Landmark, Newspaper, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

type NewsItem = {
  id: string;
  title: string;
  summaryLines: [string, string];
  summaryKind: "ai" | "source";
  sourceName: string;
  sourceUrl: string;
  category: string;
  entityTags: string[];
  publishedAt: string;
  dataTypeLabel: string;
};

type MacroItem = {
  id: string;
  indicatorName: string;
  value: number;
  previousValue: number | null;
  unit: string;
  dataTypeLabel: string;
  observationDate: string;
  timestampLabel: string;
  sourceName: string;
  sourceUrl: string;
};

type InstitutionItem = {
  id: string;
  institution: string;
  kind: string;
  publishedAt: string;
  headline: string;
  url: string;
  summaryLines: [string, string];
  summaryKind: "ai" | "source";
};

type BriefData = {
  generated_at?: string;
  provider: string;
  ai_generated: boolean;
  sample: boolean;
  text: string;
};

type ApiResult<T> = {
  items?: T[];
  warning?: string;
  status?: string;
  cached?: boolean;
  stale?: boolean;
  fetchedAt?: string | null;
};

const categoryFilters = [
  ["all", "All"],
  ["global-markets", "Global Markets"],
  ["macro", "Macro"],
  ["commodities", "Commodities"],
  ["policy", "Policy"],
  ["geopolitics", "Geopolitics"],
  ["institutions", "Institutions"],
] as const;

const categoryLabels: Record<string, string> = {
  "global-markets": "Global markets",
  macro: "Macro",
  commodities: "Commodities",
  policy: "Policy",
  geopolitics: "Geopolitics",
  institutions: "Institutions",
};

function formatTime(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
        timeZone: "UTC",
      }).format(date) + " UTC";
}

function MacroCards({
  items,
  loading,
}: {
  items: MacroItem[];
  loading: boolean;
}) {
  if (loading) {
    return (
      <div aria-label="Loading macro indicators" className="macro-grid">
        {Array.from({ length: 4 }, (_, index) => (
          <div className="macro-card skeleton" key={index} />
        ))}
      </div>
    );
  }
  if (!items.length) {
    return (
      <div className="empty-panel">
        Official macro observations will appear here when a data source is configured.
      </div>
    );
  }
  return (
    <div className="macro-grid">
      {items.map((item) => (
        <a
          className="macro-card"
          href={item.sourceUrl}
          key={item.id}
          rel="noreferrer"
          target="_blank"
        >
          <span className="eyebrow">{item.dataTypeLabel}</span>
          <strong>{item.indicatorName}</strong>
          <span className="macro-value">
            {item.value.toLocaleString()} <small>{item.unit}</small>
          </span>
          <span className="muted">{item.timestampLabel}</span>
          <span className="macro-source">{item.sourceName} <ArrowUpRight size={14} /></span>
        </a>
      ))}
    </div>
  );
}

export function DashboardClient() {
  const [news, setNews] = useState<NewsItem[]>([]);
  const [macro, setMacro] = useState<MacroItem[]>([]);
  const [institutionItems, setInstitutionItems] = useState<InstitutionItem[]>([]);
  const [brief, setBrief] = useState<BriefData | null>(null);
  const [newsWarning, setNewsWarning] = useState("");
  const [macroWarning, setMacroWarning] = useState("");
  const [institutionWarning, setInstitutionWarning] = useState("");
  const [loadingNews, setLoadingNews] = useState(true);
  const [loadingMacro, setLoadingMacro] = useState(true);
  const [loadingInstitutions, setLoadingInstitutions] = useState(true);
  const [newsCacheState, setNewsCacheState] = useState("");
  const [macroCacheState, setMacroCacheState] = useState("");
  const [category, setCategory] = useState<string>("all");
  const [query, setQuery] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    void Promise.all([
      fetch("/api/news", { signal: controller.signal })
        .then(async (response) => {
          const result = await response.json() as ApiResult<NewsItem>;
          if (!response.ok && !result.warning) {
            throw new Error("News is temporarily unavailable.");
          }
          setNews(result.items ?? []);
          setNewsWarning(result.warning ?? "");
          setNewsCacheState(result.cached ? (result.stale ? "Cached · may be out of date" : "Cached source data") : "");
        })
        .catch((error: unknown) => {
          if (error instanceof DOMException && error.name === "AbortError") return;
          setNewsWarning("News is temporarily unavailable. Please try again later.");
        })
        .finally(() => setLoadingNews(false)),
      fetch("/api/macro", { signal: controller.signal })
        .then(async (response) => {
          const result = await response.json() as ApiResult<MacroItem>;
          if (!response.ok && !result.warning) {
            throw new Error("Macro observations are temporarily unavailable.");
          }
          setMacro(result.items ?? []);
          setMacroWarning(result.warning ?? "");
          setMacroCacheState(result.cached ? (result.stale ? "Cached · may be out of date" : "Cached observations") : "");
        })
        .catch((error: unknown) => {
          if (error instanceof DOMException && error.name === "AbortError") return;
          setMacroWarning("Macro observations are temporarily unavailable.");
        })
        .finally(() => setLoadingMacro(false)),
      fetch("/api/institutions", { signal: controller.signal })
        .then(async (response) => {
          const result = await response.json() as ApiResult<InstitutionItem>;
          setInstitutionItems(result.items ?? []);
          setInstitutionWarning(result.warning ?? "");
        })
        .catch((error: unknown) => {
          if (error instanceof DOMException && error.name === "AbortError") return;
          setInstitutionWarning("Institutional sources are temporarily unavailable.");
        })
        .finally(() => setLoadingInstitutions(false)),
      fetch("/api/brief", { signal: controller.signal })
        .then(async (response) => {
          if (response.status === 404) return;
          if (!response.ok) throw new Error("The saved brief is temporarily unavailable.");
          const result = await response.json() as BriefData;
          if (result.text?.trim()) setBrief(result);
        })
        .catch((error: unknown) => {
          if (error instanceof DOMException && error.name === "AbortError") return;
          console.error("Could not load the saved user brief:", error);
        }),
    ]);
    return () => controller.abort();
  }, []);

  const filteredNews = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return news.filter((item) => {
      const matchesCategory = category === "all" || item.category === category;
      const searchable = `${item.title} ${item.summaryLines.join(" ")} ${item.sourceName} ${item.entityTags.join(" ")}`.toLowerCase();
      return matchesCategory && (!normalizedQuery || searchable.includes(normalizedQuery));
    });
  }, [category, news, query]);

  return (
    <div className="dashboard-page">
      <section className="dashboard-hero">
        <div>
          <span className="eyebrow"><Globe2 size={15} /> MARKET INTELLIGENCE</span>
          <h1>Global &amp; Macro Pulse</h1>
          <p>Source-linked reporting and dated macro observations, without live exchange prices or trade calls.</p>
        </div>
        <div className="hero-status"><span className="status-dot" /> Informational feed</div>
      </section>

      {brief && (
        <section aria-labelledby="brief-heading" className="brief-panel dashboard-section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">HISTORICAL SNAPSHOT</span>
              <h2 id="brief-heading">Saved market brief</h2>
            </div>
            <div className="heading-actions">
              <span className={`summary-badge ${brief.ai_generated ? "ai-badge" : ""}`}>
                {brief.ai_generated ? "AI-Generated Summary" : "User-provided source brief"}
              </span>
              {brief.sample && <span className="summary-badge">Sample</span>}
            </div>
          </div>
          <p className="brief-timestamp">
            Generated at <time dateTime={brief.generated_at}>{brief.generated_at ?? "Timestamp not provided"}</time>
            {brief.provider && ` · ${brief.provider}`}
          </p>
          <ul className="brief-lines">
            {brief.text.split(/\r?\n/).filter(Boolean).map((line, index) => (
              <li key={`${index}-${line}`}>{line.replace(/^[-*•]\s+/, "")}</li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="macro-heading" className="dashboard-section">
        <div className="section-heading">
          <div><span className="eyebrow">DATED DATA</span><h2 id="macro-heading">Macro indicators</h2></div>
          <span className="section-note">{macroCacheState || "Official release / end-of-day only"}</span>
        </div>
        {macroWarning && <p className="inline-notice" role="status">{macroWarning}</p>}
        <MacroCards items={macro} loading={loadingMacro} />
      </section>

      <section aria-labelledby="institution-heading" className="dashboard-section">
        <div className="section-heading">
          <div><span className="eyebrow"><Landmark size={14} /> PUBLIC DISCLOSURES</span><h2 id="institution-heading">Institutional tracker</h2></div>
          <a className="text-link" href="/institutions">All institutional records <ArrowUpRight size={15} /></a>
        </div>
        {institutionWarning && <p className="inline-notice" role="status">{institutionWarning}</p>}
        {loadingInstitutions ? (
          <div aria-label="Loading institutional updates" className="institution-preview-grid">
            {Array.from({ length: 3 }, (_, index) => <div className="preview-card skeleton" key={index} />)}
          </div>
        ) : institutionItems.length ? (
          <div className="institution-preview-grid">
            {institutionItems.slice(0, 3).map((item) => (
              <article className="preview-card" key={item.id}>
                <div className="card-meta">
                  <span className="institution-badge">{item.institution}</span>
                  <span>{item.kind}</span>
                </div>
                <h3>{item.headline}</h3>
                <span className={`summary-badge ${item.summaryKind === "ai" ? "ai-badge" : ""}`}>
                  {item.summaryKind === "ai" ? "AI-Generated Summary" : "Source-based summary"}
                </span>
                <p>{item.summaryLines.join(" ")}</p>
                <div className="preview-footer">
                  <time dateTime={item.publishedAt}>{formatTime(item.publishedAt)}</time>
                  <a href={item.url} rel="noreferrer" target="_blank">Official source <ArrowUpRight size={14} /></a>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-panel">Institutional disclosures and reporting will appear here when the source configuration is available.</div>
        )}
      </section>

      <section aria-labelledby="news-heading" className="dashboard-section news-section">
        <div className="section-heading">
          <div><span className="eyebrow"><Newspaper size={14} /> SOURCE-LINKED</span><h2 id="news-heading">Latest reporting</h2></div>
          <div className="heading-actions">
            {newsCacheState && <span className="section-note">{newsCacheState}</span>}
            <a className="text-link" href="/institutions">Institution tracker <ArrowUpRight size={15} /></a>
          </div>
        </div>
        {newsWarning && <p className="inline-notice" role="status">{newsWarning}</p>}
        <label className="search-field">
          <Search aria-hidden="true" size={18} />
          <span className="sr-only">Search news</span>
          <input
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search headlines, sources, or institutions"
            value={query}
          />
        </label>
        <div aria-label="Filter news by category" className="filter-row">
          {categoryFilters.map(([value, label]) => (
            <button
              aria-pressed={category === value}
              className={`filter-pill${category === value ? " active" : ""}`}
              key={value}
              onClick={() => setCategory(value)}
              type="button"
            >
              {label}
            </button>
          ))}
        </div>

        {loadingNews ? (
          <div aria-label="Loading news" className="news-grid">
            {Array.from({ length: 4 }, (_, index) => <div className="news-card skeleton" key={index} />)}
          </div>
        ) : filteredNews.length ? (
          <div className="news-grid">
            {filteredNews.map((item) => (
              <article className="news-card" key={item.id}>
                <div className="card-meta">
                  <span className="category-badge">{categoryLabels[item.category] ?? item.category}</span>
                  <span>{item.dataTypeLabel}</span>
                </div>
                <h3>{item.title}</h3>
                <div className="summary-block">
                  <span className={`summary-badge ${item.summaryKind === "ai" ? "ai-badge" : ""}`}>
                    {item.summaryKind === "ai" ? "AI-Generated Summary" : "Publisher summary"}
                  </span>
                  <p>{item.summaryLines[0]}</p>
                  <p>{item.summaryLines[1]}</p>
                </div>
                <div className="news-footer">
                  <span><strong>{item.sourceName}</strong><time dateTime={item.publishedAt}>{formatTime(item.publishedAt)}</time></span>
                  <a href={item.sourceUrl} rel="noreferrer" target="_blank">View source <ArrowUpRight size={14} /></a>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-panel">
            <Landmark aria-hidden="true" size={22} />
            <strong>{news.length ? "No matching reporting" : "No news sources configured"}</strong>
            <span>{news.length ? "Try a different search or category." : "Provider data will appear here after server credentials and reuse permissions are configured."}</span>
          </div>
        )}
      </section>
    </div>
  );
}

# SoloxEmpire

Personal-use market analysis dashboard.

## Next.js application foundation

The App Router shell preserves the existing dashboard during the staged migration by serving it under `/legacy/`. The `predev`, `prebuild`, and `prestart` scripts synchronize the existing HTML pages into the ignored `public/legacy/` directory; do not edit the generated copies. The dashboard can still be run with `node server.mjs` as before.

Use Node.js 20.9 or newer, run `npm ci`, then `npm run dev` to open the Next.js app at `http://localhost:3000`. `supabase/schema.sql` defines the initial server-only cache tables and enables row-level security without adding public access policies. Review and apply it deliberately in the intended Supabase project; it is not run automatically.

Copy `.env.local.example` to `.env.local` for local provider configuration. Keep secrets server-side and out of Git. News-provider routes require the corresponding `*_CONTENT_REUSE_ALLOWED=true` flag, and Alpha Vantage EOD routes require `ALPHA_VANTAGE_REDISTRIBUTION_ALLOWED=true`; set these only after confirming the applicable terms. API credentials and provider permissions are not included.

## Macro calendar notes

Use the Forex Factory and Trading Economics links in the Macro Calendar section to review high-impact releases and historical indicator data. Copy event values into the personal event form to compare previous, forecast and actual readings and record your own observed market reaction.

Calendar-provider data is not automatically fetched or scraped. Event notes are stored in this browser's local storage and can be exported as JSON from the Macro Calendar section; they are not sent to a server.

## Market data compliance

SoloxEmpire intentionally does not provide live or real-time NSE, BSE or MCX prices. It does not scrape exchanges,
use broker WebSockets or redistribute personal broker data. Chart data must be End-of-Day or historical and
clearly labeled with source and timestamp. Global and crypto sources may be used only when publicly authorized
or licensed and routed through a server-side proxy. Exchange-price refreshes are disabled; the dashboard uses
dated bundled snapshots. Interactive charts and Quant calculations remain unavailable until an authorized
End-of-Day history provider is configured.

## Institutional & Global Giants Tracker

The tracker uses the server route in `app/api/institutions/route.ts`: Finnhub and Marketaux for relevant headlines,
and SEC EDGAR company submissions for public 13F/13D/13G filing metadata. The server keeps an in-memory cache for
45 minutes; it falls back to stale cached data when an upstream source is unavailable. No provider keys are included
in browser code. SEC filing dates are shown as filed; EDGAR's submissions index does not provide a filing time.

For local Next.js development, copy `.env.local.example` to `.env.local`, configure only the provider credentials
you have permission to use, then run `npm run dev` with Node.js 20.9 or newer. The legacy Node server remains
available at `http://127.0.0.1:4173` via `node server.mjs`. `GEMINI_API_KEY` is optional; without it, summaries
remain source-based and are not labeled as AI-generated. Never commit `.env` or `.env.local`; keep production
credentials in the hosting provider's secret manager. Review `COMPLIANCE.md` and each provider's terms before
adding or changing any data source.

The news and macro proxies are `/api/news` and `/api/macro`. FRED values are labeled Official Release and retain
the observation date; FRED does not supply an exact publication time in this endpoint. Alpha Vantage EOD requests
are disabled unless `ALPHA_VANTAGE_REDISTRIBUTION_ALLOWED=true` is set after confirming the applicable data rights.
No live exchange feed is enabled.

The research journal is stored in browser local storage and is not sent to the server; users can export JSON or CSV.
The installed app shell does not cache API responses or private journal content for offline use.

The macro calendar links to official release schedules and does not fabricate or mirror event dates. The original
standalone dashboard remains available at `/legacy/index.html`; browser-side external data requests are blocked there
so third-party information must use a server-side route with approved terms.

The market brief is served from `/api/brief`, which exposes only allowlisted factual snapshot lines. The raw
`ai-brief.json` source is a local-only input, ignored by Git, and is not part of the public static-file allowlist.

The tracker does not fetch exchange prices. Contact and DMCA notices: Businesswithhiren@gmail.com.

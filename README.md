# SoloxEmpire

Personal-use market analysis dashboard.

## Next.js application foundation

The App Router shell preserves the existing dashboard during the staged migration by serving it under `/legacy/`. The `predev`, `prebuild`, and `prestart` scripts synchronize the existing HTML pages into the ignored `public/legacy/` directory; do not edit the generated copies. The dashboard can still be run with `node server.mjs` as before.

Use Node.js 20.9 or newer, run `npm ci`, then `npm run dev` to open the Next.js app at `http://localhost:3000`. `supabase/schema.sql` defines the initial server-only cache tables and enables row-level security without adding public access policies. Review and apply it deliberately in the intended Supabase project; it is not run automatically.

Copy `.env.local.example` to `.env.local` for local provider configuration. Keep secrets server-side and out of Git. API credentials and provider redistribution permissions are not included; confirm each provider's terms before using any data in a public release.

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

For local use, create `.env` from `.env.example`, add credentials for at least one permitted news provider or a
descriptive `SEC_USER_AGENT`, then run `node server.mjs` with Node.js 26 or newer. The dashboard opens at
`http://127.0.0.1:4173`. `OPENAI_API_KEY` is optional: when configured, it is used only to generate neutral,
two-line summaries of returned headlines and short source descriptions. Without it, the tracker shows a clearly
labeled source-based two-line summary. Never commit `.env`; keep production credentials in the hosting provider's
secret manager. Review `COMPLIANCE.md` before adding or changing any data source.

The market brief is served from `/api/brief`, which exposes only allowlisted factual snapshot lines. The raw
`ai-brief.json` source is a local-only input, ignored by Git, and is not part of the public static-file allowlist.

The tracker does not fetch exchange prices. Contact and DMCA notices: Businesswithhiren@gmail.com.

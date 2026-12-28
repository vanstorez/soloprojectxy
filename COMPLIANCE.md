# SoloxEmpire Compliance Rules

- Do not connect, scrape, display, or redistribute live/real-time prices from NSE, BSE, MCX, or any global exchange, including broker APIs. Indian market data must be End-of-Day, official daily reports, or macro data; global data may only be delayed or End-of-Day and properly authorized. Label every value with source, data type, and timestamp.
- Keep all content informational and educational. Do not produce buy/sell/hold ratings, trade recommendations, target prices, stop-loss levels, entry/exit calls, personalized portfolio advice, or guarantees.
- News integrations may use official APIs or public RSS only. Display headlines, short original factual summaries, publication timestamps, and links to the original source. Never scrape full articles or bypass paywalls.
- Keep the persistent footer disclaimer: “SoloxEmpire is for informational and educational purposes only. Not SEBI-registered financial advice.”
- Maintain Disclaimer, Terms of Service, and Privacy Policy pages. Obtain consent before adding accounts, cookies, or email alerts.
- Keep API keys server-side. Proxy third-party requests through a backend and cache responses to respect provider rate limits and terms.
- Treat regulatory filings and market summaries as public information, not investment advice. Provide source attribution and exact filing dates; do not infer intent from a filing.
- Use official FRED releases for supported macro series and official SEC EDGAR filings for U.S. disclosures. No market-price feed is enabled by the Institutions tracker.
- Contact and DMCA notices: Businesswithhiren@gmail.com.

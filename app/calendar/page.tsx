import { ArrowUpRight, CalendarDays } from "lucide-react";

const officialCalendars = [
  {
    name: "Federal Reserve",
    detail: "FOMC meeting calendars and official announcements",
    url: "https://www.federalreserve.gov/newsevents/calendar.htm",
  },
  {
    name: "European Central Bank",
    detail: "Monetary policy meetings and press conferences",
    url: "https://www.ecb.europa.eu/press/calendars/html/index.en.html",
  },
  {
    name: "U.S. Bureau of Labor Statistics",
    detail: "Official CPI, employment, and producer price release schedule",
    url: "https://www.bls.gov/schedule/news_release/",
  },
  {
    name: "Reserve Bank of India",
    detail: "Official policy statements, notifications, and release portal",
    url: "https://www.rbi.org.in/",
  },
];

export default function CalendarPage() {
  return (
    <div className="dashboard-page">
      <section className="dashboard-hero">
        <div>
          <span className="eyebrow"><CalendarDays size={15} /> OFFICIAL RELEASE CALENDARS</span>
          <h1>Macro calendar</h1>
          <p>Use the issuing institution’s calendar for current event dates and local release times.</p>
        </div>
      </section>
      <p className="inline-notice">
        SoloxEmpire does not currently mirror event schedules. Dates and times are not inferred or generated here;
        follow each official source for updates.
      </p>
      <div className="source-grid">
        {officialCalendars.map((calendar) => (
          <a
            className="source-card"
            href={calendar.url}
            key={calendar.name}
            rel="noreferrer"
            target="_blank"
          >
            <span className="eyebrow">OFFICIAL SOURCE</span>
            <strong>{calendar.name}</strong>
            <span>{calendar.detail}</span>
            <span className="source-card-link">Open calendar <ArrowUpRight size={14} /></span>
          </a>
        ))}
      </div>
    </div>
  );
}

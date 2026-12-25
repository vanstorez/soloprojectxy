import Link from "next/link";

export function FooterDisclaimer() {
  return (
    <footer className="app-footer">
      <p>
        SoloxEmpire is for informational and educational purposes only. Not
        SEBI-registered financial advice.
      </p>
      <nav aria-label="Legal links">
        <Link href="/disclaimer">Disclaimer</Link>
        <Link href="/terms">Terms</Link>
        <Link href="/privacy">Privacy</Link>
      </nav>
      <a href="mailto:Businesswithhiren@gmail.com">
        Copyright and DMCA: Businesswithhiren@gmail.com
      </a>
    </footer>
  );
}

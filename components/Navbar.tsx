import Link from "next/link";

const links = [
  { href: "/", label: "Dashboard" },
  { href: "/institutions", label: "Institutions" },
  { href: "/calendar", label: "Macro calendar" },
  { href: "/journal", label: "Journal" },
  { href: "/legacy/index.html", label: "Classic dashboard" },
];

export function Navbar() {
  return (
    <header className="app-nav">
      <Link aria-label="SoloxEmpire home" className="app-brand" href="/">
        SoloxEmpire
      </Link>
      <nav aria-label="Main navigation" className="app-nav-links">
        {links.map((link) => (
          <Link href={link.href} key={link.href}>
            {link.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}

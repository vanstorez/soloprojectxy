import type { Metadata } from "next";
import { CookieBanner } from "@/components/CookieBanner";
import { FooterDisclaimer } from "@/components/FooterDisclaimer";
import { Navbar } from "@/components/Navbar";
import "./globals.css";

export const metadata: Metadata = {
  applicationName: "SoloxEmpire",
  title: "SoloxEmpire",
  description:
    "Dated market information, macro context, and source-linked institutional disclosures.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <Navbar />
        <main className="app-content">{children}</main>
        <FooterDisclaimer />
        <CookieBanner />
      </body>
    </html>
  );
}

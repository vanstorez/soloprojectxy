import type { Metadata } from "next";
import { CookieBanner } from "@/components/CookieBanner";
import { FooterDisclaimer } from "@/components/FooterDisclaimer";
import { Navbar } from "@/components/Navbar";
import { ServiceWorker } from "@/components/ServiceWorker";
import "./globals.css";

export const metadata: Metadata = {
  applicationName: "SoloxEmpire",
  manifest: "/manifest.webmanifest",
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
        <ServiceWorker />
      </body>
    </html>
  );
}

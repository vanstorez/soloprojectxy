import type { Metadata } from "next";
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
      <body>{children}</body>
    </html>
  );
}

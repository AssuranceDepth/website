import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Assurance Depth — Open SOC 2 Evidence Standard (D1–D4)",
  description:
    "Open, AICPA AT-C 205-grounded rubric (D1–D4) and downloadable tooling that runs inside your own approved AI or agent — zero PDFs ever uploaded to AssuranceDepth.org.",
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

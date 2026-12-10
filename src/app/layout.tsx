import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Assurance Facts — Open SOC 2 Evidence Standard (Depth D1–D4)",
  description:
    "Open, AICPA AT-C 205-grounded Nutrition Label rubric (Depth D1–D4) and downloadable tooling that runs inside your own approved AI or agent — zero PDFs ever uploaded to AssuranceFacts.org.",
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

import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Assurance Depth — Open SOC 2 Evidence Standard (D1–D4)",
  description:
    "Open, AICPA AT-C 205-grounded rubric (D1–D4) and local-first tools for measuring independent verification depth inside SOC 2 reports without uploading NDA PDFs.",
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

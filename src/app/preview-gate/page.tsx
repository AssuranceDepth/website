import { Suspense } from "react";
import { BrandMark } from "@/components/SiteHeader";
import { PreviewGateClient } from "@/components/PreviewGateClient";

export const metadata = {
  title: "Founding Reviewer Preview — Assurance Depth",
  robots: { index: false, follow: false },
};

export default function PreviewGatePage() {
  return (
    <main className="centered-wrap">
      <div className="panel centered-card">
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            marginBottom: 18,
          }}
        >
          <BrandMark />
          <strong>Assurance Depth</strong>
          <span className="version-tag">v0.9 Preview</span>
        </div>

        <div className="eyebrow">PRE-LAUNCH · FOUNDING REVIEWER PREVIEW</div>
        <h1 style={{ fontSize: 22 }}>Enter Reviewer Passcode</h1>
        <p className="subhead" style={{ marginBottom: 18 }}>
          Quiet pre-launch preview for inspecting the v1.0 rubric draft, copying the local
          grading prompt, and testing the NDA-safe benchmark.
        </p>

        <Suspense fallback={<div className="muted small">Loading…</div>}>
          <PreviewGateClient />
        </Suspense>

        <div className="muted small" style={{ marginTop: 18, borderTop: "1px solid var(--border)", paddingTop: 12 }}>
          Need a reviewer passcode? Email{" "}
          <a href="mailto:hello@assurancedepth.org" style={{ textDecoration: "underline" }}>
            <code>hello@assurancedepth.org</code>
          </a>
          .
        </div>
      </div>
    </main>
  );
}

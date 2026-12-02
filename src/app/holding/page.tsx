import { BrandMark } from "@/components/SiteHeader";
import { RUBRIC } from "@/lib/spec";

export const metadata = {
  title: "Assurance Depth — v1.0 in Founding Review",
  description:
    "An open, AICPA AT-C 205-grounded standard for measuring SOC 2 evidence depth (D1–D4). Currently in pre-launch review.",
};

export default function HoldingPage() {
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
          <span className="version-tag">v{RUBRIC.rubric_version}-rc1</span>
        </div>

        <div className="eyebrow">OPEN STANDARD · AICPA AT-C 205</div>
        <h1 style={{ fontSize: 24 }}>
          Measuring SOC 2 evidence depth (<code>D1</code>–<code>D4</code>).
        </h1>
        <p className="subhead" style={{ marginBottom: 16 }}>
          Assurance Depth is currently in quiet pre-launch calibration with an independent
          founding review cohort of CISOs, TPRM leaders, GRC engineers, and assurance
          practitioners.
        </p>

        <div className="callout" style={{ marginTop: 0, marginBottom: 16 }}>
          Interested in reviewing v0.9 before public release? Write{" "}
          <a href="mailto:hello@assurancedepth.org" style={{ textDecoration: "underline" }}>
            <code>hello@assurancedepth.org</code>
          </a>
          .
        </div>

        <div className="muted small" style={{ borderTop: "1px solid var(--border)", paddingTop: 12 }}>
          Rubric <code>CC BY-SA 4.0</code> · Tooling <code>MIT</code> · Initiated by Gimble
        </div>
      </div>
    </main>
  );
}

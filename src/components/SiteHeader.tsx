import Link from "next/link";
import { RUBRIC } from "@/lib/spec";

export function BrandMark() {
  return (
    <svg width="22" height="22" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <rect x="2" y="13" width="3" height="5" rx="1" fill="currentColor" opacity="0.35" />
      <rect x="6.5" y="9.5" width="3" height="8.5" rx="1" fill="currentColor" opacity="0.58" />
      <rect x="11" y="6" width="3" height="12" rx="1" fill="currentColor" opacity="0.82" />
      <rect x="15.5" y="2" width="3" height="16" rx="1" fill="currentColor" />
    </svg>
  );
}

export function SiteHeader({ active }: { active: "home" | "benchmark" }) {
  const isPrelaunch = (process.env.SITE_MODE || "prelaunch").toLowerCase() !== "live";

  return (
    <>
      {isPrelaunch && (
        <div className="preview-banner">
          <div>
            <span className="preview-dot" />
            <strong>Pre-Launch Founding Reviewer Preview</strong> · v0.9 calibration build
          </div>
          <div className="mono muted">preview.assurancedepth.org</div>
        </div>
      )}
      <header className="topbar">
        <Link href="/" className="brand">
          <BrandMark />
          <span>Assurance Depth</span>
          <span className="version-tag">v{RUBRIC.rubric_version}</span>
        </Link>
        <nav className="nav" aria-label="Primary">
          <Link href="/" className={`nav-link${active === "home" ? " active" : ""}`}>
            Overview &amp; Rubric
          </Link>
          <Link
            href="/benchmark"
            className={`nav-link${active === "benchmark" ? " active" : ""}`}
          >
            /benchmark
          </Link>
          <Link href="/#manifesto" className="nav-link">
            Manifesto
          </Link>
          <a
            href={RUBRIC.repository}
            target="_blank"
            rel="noreferrer"
            className="nav-link"
          >
            GitHub ↗
          </a>
        </nav>
      </header>
    </>
  );
}

export function SiteFooter() {
  return (
    <footer className="footer">
      <div>
        <strong>Assurance Depth</strong> · Rubric <code>CC BY-SA 4.0</code> · Tooling{" "}
        <code>MIT</code>
      </div>
      <div>
        Initiated by Gimble · Independent v1.0 review cohort ·{" "}
        <a href="mailto:hello@assurancedepth.org">
          <code>hello@assurancedepth.org</code>
        </a>
      </div>
    </footer>
  );
}

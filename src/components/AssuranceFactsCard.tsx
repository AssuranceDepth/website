"use client";

import { useMemo, useState } from "react";
import { LEVEL_META, RUBRIC, VENDOR_CATEGORY_LABELS } from "@/lib/spec";
import { computeCanonicalDepth, type BenchmarkSubmission, type DimensionsMap } from "@/lib/validate";
import {
  renderAssuranceFactsSvg,
  renderPolarSvg,
  type LabelTheme,
} from "@/lib/render-label";
import type { BenchmarkAggregates, SingleReportBenchmarkView } from "@/lib/stats";

interface AssuranceFactsCardProps {
  submission: BenchmarkSubmission;
  aggregates?: BenchmarkAggregates | null;
  placement?: SingleReportBenchmarkView | null;
  eyebrow?: string;
}

const DIM_LABELS: Record<keyof DimensionsMap, string> = {
  testing_depth: "Testing Depth",
  population_completeness: "Population / IPE",
  bypass_closure: "Bypass Closure",
  scoping_specificity: "Scoping & Arch",
  negative_path_credibility: "Negative-Path",
  governance_grounding: "Governance",
};

export function AssuranceFactsCard({
  submission,
  aggregates = null,
  placement = null,
  eyebrow = "ASSURANCE FACTS LABEL",
}: AssuranceFactsCardProps) {
  const [view, setView] = useState<"label" | "polar">("label");
  const [theme, setTheme] = useState<LabelTheme>("auto");
  const [copied, setCopied] = useState<"svg" | "embed" | null>(null);

  const canon = useMemo(() => computeCanonicalDepth(submission), [submission]);

  const labelSvg = useMemo(
    () =>
      renderAssuranceFactsSvg(submission, {
        theme,
        aggregates,
        placement,
      }),
    [submission, theme, aggregates, placement]
  );

  const polarSvg = useMemo(
    () =>
      renderPolarSvg(submission, {
        theme,
        aggregates,
        placement,
      }),
    [submission, theme, aggregates, placement]
  );

  const activeSvg = view === "label" ? labelSvg : polarSvg;

  const { strongest, weakest } = useMemo(() => {
    let best: keyof DimensionsMap = "testing_depth";
    let worst: keyof DimensionsMap = "population_completeness";
    let bestPct = -1;
    let worstPct = 2;
    for (const d of RUBRIC.dimensions) {
      const ratio = submission.dimensions[d.id] / d.max_points;
      if (ratio > bestPct) {
        bestPct = ratio;
        best = d.id;
      }
      if (ratio < worstPct) {
        worstPct = ratio;
        worst = d.id;
      }
    }
    return { strongest: best, weakest: worst };
  }, [submission]);

  function handleDownloadSvg() {
    const filename =
      view === "label"
        ? `assurance-facts-${canon.level.toLowerCase()}-${submission.total_score}.svg`
        : `assurance-polar-${canon.level.toLowerCase()}-${submission.total_score}.svg`;
    const blob = new Blob([activeSvg], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  async function handleCopy(kind: "svg" | "embed") {
    const text =
      kind === "svg"
        ? activeSvg
        : `<!-- Assurance Facts v${submission.rubric_version} (${canon.level} · ${submission.total_score}/100) -->\n<figure style="margin:0;max-width:420px;">\n${labelSvg}\n</figure>`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(kind);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      // Clipboard API unavailable
    }
  }

  return (
    <div className="viz-card">
      <div className="viz-toolbar">
        <div>
          <div className="eyebrow" style={{ marginBottom: 2 }}>
            {eyebrow}
          </div>
          <div className="muted small">
            Standardized AT-C 205 card ·{" "}
            {aggregates?.overall_unlocked
              ? `Live benchmarks active (n = ${aggregates.total_reports})`
              : "Absolute scores + floor gates (live medians light up at n = 25)"}
          </div>
        </div>
        <div className="viz-controls">
          <div className="seg-group" role="tablist" aria-label="Visualization format">
            <button
              type="button"
              role="tab"
              aria-selected={view === "label"}
              className={`seg-btn ${view === "label" ? "active" : ""}`}
              onClick={() => setView("label")}
            >
              Nutrition Label
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={view === "polar"}
              className={`seg-btn ${view === "polar" ? "active" : ""}`}
              onClick={() => setView("polar")}
            >
              Polar Profile
            </button>
          </div>
          <div className="seg-group" role="group" aria-label="SVG export theme">
            {(["auto", "light", "dark"] as const).map((t) => (
              <button
                key={t}
                type="button"
                className={`seg-btn ${theme === t ? "active" : ""}`}
                onClick={() => setTheme(t)}
              >
                {t[0].toUpperCase() + t.slice(1)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {view === "label" ? (
        <div className="viz-stage">
          <div
            className="viz-svg-wrap"
            dangerouslySetInnerHTML={{ __html: labelSvg }}
          />
        </div>
      ) : (
        <div className="viz-polar-layout">
          <div className="viz-stage" style={{ margin: 0 }}>
            <div
              className="viz-svg-wrap"
              dangerouslySetInnerHTML={{ __html: polarSvg }}
            />
          </div>
          <div className="viz-polar-meta">
            <div className="kv-row">
              <span className="muted">Depth / Total</span>
              <strong className="mono">
                {canon.level} · {submission.total_score}/100
              </strong>
            </div>
            <div className="kv-row">
              <span className="muted">Classification</span>
              <span>{LEVEL_META[canon.level].label}</span>
            </div>
            <div className="kv-row">
              <span className="muted">Category</span>
              <span>
                {VENDOR_CATEGORY_LABELS[submission.vendor_category] ||
                  submission.vendor_category}
              </span>
            </div>
            <div className="kv-row">
              <span className="muted">Strongest Axis</span>
              <strong>{DIM_LABELS[strongest]}</strong>
            </div>
            <div className="kv-row">
              <span className="muted">Weakest Axis</span>
              <strong>{DIM_LABELS[weakest]}</strong>
            </div>
            <div className="kv-row">
              <span className="muted">Floor Gate Cap</span>
              <span className="mono">
                {canon.cappedBy.length > 0 ? canon.cappedBy.join(", ") : "None"}
              </span>
            </div>
            <p className="muted small" style={{ margin: "10px 0 0 0" }}>
              {aggregates?.overall_unlocked
                ? "Dashed inner polygon shows the live market median across all anonymized reports."
                : "Dashed market median overlay unlocks automatically once the founding pool reaches n = 25 reports."}
            </p>
          </div>
        </div>
      )}

      <div className="cta-row" style={{ marginTop: 14, marginBottom: 0 }}>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={handleDownloadSvg}
        >
          Download SVG
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => handleCopy("svg")}
        >
          {copied === "svg" ? "Copied SVG" : "Copy SVG"}
        </button>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => handleCopy("embed")}
        >
          {copied === "embed" ? "Copied Embed HTML" : "Copy Trust Center Embed"}
        </button>
      </div>
    </div>
  );
}

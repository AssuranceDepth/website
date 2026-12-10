"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { renderAssuranceFactsSvg, renderPolarSvg } from "@/lib/render-label";
import type { BenchmarkSubmission } from "@/lib/validate";
import type { BenchmarkAggregates, SingleReportBenchmarkView } from "@/lib/stats";

interface ShowcaseProfile {
  id: string;
  chip: string;
  headline: string;
  summary: string;
  highlights: Array<{ label: string; text: string }>;
  submission: BenchmarkSubmission;
  placement: SingleReportBenchmarkView;
}

const ILLUSTRATIVE_AGGREGATES: BenchmarkAggregates = {
  total_reports: 25,
  overall_unlock_threshold: 25,
  category_unlock_threshold: 15,
  overall_unlocked: true,
  overall_median_score: 54,
  depth_distribution_pct: { D1: 22, D2: 56, D3: 18, D4: 4 },
  dimension_medians: {
    testing_depth: 13,
    population_completeness: 6,
    bypass_closure: 7,
    scoping_specificity: 11,
    negative_path_credibility: 9,
    governance_grounding: 8,
  },
  dimension_p25: {
    testing_depth: 10,
    population_completeness: 3,
    bypass_closure: 5,
    scoping_specificity: 8,
    negative_path_credibility: 6,
    governance_grounding: 6,
  },
  dimension_p75: {
    testing_depth: 17,
    population_completeness: 10,
    bypass_closure: 10,
    scoping_specificity: 13,
    negative_path_credibility: 12,
    governance_grounding: 9,
  },
};

const PROFILES: ShowcaseProfile[] = [
  {
    id: "enterprise",
    chip: "Enterprise · 75 (D2 capped)",
    headline: "Strong technical testing, capped D3 → D2 on IPE",
    summary:
      "Carries an Unqualified Opinion and scores 75/100 overall—yet the hard floor gate immediately surfaces that per-control IPE completeness was only verified on 2/5 core populations.",
    highlights: [
      {
        label: "Hard-floor cap made visible",
        text: "Population / IPE scored 10/20 (amber bar), falling just below the dashed red D3 floor (12/20).",
      },
      {
        label: "Real primary evidence",
        text: "63% of Section 4 controls used primary logs, code/config inspection, or live observation/re-performance.",
      },
      {
        label: "Credible negative path",
        text: "6 documented deviations across 147 tested controls signal active sampling rather than rubber-stamping.",
      },
    ],
    submission: {
      schema: "assurance-facts.benchmark.v1",
      rubric_version: "1.0.0",
      report_type: "soc2_type2",
      observation_window_days: 365,
      criteria_in_scope: ["security", "availability", "confidentiality", "privacy"],
      vendor_category: "productivity_collab",
      depth_level: "D2",
      total_score: 75,
      capped_by: ["population_completeness"],
      dimensions: {
        testing_depth: 19,
        population_completeness: 10,
        bypass_closure: 12,
        scoping_specificity: 13,
        negative_path_credibility: 12,
        governance_grounding: 9,
      },
      procedure_mix: {
        total_tests: 147,
        inquiry_only_pct: 0,
        screenshot_policy_pct: 37,
        primary_log_pct: 35,
        obs_reperform_pct: 28,
        ipe_populations_verified: 2,
        exceptions_count: 6,
      },
    },
    placement: {
      score_percentile_overall: 82,
      dimension_percentiles: {
        testing_depth: 88,
        population_completeness: 72,
        bypass_closure: 86,
        scoping_specificity: 84,
        negative_path_credibility: 82,
        governance_grounding: 90,
      },
      category: "productivity_collab",
      category_sample_size: 15,
      category_unlocked: true,
      category_median_score: 56,
      score_percentile_category: 80,
    },
  },
  {
    id: "paas",
    chip: "Cloud PaaS · 45 (D2)",
    headline: "5/5 criteria on the cover, screenshot-led underneath",
    summary:
      "Also carries an Unqualified Opinion covering all 5 Trust Services Criteria—but the card reveals 70% policy/screenshot reliance, 0% live observation, and 0/5 verified IPE populations.",
    highlights: [
      {
        label: "Polar shape exposes imbalance",
        text: "Strong architectural scoping (87%) masks severe gaps on Population/IPE (10%) and Bypass Closure (40%).",
      },
      {
        label: "Evidence density mismatch",
        text: "180 control rows tested, yet 0% involved live observation or independent re-performance.",
      },
      {
        label: "Actionable vendor follow-up",
        text: "Tells TPRM exactly what to ask before onboarding—instead of approving on cover-letter boilerplate.",
      },
    ],
    submission: {
      schema: "assurance-facts.benchmark.v1",
      rubric_version: "1.0.0",
      report_type: "soc2_type2",
      observation_window_days: 365,
      criteria_in_scope: [
        "security",
        "availability",
        "processing_integrity",
        "confidentiality",
        "privacy",
      ],
      vendor_category: "cloud_infra",
      depth_level: "D2",
      total_score: 45,
      capped_by: [],
      dimensions: {
        testing_depth: 11,
        population_completeness: 2,
        bypass_closure: 6,
        scoping_specificity: 13,
        negative_path_credibility: 7,
        governance_grounding: 6,
      },
      procedure_mix: {
        total_tests: 180,
        inquiry_only_pct: 0,
        screenshot_policy_pct: 70,
        primary_log_pct: 30,
        obs_reperform_pct: 0,
        ipe_populations_verified: 0,
        exceptions_count: 1,
      },
    },
    placement: {
      score_percentile_overall: 31,
      dimension_percentiles: {
        testing_depth: 34,
        population_completeness: 14,
        bypass_closure: 28,
        scoping_specificity: 84,
        negative_path_credibility: 36,
        governance_grounding: 32,
      },
      category: "cloud_infra",
      category_sample_size: 15,
      category_unlocked: true,
      category_median_score: 58,
      score_percentile_category: 26,
    },
  },
  {
    id: "target_d4",
    chip: "Critical Infra · 92 (D4)",
    headline: "Full-population verification across all 6 axes",
    summary:
      "Clears every D4 hard floor (Testing ≥ 20, IPE ≥ 16, Bypass ≥ 12) with 5/5 cross-reconciled populations, 85% primary logs & re-performance, and honest remediated exceptions.",
    highlights: [
      {
        label: "Zero weak links",
        text: "Every dimension sits cleanly above the P75 market band and clears all D3/D4 floor gates.",
      },
      {
        label: "5/5 IPE verified",
        text: "Active users, terminations, production changes, endpoints, and subprocessors independently reconciled.",
      },
      {
        label: "Ready for critical-vendor review",
        text: "Gives security teams defensible evidence for auth, secrets, fintech, or AI infrastructure.",
      },
    ],
    submission: {
      schema: "assurance-facts.benchmark.v1",
      rubric_version: "1.0.0",
      report_type: "soc2_type2",
      observation_window_days: 365,
      criteria_in_scope: ["security", "availability", "confidentiality"],
      vendor_category: "security_identity",
      depth_level: "D4",
      total_score: 92,
      capped_by: [],
      dimensions: {
        testing_depth: 24,
        population_completeness: 18,
        bypass_closure: 14,
        scoping_specificity: 14,
        negative_path_credibility: 13,
        governance_grounding: 9,
      },
      procedure_mix: {
        total_tests: 112,
        inquiry_only_pct: 0,
        screenshot_policy_pct: 15,
        primary_log_pct: 40,
        obs_reperform_pct: 45,
        ipe_populations_verified: 5,
        exceptions_count: 2,
      },
    },
    placement: {
      score_percentile_overall: 98,
      dimension_percentiles: {
        testing_depth: 99,
        population_completeness: 97,
        bypass_closure: 98,
        scoping_specificity: 95,
        negative_path_credibility: 94,
        governance_grounding: 90,
      },
      category: "security_identity",
      category_sample_size: 15,
      category_unlocked: true,
      category_median_score: 62,
      score_percentile_category: 96,
    },
  },
];

const CYCLE_MS = 5500;

export function AssuranceFactsShowcase() {
  const [profileIdx, setProfileIdx] = useState(0);
  const [activeGraphic, setActiveGraphic] = useState<"label" | "polar">("label");
  const [autoPlay, setAutoPlay] = useState(true);
  const [hovered, setHovered] = useState(false);

  const profile = PROFILES[profileIdx];

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) setAutoPlay(false);
  }, []);

  useEffect(() => {
    if (!autoPlay || hovered) return;
    const timer = window.setInterval(() => {
      setActiveGraphic((prev) => (prev === "label" ? "polar" : "label"));
    }, CYCLE_MS);
    return () => window.clearInterval(timer);
  }, [autoPlay, hovered, profileIdx]);

  const labelSvg = useMemo(
    () =>
      renderAssuranceFactsSvg(profile.submission, {
        theme: "auto",
        aggregates: ILLUSTRATIVE_AGGREGATES,
        placement: profile.placement,
        illustrative: true,
      }),
    [profile]
  );

  const polarSvg = useMemo(
    () =>
      renderPolarSvg(profile.submission, {
        theme: "auto",
        aggregates: ILLUSTRATIVE_AGGREGATES,
        placement: profile.placement,
        illustrative: true,
      }),
    [profile]
  );

  function selectGraphic(next: "label" | "polar") {
    setActiveGraphic(next);
    setAutoPlay(false);
  }

  return (
    <section
      className="panel showcase-panel"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <div className="showcase-head">
        <div>
          <div className="eyebrow">ASSURANCE FACTS · STANDARDIZED OUTPUT</div>
          <h2>What you learn in 10 seconds from an Assurance Facts card</h2>
          <p className="subhead" style={{ marginBottom: 0 }}>
            Every graded SOC 2 report renders two complementary views—a scannable{" "}
            <strong>Nutrition Label</strong> (absolute scores, hard floor gates, benchmark
            bands, Section 4 evidence mix) and a <strong>Polar Profile</strong> showing
            balance across all six axes.
          </p>
        </div>
      </div>

      <div className="showcase-controls">
        <div className="showcase-chips" role="tablist" aria-label="Sample anonymized report profiles">
          {PROFILES.map((p, idx) => (
            <button
              key={p.id}
              type="button"
              role="tab"
              aria-selected={profileIdx === idx}
              className={`showcase-chip ${profileIdx === idx ? "active" : ""}`}
              onClick={() => setProfileIdx(idx)}
            >
              {p.chip}
            </button>
          ))}
        </div>

        <div className="showcase-view-bar">
          <div className="seg-group" role="tablist" aria-label="Graphic view">
            <button
              type="button"
              role="tab"
              aria-selected={activeGraphic === "label"}
              className={`seg-btn ${activeGraphic === "label" ? "active" : ""}`}
              onClick={() => selectGraphic("label")}
            >
              Nutrition Label
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeGraphic === "polar"}
              className={`seg-btn ${activeGraphic === "polar" ? "active" : ""}`}
              onClick={() => selectGraphic("polar")}
            >
              Polar Profile
            </button>
          </div>
          <button
            type="button"
            className="btn btn-secondary btn-sm showcase-play-btn"
            aria-label={autoPlay ? "Pause automatic alternation" : "Resume automatic alternation"}
            onClick={() => setAutoPlay((v) => !v)}
          >
            {autoPlay ? "Pause" : "Auto-cycle"}
          </button>
        </div>
      </div>

      <div className="showcase-grid">
        {/* Cross-fading dual graphic stage */}
        <div className="showcase-stage">
          <div className="showcase-stage-bar">
            <span className="mono muted" style={{ fontSize: 11 }}>
              {activeGraphic === "label"
                ? "GRAPHIC 1 / 2 · ASSURANCE FACTS NUTRITION LABEL"
                : "GRAPHIC 2 / 2 · 6-AXIS POLAR PROFILE"}
            </span>
            <span className="showcase-dots" aria-hidden="true">
              <i className={activeGraphic === "label" ? "active" : ""} />
              <i className={activeGraphic === "polar" ? "active" : ""} />
            </span>
          </div>

          <div className="showcase-crossfade">
            <div
              className={`showcase-slide ${activeGraphic === "label" ? "is-active" : ""}`}
              aria-hidden={activeGraphic !== "label"}
            >
              <div
                className="viz-svg-wrap"
                dangerouslySetInnerHTML={{ __html: labelSvg }}
              />
            </div>

            <div
              className={`showcase-slide showcase-slide-polar ${
                activeGraphic === "polar" ? "is-active" : ""
              }`}
              aria-hidden={activeGraphic !== "polar"}
            >
              <div className="showcase-polar-card">
                <div className="showcase-polar-header">
                  <div>
                    <span
                      className={`pill pill-${profile.submission.depth_level.toLowerCase()}`}
                    >
                      {profile.submission.depth_level} · {profile.submission.total_score}/100
                    </span>
                  </div>
                  <span className="mono muted" style={{ fontSize: 11 }}>
                    {profile.placement.score_percentile_overall}th %ile* (P50: 54)
                  </span>
                </div>
                <div
                  className="viz-svg-wrap"
                  dangerouslySetInnerHTML={{ __html: polarSvg }}
                />
                <div className="showcase-polar-legend">
                  <span>
                    <i className="legend-solid" />
                    This Report (% of max)
                  </span>
                  <span>
                    <i className="legend-dashed" />
                    Market Median*
                  </span>
                </div>
                <div className="showcase-polar-footer">
                  <div className="kv-row">
                    <span className="muted">Evidence mix</span>
                    <span className="mono">
                      {profile.submission.procedure_mix.primary_log_pct +
                        profile.submission.procedure_mix.obs_reperform_pct}
                      % primary/obs · {profile.submission.procedure_mix.screenshot_policy_pct}%
                      shot/pol
                    </span>
                  </div>
                  <div className="kv-row">
                    <span className="muted">IPE verified</span>
                    <span className="mono">
                      {profile.submission.procedure_mix.ipe_populations_verified} / 5 populations
                    </span>
                  </div>
                  <div className="kv-row">
                    <span className="muted">Hard-floor cap</span>
                    <span className="mono">
                      {profile.submission.capped_by.length > 0
                        ? profile.submission.capped_by.join(", ")
                        : "None"}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="showcase-progress-track" aria-hidden="true">
            <div
              key={`${activeGraphic}-${profileIdx}-${autoPlay && !hovered ? "run" : "stop"}`}
              className={`showcase-progress-fill ${autoPlay && !hovered ? "is-running" : ""}`}
            />
          </div>
        </div>

        {/* Reading guide & takeaways */}
        <div className="showcase-guide">
          <div className="eyebrow">READING THIS PROFILE</div>
          <h3 style={{ fontSize: 17, marginBottom: 8 }}>{profile.headline}</h3>
          <p className="muted" style={{ fontSize: 13.5, margin: "0 0 16px 0" }}>
            {profile.summary}
          </p>

          <div className="showcase-points">
            {profile.highlights.map((h) => (
              <div className="showcase-point" key={h.label}>
                <strong>{h.label}</strong>
                <span>{h.text}</span>
              </div>
            ))}
          </div>

          <div className="cta-row" style={{ marginTop: 18, marginBottom: 0 }}>
            <Link href="/benchmark" className="btn btn-primary btn-sm">
              Generate Your Card on /benchmark →
            </Link>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() =>
                selectGraphic(activeGraphic === "label" ? "polar" : "label")
              }
            >
              Switch to {activeGraphic === "label" ? "Polar Profile" : "Nutrition Label"}
            </button>
          </div>
        </div>
      </div>

      <p className="muted small" style={{ margin: "14px 0 0 0" }}>
        *Illustrative benchmark bands (<code>P25–P75</code>), medians (<code>P50</code>), and
        percentiles shown above to demonstrate full card density; live industry medians
        populate automatically once the founding pool reaches <code>n = 25</code> anonymized
        reports. Profiles above are strictly anonymized structural archetypes.
      </p>
    </section>
  );
}

"use client";

import { useMemo, useState } from "react";
import {
  LEVEL_META,
  RUBRIC,
  SAMPLE_SUBMISSION,
  VENDOR_CATEGORY_LABELS,
  type DepthLevelCode,
} from "@/lib/spec";
import { validateSubmitEnvelope, type BenchmarkSubmission } from "@/lib/validate";
import type {
  BenchmarkAggregates,
  PortfolioSummaryView,
  SingleReportBenchmarkView,
} from "@/lib/stats";

interface SingleApiResponse {
  ok: true;
  mode: "single_report";
  storage_mode: string;
  verified: {
    depth_level: DepthLevelCode;
    depth_label: string;
    total_score: number;
    capped_by: string[];
    submission: BenchmarkSubmission;
  };
  placement: SingleReportBenchmarkView;
  aggregates: BenchmarkAggregates;
}

interface BatchApiResponse {
  ok: true;
  mode: "portfolio_batch";
  count: number;
  storage_mode: string;
  portfolio: PortfolioSummaryView;
  aggregates: BenchmarkAggregates;
}

type SubmitResponse = SingleApiResponse | BatchApiResponse;

const CLEAN_SAMPLE_TEXT = JSON.stringify(SAMPLE_SUBMISSION, null, 2);

export function BenchmarkClient() {
  const [input, setInput] = useState(CLEAN_SAMPLE_TEXT);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [result, setResult] = useState<SubmitResponse | null>(null);

  // Live fail-closed client-side privacy & schema validation
  const precheck = useMemo(() => {
    const trimmed = input.trim();
    if (!trimmed) {
      return { ok: false as const, error: "Paste an assurance-depth.benchmark.v1 JSON object (or array) above." };
    }
    try {
      const parsed = JSON.parse(trimmed);
      return validateSubmitEnvelope(parsed);
    } catch (err) {
      return {
        ok: false as const,
        error: `Invalid JSON: ${err instanceof Error ? err.message : "parse error"}`,
      };
    }
  }, [input]);

  async function handleSubmit() {
    if (!precheck.ok) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const payload =
        precheck.mode === "single_report"
          ? {
              mode: "single_report",
              count: 1,
              submission: precheck.items[0].submission,
            }
          : {
              mode: "portfolio_batch",
              count: precheck.items.length,
              submissions: precheck.items.map((i) => i.submission),
            };

      const res = await fetch("/api/v1/benchmark/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setSubmitError(data.error || `Submission failed (${res.status}).`);
        return;
      }
      setResult(data as SubmitResponse);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Network error");
    } finally {
      setSubmitting(false);
    }
  }

  function injectLeakTest() {
    const obj = { ...SAMPLE_SUBMISSION, vendor_name: "Acme Corp" };
    setInput(JSON.stringify(obj, null, 2));
    setResult(null);
    setSubmitError(null);
  }

  function resetSample() {
    setInput(CLEAN_SAMPLE_TEXT);
    setResult(null);
    setSubmitError(null);
  }

  return (
    <>
      <section className="panel">
        <div className="eyebrow">GIVE-TO-GET · NDA-SAFE BY CONSTRUCTION</div>
        <h1>Benchmark an Assurance Depth Grade</h1>
        <p className="subhead">
          Paste one <code>assurance-depth.benchmark.v1</code> JSON object (or a JSON array for
          a vendor portfolio) from <code>/grade.md</code> or the local Skill. Anything outside
          the 11 allowlisted metadata fields is blocked fail-closed in your browser and on the
          server.
        </p>

        <textarea
          aria-label="Anonymized benchmark JSON payload"
          className="code-input"
          spellCheck={false}
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            setSubmitError(null);
          }}
        />

        <div className="cta-row" style={{ marginTop: 12, marginBottom: 0 }}>
          <button
            type="button"
            className="btn btn-primary"
            disabled={!precheck.ok || submitting}
            onClick={handleSubmit}
          >
            {submitting
              ? "Submitting anonymized metadata…"
              : "Submit Anonymized Metadata & Unlock Percentiles"}
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={injectLeakTest}
          >
            Test NDA Leak Guard (+ vendor_name)
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={resetSample}
          >
            Reset Clean Sample
          </button>
        </div>

        {precheck.ok ? (
          <div className="status-box status-ok">
            <strong>Privacy &amp; Schema Check Passed:</strong>{" "}
            {precheck.mode === "single_report" ? (
              <>
                1 report · 11/11 allowlisted keys · zero PII/NDA fields · canonical{" "}
                <code>
                  {precheck.items[0].computed_depth_level} (
                  {precheck.items[0].submission.total_score}/100)
                </code>
                .
              </>
            ) : (
              <>
                Portfolio batch of <strong>{precheck.items.length}</strong> reports · all keys
                allowlisted · zero PII/NDA fields.
              </>
            )}
          </div>
        ) : (
          <div className="status-box status-err">
            <strong>Submission Blocked:</strong> {precheck.error}
          </div>
        )}

        {submitError && (
          <div className="status-box status-err">
            <strong>API Error:</strong> {submitError}
          </div>
        )}

        <p className="muted small" style={{ margin: "12px 0 0 0" }}>
          By submitting, you confirm this payload contains only anonymized score metadata.
          Stored in aggregate statistical distributions; cannot be linked back to a vendor or
          CPA firm.
        </p>
      </section>

      {result && result.mode === "single_report" && (
        <section className="panel">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 10,
              marginBottom: 16,
            }}
          >
            <div>
              <span
                className={`pill pill-${result.verified.depth_level.toLowerCase()}`}
              >
                {result.verified.depth_level} · {result.verified.depth_label}
              </span>
              <strong style={{ marginLeft: 10, fontSize: 18 }}>
                {result.verified.total_score} / 100
              </strong>
            </div>
            <div className="mono muted">
              {result.verified.capped_by.length > 0
                ? `capped_by: ${JSON.stringify(result.verified.capped_by)}`
                : "No hard-floor cap applied"}
            </div>
          </div>

          <div style={{ marginBottom: 16 }}>
            <div className="eyebrow">6-DIMENSION SCORECARD</div>
            {RUBRIC.dimensions.map((dim) => {
              const score = result.verified.submission.dimensions[dim.id];
              const pct = Math.round((score / dim.max_points) * 100);
              return (
                <div className="bar-row" key={dim.id}>
                  <span className="bar-label">
                    {dim.name.split(" (")[0]} ({dim.max_points})
                  </span>
                  <div className="bar-track">
                    <div className="bar-fill" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="bar-val">
                    {score}/{dim.max_points}
                  </span>
                </div>
              );
            })}
          </div>

          <div
            style={{
              paddingTop: 14,
              borderTop: "1px solid var(--border)",
              marginBottom: 16,
            }}
          >
            <div className="eyebrow">
              SECTION 4 PROCEDURE MIX ({result.verified.submission.procedure_mix.total_tests}{" "}
              TESTS · {result.verified.submission.procedure_mix.ipe_populations_verified}/5 IPE
              VERIFIED · {result.verified.submission.procedure_mix.exceptions_count} EXCEPTIONS)
            </div>
            <div className="stacked-bar">
              <div
                className="seg-1"
                style={{
                  width: `${result.verified.submission.procedure_mix.inquiry_only_pct}%`,
                }}
              />
              <div
                className="seg-2"
                style={{
                  width: `${result.verified.submission.procedure_mix.screenshot_policy_pct}%`,
                }}
              />
              <div
                className="seg-3"
                style={{
                  width: `${result.verified.submission.procedure_mix.primary_log_pct}%`,
                }}
              />
              <div
                className="seg-4"
                style={{
                  width: `${result.verified.submission.procedure_mix.obs_reperform_pct}%`,
                }}
              />
            </div>
            <div className="legend">
              <span>
                <i className="seg-1" />
                Inquiry {result.verified.submission.procedure_mix.inquiry_only_pct}%
              </span>
              <span>
                <i className="seg-2" />
                Screenshot/Policy{" "}
                {result.verified.submission.procedure_mix.screenshot_policy_pct}%
              </span>
              <span>
                <i className="seg-3" />
                Primary Logs {result.verified.submission.procedure_mix.primary_log_pct}%
              </span>
              <span>
                <i className="seg-4" />
                Obs/Re-perform {result.verified.submission.procedure_mix.obs_reperform_pct}%
              </span>
            </div>
          </div>

          <div className="callout" style={{ marginTop: 0 }}>
            <div className="eyebrow" style={{ marginBottom: 6 }}>
              INDUSTRY BENCHMARK POOL (n = {result.aggregates.total_reports})
            </div>
            {result.aggregates.overall_unlocked ? (
              <div>
                <p style={{ margin: "0 0 8px 0" }}>
                  <strong>
                    {result.placement.score_percentile_overall}th percentile overall
                  </strong>{" "}
                  across <code>n = {result.aggregates.total_reports}</code> anonymized reports
                  (market median: <code>{result.aggregates.overall_median_score}/100</code>).
                </p>
                {result.aggregates.depth_distribution_pct && (
                  <p className="mono muted" style={{ margin: "0 0 8px 0" }}>
                    Market Depth Mix: D1 {result.aggregates.depth_distribution_pct.D1}% · D2{" "}
                    {result.aggregates.depth_distribution_pct.D2}% · D3{" "}
                    {result.aggregates.depth_distribution_pct.D3}% · D4{" "}
                    {result.aggregates.depth_distribution_pct.D4}%
                  </p>
                )}
              </div>
            ) : (
              <p style={{ margin: "0 0 8px 0" }}>
                <strong>Founding Pool Building:</strong> Your anonymized vector is #
                <code>{result.aggregates.total_reports}</code> in the founding dataset. Overall
                live percentiles unlock automatically at{" "}
                <code>n = {result.aggregates.overall_unlock_threshold}</code> reports (we never
                display synthetic benchmark numbers).
              </p>
            )}

            <p className="muted small" style={{ margin: 0 }}>
              Category (
              <strong>
                {VENDOR_CATEGORY_LABELS[result.placement.category] ||
                  result.placement.category}
              </strong>
              ):{" "}
              {result.placement.category_unlocked ? (
                <>
                  <strong>{result.placement.score_percentile_category}th percentile</strong>{" "}
                  (category median <code>{result.placement.category_median_score}/100</code>,{" "}
                  <code>n = {result.placement.category_sample_size}</code>).
                </>
              ) : (
                <>
                  Building category baseline (<code>{result.placement.category_sample_size}</code>
                  /<code>{result.aggregates.category_unlock_threshold}</code> reports required
                  for category percentiles).
                </>
              )}
              {" · "}
              Recommended vendor risk fit:{" "}
              <strong>{LEVEL_META[result.verified.depth_level].riskFit}</strong>.
            </p>
          </div>
        </section>
      )}

      {result && result.mode === "portfolio_batch" && (
        <section className="panel">
          <div className="eyebrow">PORTFOLIO BATCH SUMMARY ({result.count} REPORTS)</div>
          <h2>
            Portfolio Median: <code>{result.portfolio.median_score} / 100</code>
          </h2>
          <p className="subhead">
            Distribution: D4 ({result.portfolio.depth_counts.D4}) · D3 (
            {result.portfolio.depth_counts.D3}) · D2 ({result.portfolio.depth_counts.D2}) · D1 (
            {result.portfolio.depth_counts.D1}). Weakest relative dimension across your vendor
            stack: <code>{result.portfolio.weakest_dimension}</code>.
          </p>
          <div className="callout">
            {result.aggregates.overall_unlocked ? (
              <>
                Live market pool: <code>n = {result.aggregates.total_reports}</code> reports ·
                Industry median <code>{result.aggregates.overall_median_score}/100</code>.
              </>
            ) : (
              <>
                Founding benchmark pool now has{" "}
                <code>{result.aggregates.total_reports}</code>/
                <code>{result.aggregates.overall_unlock_threshold}</code> reports needed to
                unlock overall industry percentiles.
              </>
            )}
          </div>
        </section>
      )}
    </>
  );
}

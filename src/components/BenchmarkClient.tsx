"use client";

import { useMemo, useState } from "react";
import {
  LEVEL_META,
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
import { AssuranceFactsCard } from "@/components/AssuranceFactsCard";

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

export function BenchmarkClient({
  initialAggregates = null,
}: {
  initialAggregates?: BenchmarkAggregates | null;
}) {
  const [input, setInput] = useState(CLEAN_SAMPLE_TEXT);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [result, setResult] = useState<SubmitResponse | null>(null);

  const liveAggregates = result?.aggregates ?? initialAggregates;

  // Live fail-closed client-side privacy & schema validation
  const precheck = useMemo(() => {
    const trimmed = input.trim();
    if (!trimmed) {
      return {
        ok: false as const,
        error: "Paste an assurance-facts.benchmark.v1 JSON object (or array) above.",
      };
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

  const previewSubmission =
    precheck.ok && precheck.mode === "single_report"
      ? precheck.items[0].submission
      : null;

  return (
    <>
      <section className="panel">
        <div className="eyebrow">GIVE-TO-GET · NDA-SAFE BY CONSTRUCTION</div>
        <h1>Benchmark &amp; Visualize an Assurance Facts Grade</h1>
        <p className="subhead">
          Paste one <code>assurance-facts.benchmark.v1</code> JSON object (or a JSON array for
          a vendor portfolio) from <code>/grade.md</code> or the local Skill. Anything outside
          the strictly allowlisted metadata fields is blocked fail-closed in your browser and on
          the server.
        </p>

        <textarea
          aria-label="Anonymized benchmark JSON payload"
          className="code-input"
          spellCheck={false}
          value={input}
          onChange={(e) => {
            setInput(e.target.value);
            setSubmitError(null);
            setResult(null);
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
                1 report · all keys allowlisted · zero PII/NDA fields · canonical{" "}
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

        {!result && previewSubmission && (
          <AssuranceFactsCard
            submission={previewSubmission}
            aggregates={liveAggregates}
            eyebrow="LIVE CARD PREVIEW · ZERO DATA SENT YET"
          />
        )}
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
              marginBottom: 4,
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

          <AssuranceFactsCard
            submission={result.verified.submission}
            aggregates={result.aggregates}
            placement={result.placement}
            eyebrow="VERIFIED ASSURANCE FACTS LABEL"
          />

          <div className="callout" style={{ marginTop: 18 }}>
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

            <p className="muted small" style={{ margin: "0 0 8px 0" }}>
              Recommended vendor risk fit:{" "}
              <strong>{LEVEL_META[result.verified.depth_level].riskFit}</strong>.
            </p>

            <div className="kv-list" style={{ display: "grid", gap: 4 }}>
              {(result.placement.cohorts
                ? [
                    { name: "Category", cohort: result.placement.cohorts.category },
                    ...(result.placement.cohorts.org_size
                      ? [{ name: "Org Size", cohort: result.placement.cohorts.org_size }]
                      : []),
                    { name: "Window Tier", cohort: result.placement.cohorts.window_tier },
                    { name: "Scope Tier", cohort: result.placement.cohorts.scope_tier },
                    ...(result.placement.cohorts.report_year
                      ? [{ name: "Report Year", cohort: result.placement.cohorts.report_year }]
                      : []),
                  ]
                : [
                    {
                      name: "Category",
                      cohort: {
                        key: result.placement.category,
                        label:
                          VENDOR_CATEGORY_LABELS[result.placement.category] ||
                          result.placement.category,
                        sample_size: result.placement.category_sample_size,
                        unlock_threshold: result.aggregates.category_unlock_threshold,
                        unlocked: result.placement.category_unlocked,
                        median_score: result.placement.category_median_score,
                        score_percentile: result.placement.score_percentile_category,
                      },
                    },
                  ]
              ).map(({ name, cohort }) => (
                <div className="muted small" key={`${name}-${cohort.key}`}>
                  {name} (<strong>{cohort.label}</strong>):{" "}
                  {cohort.unlocked ? (
                    <>
                      <strong>{cohort.score_percentile}th percentile</strong> (median{" "}
                      <code>{cohort.median_score}/100</code>, <code>n = {cohort.sample_size}</code>)
                    </>
                  ) : (
                    <>
                      building baseline (<code>{cohort.sample_size}</code>/
                      <code>{cohort.unlock_threshold}</code> reports)
                    </>
                  )}
                </div>
              ))}
            </div>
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

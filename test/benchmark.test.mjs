import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const rubric = JSON.parse(fs.readFileSync(path.join(ROOT, "content/rubric.json"), "utf8"));
const gradeMd = fs.readFileSync(path.join(ROOT, "content/grade.md"), "utf8");

// Dynamically import TS modules natively via Node 24 type stripping
const { validateSubmitEnvelope, computeCanonicalDepth } = await import(
  path.join(ROOT, "src/lib/validate.ts")
);
const {
  computeAggregates,
  computeSinglePlacement,
  computePortfolioSummary,
  OVERALL_UNLOCK_THRESHOLD,
  CATEGORY_UNLOCK_THRESHOLD,
} = await import(path.join(ROOT, "src/lib/stats.ts"));
const { renderAssuranceFactsSvg, renderPolarSvg } = await import(
  path.join(ROOT, "src/lib/render-label.ts")
);

const VALID_SAMPLE = {
  schema: "assurance-facts.benchmark.v1",
  rubric_version: "1.0.0",
  report_type: "soc2_type2",
  observation_window_days: 365,
  criteria_in_scope: ["security", "availability"],
  vendor_category: "devtools_infra",
  depth_level: "D2",
  total_score: 58,
  capped_by: ["population_completeness"],
  dimensions: {
    testing_depth: 14,
    population_completeness: 7,
    bypass_closure: 8,
    scoping_specificity: 11,
    negative_path_credibility: 10,
    governance_grounding: 8,
  },
  procedure_mix: {
    total_tests: 88,
    inquiry_only_pct: 14,
    screenshot_policy_pct: 61,
    primary_log_pct: 19,
    obs_reperform_pct: 6,
    ipe_populations_verified: 1,
    exceptions_count: 0,
  },
};

test("content/rubric.json and content/grade*.md are synced, neutral, and lead with Assurance Facts visual", () => {
  assert.equal(rubric.standard, "Assurance Facts");
  assert.equal(rubric.benchmark_schema, "assurance-facts.benchmark.v1");
  const d1 = rubric.levels.find((l) => l.level === "D1");
  const d3 = rubric.levels.find((l) => l.level === "D3");
  assert.equal(d1.label, "Baseline / Point-in-Time");
  assert.equal(d3.label, "High-Signal");
  assert.match(gradeMd, /D1 — Baseline \/ Point-in-Time/);
  assert.match(gradeMd, /D3 — High-Signal:/);
  assert.match(
    gradeMd,
    /Want me to submit this anonymized JSON to AssuranceFacts\.org to benchmark it\?/,
  );
  assert.ok(
    gradeMd.includes("curl -sSL -X POST https://assurancefacts.org/api/v1/benchmark/submit"),
  );
  assert.match(gradeMd, /Do NOT open a browser/);
  assert.match(gradeMd, /verify auditor/);
  assert.ok(
    gradeMd.includes("https://cpaverify.org") &&
      gradeMd.includes("https://peerreview.aicpa.org/public_file_search.html"),
  );

  for (const file of ["grade.md", "grade-hipaa.md", "grade-pentest.md", "grade-trust-center.md"]) {
    const md = fs.readFileSync(path.join(ROOT, "content", file), "utf8");
    assert.match(
      md,
      /## Required Output Format[\s\S]*?1\. \*\*Assurance Facts Visual \(First in Your Response\):\*\*/,
      `content/${file} must lead Required Output Format with Assurance Facts visual first`,
    );
  }
});

test("validateSubmitEnvelope accepts canonical single_report and bare object", () => {
  const envRes = validateSubmitEnvelope({
    mode: "single_report",
    count: 1,
    submission: VALID_SAMPLE,
  });
  assert.equal(envRes.ok, true);
  assert.equal(envRes.mode, "single_report");
  assert.equal(envRes.items[0].computed_depth_level, "D2");

  const bareRes = validateSubmitEnvelope(VALID_SAMPLE);
  assert.equal(bareRes.ok, true);
  assert.equal(bareRes.items.length, 1);

  // Legacy assurance-depth.benchmark.v1 schema alias remains accepted for backwards compatibility
  const legacySchemaRes = validateSubmitEnvelope({
    ...VALID_SAMPLE,
    schema: "assurance-depth.benchmark.v1",
  });
  assert.equal(legacySchemaRes.ok, true);
  assert.equal(legacySchemaRes.items[0].submission.schema, "assurance-facts.benchmark.v1");

  // Optional cohort fields (org_size_band, report_year) validate and preserve cleanly
  const enrichedRes = validateSubmitEnvelope({
    ...VALID_SAMPLE,
    org_size_band: "1_25",
    report_year: 2025,
  });
  assert.equal(enrichedRes.ok, true);
  assert.equal(enrichedRes.items[0].submission.org_size_band, "1_25");
  assert.equal(enrichedRes.items[0].submission.report_year, 2025);

  // Invalid optional cohort fields fail closed
  assert.equal(
    validateSubmitEnvelope({ ...VALID_SAMPLE, org_size_band: "7_people" }).ok,
    false,
  );
  assert.equal(
    validateSubmitEnvelope({ ...VALID_SAMPLE, report_year: 1995 }).ok,
    false,
  );
});

test("validateSubmitEnvelope blocks NDA leakage fail-closed on unknown keys", () => {
  const leaked = { ...VALID_SAMPLE, vendor_name: "Acme Corp" };
  const res = validateSubmitEnvelope(leaked);
  assert.equal(res.ok, false);
  assert.deepEqual(res.blocked_keys, ["vendor_name"]);

  const leakedProc = {
    ...VALID_SAMPLE,
    procedure_mix: { ...VALID_SAMPLE.procedure_mix, cpa_firm: "BigAudit LLP" },
  };
  const res2 = validateSubmitEnvelope(leakedProc);
  assert.equal(res2.ok, false);
  assert.deepEqual(res2.blocked_keys, ["procedure_mix.cpa_firm"]);
});

test("validateSubmitEnvelope enforces math invariants and hard floor gates", () => {
  // Wrong dimension sum
  const badSum = { ...VALID_SAMPLE, total_score: 60 };
  assert.equal(validateSubmitEnvelope(badSum).ok, false);

  // Wrong procedure_mix percentage sum
  const badPct = {
    ...VALID_SAMPLE,
    procedure_mix: { ...VALID_SAMPLE.procedure_mix, inquiry_only_pct: 20 },
  };
  assert.equal(validateSubmitEnvelope(badPct).ok, false);

  // Claims D3 despite population_completeness = 7 (< 12 floor)
  const overclaimed = {
    ...VALID_SAMPLE,
    depth_level: "D3",
    total_score: 72,
    dimensions: {
      testing_depth: 20,
      population_completeness: 7,
      bypass_closure: 12,
      scoping_specificity: 13,
      negative_path_credibility: 12,
      governance_grounding: 8,
    },
  };
  const res = validateSubmitEnvelope(overclaimed);
  assert.equal(res.ok, false);
  assert.match(res.error, /Hard floor violation/);

  // Same dimensions submitted honestly as D2 passes and records cap
  const honestCapped = { ...overclaimed, depth_level: "D2" };
  const okRes = validateSubmitEnvelope(honestCapped);
  assert.equal(okRes.ok, true);
  assert.deepEqual(okRes.items[0].computed_capped_by, ["population_completeness"]);
});

test("computeCanonicalDepth awards D4 only when all floors are met", () => {
  const d4 = {
    ...VALID_SAMPLE,
    depth_level: "D4",
    total_score: 91,
    capped_by: [],
    dimensions: {
      testing_depth: 23,
      population_completeness: 18,
      bypass_closure: 13,
      scoping_specificity: 14,
      negative_path_credibility: 14,
      governance_grounding: 9,
    },
    procedure_mix: {
      total_tests: 95,
      inquiry_only_pct: 0,
      screenshot_policy_pct: 10,
      primary_log_pct: 40,
      obs_reperform_pct: 50,
      ipe_populations_verified: 5,
      exceptions_count: 1,
    },
  };
  const canon = computeCanonicalDepth(d4);
  assert.equal(canon.level, "D4");
  assert.deepEqual(canon.cappedBy, []);
});

test("cold-start benchmark thresholds stay locked below n=25 / category n=15 and unlock cleanly", () => {
  const smallPool = Array.from({ length: OVERALL_UNLOCK_THRESHOLD - 1 }, () => VALID_SAMPLE);
  const lockedAgg = computeAggregates(smallPool);
  assert.equal(lockedAgg.overall_unlocked, false);
  assert.equal(lockedAgg.overall_median_score, null);
  assert.equal(lockedAgg.dimension_p25, null);
  assert.equal(lockedAgg.dimension_p75, null);

  const unlockedPool = Array.from({ length: OVERALL_UNLOCK_THRESHOLD }, (_, i) => ({
    ...VALID_SAMPLE,
    vendor_category: i < CATEGORY_UNLOCK_THRESHOLD ? "devtools_infra" : "ai_llm",
    org_size_band: i < CATEGORY_UNLOCK_THRESHOLD ? "1_25" : "26_100",
    report_year: i < CATEGORY_UNLOCK_THRESHOLD ? 2025 : 2026,
    observation_window_days: i < CATEGORY_UNLOCK_THRESHOLD ? 365 : 183,
    criteria_in_scope: i < CATEGORY_UNLOCK_THRESHOLD ? ["security", "availability"] : ["security"],
    total_score: 50 + (i % 20),
  }));
  const agg = computeAggregates(unlockedPool);
  assert.equal(agg.overall_unlocked, true);
  assert.equal(agg.total_reports, OVERALL_UNLOCK_THRESHOLD);
  assert.ok(typeof agg.overall_median_score === "number");
  assert.ok(agg.dimension_p25 && typeof agg.dimension_p25.testing_depth === "number");
  assert.ok(agg.dimension_p75 && typeof agg.dimension_p75.testing_depth === "number");

  const devtoolsPlacement = computeSinglePlacement(unlockedPool, {
    ...VALID_SAMPLE,
    org_size_band: "1_25",
    report_year: 2025,
  });
  assert.equal(devtoolsPlacement.category_unlocked, true);
  assert.ok(typeof devtoolsPlacement.score_percentile_overall === "number");
  assert.ok(typeof devtoolsPlacement.score_percentile_category === "number");
  assert.ok(
    devtoolsPlacement.dimension_percentiles &&
      typeof devtoolsPlacement.dimension_percentiles.testing_depth === "number"
  );
  assert.equal(devtoolsPlacement.cohorts?.org_size?.key, "1_25");
  assert.equal(devtoolsPlacement.cohorts?.org_size?.unlocked, true);
  assert.equal(devtoolsPlacement.cohorts?.window_tier?.key, "annual_type2");
  assert.equal(devtoolsPlacement.cohorts?.window_tier?.unlocked, true);
  assert.equal(devtoolsPlacement.cohorts?.scope_tier?.key, "multi_tsc");
  assert.equal(devtoolsPlacement.cohorts?.scope_tier?.unlocked, true);
  assert.equal(devtoolsPlacement.cohorts?.report_year?.key, "2025");
  assert.equal(devtoolsPlacement.cohorts?.report_year?.unlocked, true);

  const aiPlacement = computeSinglePlacement(unlockedPool, {
    ...VALID_SAMPLE,
    vendor_category: "ai_llm",
    org_size_band: "unknown",
    observation_window_days: 183,
    criteria_in_scope: ["security"],
  });
  assert.equal(aiPlacement.category_unlocked, false);
  assert.equal(aiPlacement.score_percentile_category, null);
  assert.equal(aiPlacement.cohorts?.org_size, null);
  assert.equal(aiPlacement.cohorts?.report_year, null);
  assert.equal(aiPlacement.cohorts?.window_tier?.key, "short_type2");
  assert.equal(aiPlacement.cohorts?.window_tier?.sample_size, 10);
  assert.equal(aiPlacement.cohorts?.window_tier?.unlocked, false);
  assert.equal(aiPlacement.cohorts?.scope_tier?.key, "security_only");
  assert.equal(aiPlacement.cohorts?.scope_tier?.sample_size, 10);

  const portfolio = computePortfolioSummary(unlockedPool.slice(0, 5));
  assert.equal(portfolio.count, 5);
  assert.equal(portfolio.weakest_dimension, "population_completeness");
});

test("renderAssuranceFactsSvg and renderPolarSvg render valid SVGs, escape titles, and gate live benchmarks", () => {
  const lockedAgg = computeAggregates([VALID_SAMPLE]);
  const cappedSubmission = {
    ...VALID_SAMPLE,
    total_score: 75,
    depth_level: "D2",
    capped_by: ["population_completeness"],
    dimensions: {
      testing_depth: 19,
      population_completeness: 10,
      bypass_closure: 12,
      scoping_specificity: 13,
      negative_path_credibility: 12,
      governance_grounding: 9,
    },
  };

  const lockedSvg = renderAssuranceFactsSvg(cappedSubmission, {
    theme: "light",
    title: "Acme <Prod> & Co",
    aggregates: lockedAgg,
  });
  assert.match(lockedSvg, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
  assert.match(lockedSvg, /Assurance Facts/);
  assert.match(lockedSvg, /Acme &lt;Prod&gt; &amp; Co/);
  assert.match(lockedSvg, /Capped D3 → D2/);
  assert.match(lockedSvg, /Founding pool: 1\/25 reports/);
  assert.doesNotMatch(lockedSvg, /P25–P75/);

  const unlockedPool = Array.from({ length: OVERALL_UNLOCK_THRESHOLD }, (_, i) => ({
    ...VALID_SAMPLE,
    total_score: 50 + (i % 20),
    dimensions: {
      ...VALID_SAMPLE.dimensions,
      testing_depth: 10 + (i % 10),
    },
  }));
  const unlockedAgg = computeAggregates(unlockedPool);
  const placement = computeSinglePlacement(unlockedPool, cappedSubmission);

  const unlockedSvg = renderAssuranceFactsSvg(cappedSubmission, {
    theme: "dark",
    aggregates: unlockedAgg,
    placement,
  });
  assert.match(unlockedSvg, /P25–P75/);
  assert.match(unlockedSvg, /Median/);
  assert.match(unlockedSvg, /vs\. P50:/);
  assert.doesNotMatch(unlockedSvg, /P25–P75\*/);

  const illustrativeSvg = renderAssuranceFactsSvg(cappedSubmission, {
    theme: "dark",
    aggregates: unlockedAgg,
    placement,
    illustrative: true,
  });
  assert.match(illustrativeSvg, /P25–P75\*/);
  assert.match(illustrativeSvg, /Median\*/);
  assert.match(illustrativeSvg, /%ile\*/);

  const polarLocked = renderPolarSvg(cappedSubmission, { theme: "auto", aggregates: lockedAgg });
  assert.match(polarLocked, /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
  assert.doesNotMatch(polarLocked, /stroke-dasharray="4 3"/);

  const polarUnlocked = renderPolarSvg(cappedSubmission, { theme: "auto", aggregates: unlockedAgg });
  assert.match(polarUnlocked, /stroke-dasharray="4 3"/);
});

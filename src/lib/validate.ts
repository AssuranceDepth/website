import { RUBRIC, type DepthLevelCode } from "./spec.ts";

export interface DimensionsMap {
  testing_depth: number;
  population_completeness: number;
  bypass_closure: number;
  scoping_specificity: number;
  negative_path_credibility: number;
  governance_grounding: number;
}

export interface ProcedureMix {
  total_tests: number;
  inquiry_only_pct: number;
  screenshot_policy_pct: number;
  primary_log_pct: number;
  obs_reperform_pct: number;
  ipe_populations_verified: number;
  exceptions_count: number;
}

export type OrgSizeBand = "1_25" | "26_100" | "101_500" | "500_plus" | "unknown";

export type BenchmarkSchemaId =
  | "assurance-facts.benchmark.v1"
  | "assurance-depth.benchmark.v1";

export interface BenchmarkSubmission {
  schema: BenchmarkSchemaId;
  rubric_version: string;
  report_type: "soc2_type1" | "soc2_type2";
  observation_window_days: number;
  criteria_in_scope: string[];
  vendor_category: string;
  org_size_band?: OrgSizeBand;
  report_year?: number;
  depth_level: DepthLevelCode;
  total_score: number;
  capped_by: string[];
  dimensions: DimensionsMap;
  procedure_mix: ProcedureMix;
}

export interface ValidatedSubmission {
  submission: BenchmarkSubmission;
  computed_depth_level: DepthLevelCode;
  computed_label: string;
  computed_capped_by: string[];
}

export interface ValidationResult {
  ok: true;
  mode: "single_report" | "portfolio_batch";
  items: ValidatedSubmission[];
}

export interface ValidationFailure {
  ok: false;
  error: string;
  blocked_keys?: string[];
  index?: number;
}

const REQUIRED_TOP_KEYS = new Set(RUBRIC.benchmark_submission_allowed_keys);
const OPTIONAL_TOP_KEYS = new Set(RUBRIC.benchmark_submission_optional_keys ?? []);
const ALLOWED_TOP_KEYS = new Set([...REQUIRED_TOP_KEYS, ...OPTIONAL_TOP_KEYS]);
const ALLOWED_PROC_KEYS = new Set(RUBRIC.procedure_mix_allowed_keys);
const ALLOWED_DIM_KEYS = new Set<string>(RUBRIC.dimensions.map((d) => d.id));
const DIM_MAX: Record<string, number> = Object.fromEntries(
  RUBRIC.dimensions.map((d) => [d.id, d.max_points])
);
const ALLOWED_CATEGORIES = new Set(RUBRIC.vendor_categories);
const ALLOWED_ORG_SIZE_BANDS = new Set(
  RUBRIC.org_size_bands ?? ["1_25", "26_100", "101_500", "500_plus", "unknown"]
);
const ACCEPTED_SCHEMAS = new Set<string>([
  RUBRIC.benchmark_schema,
  ...(RUBRIC.benchmark_schema_aliases ?? []),
]);
const ALLOWED_CRITERIA = new Set(RUBRIC.allowed_criteria);
const ALLOWED_LEVELS = new Set<DepthLevelCode>(["D1", "D2", "D3", "D4"]);
const ALLOWED_CAP_TOKENS = new Set([
  "type1_only",
  "cc6_cc8_inquiry_or_screenshot_only",
  "testing_depth",
  "population_completeness",
  "bypass_closure",
  "scoping_specificity",
  "negative_path_credibility",
  "governance_grounding",
]);

const MAX_BATCH_SIZE = 250;

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function isIntInRange(v: unknown, min: number, max: number): v is number {
  return typeof v === "number" && Number.isInteger(v) && v >= min && v <= max;
}

export function computeCanonicalDepth(sub: BenchmarkSubmission): {
  level: DepthLevelCode;
  label: string;
  cappedBy: string[];
} {
  const isType1 = sub.report_type === "soc2_type1";
  const inquiryOrShotOnly =
    sub.capped_by.includes("cc6_cc8_inquiry_or_screenshot_only") ||
    (sub.procedure_mix.primary_log_pct === 0 &&
      sub.procedure_mix.obs_reperform_pct === 0 &&
      sub.procedure_mix.total_tests > 0);

  const activeFlags = new Set<string>();
  if (isType1) activeFlags.add("type1_only");
  if (inquiryOrShotOnly) activeFlags.add("cc6_cc8_inquiry_or_screenshot_only");

  // Natural level from total_score alone (before floor gates)
  const scoreLevel =
    sub.total_score >= 85
      ? "D4"
      : sub.total_score >= 70
      ? "D3"
      : sub.total_score >= 45
      ? "D2"
      : "D1";

  const caps = new Set<string>();
  let earned: DepthLevelCode = "D1";
  let earnedLabel = "Baseline / Point-in-Time";

  for (const lvl of RUBRIC.levels) {
    if (sub.total_score < lvl.min_score) continue;

    const failedReasons: string[] = [];
    if (lvl.requires_type2 && isType1) failedReasons.push("type1_only");
    for (const f of lvl.disallowed_flags) {
      if (activeFlags.has(f) && !failedReasons.includes(f)) {
        failedReasons.push(f);
      }
    }
    for (const [dimId, minVal] of Object.entries(lvl.min_dimensions)) {
      const actual = sub.dimensions[dimId as keyof DimensionsMap];
      if (actual < minVal) failedReasons.push(dimId);
    }

    if (failedReasons.length === 0) {
      earned = lvl.level;
      earnedLabel = lvl.label;
      break;
    } else if (lvl.level === scoreLevel || Number(lvl.level[1]) <= Number(scoreLevel[1])) {
      for (const r of failedReasons) caps.add(r);
    }
  }

  return {
    level: earned,
    label: earnedLabel,
    cappedBy: earned === scoreLevel ? [] : Array.from(caps),
  };
}

export function validateSingleSubmission(
  raw: unknown,
  index?: number
): { ok: true; value: ValidatedSubmission } | ValidationFailure {
  if (!isPlainObject(raw)) {
    return { ok: false, error: "Submission must be a JSON object.", index };
  }

  // 1. Fail-closed top-level key allowlist (NDA leak guard)
  const unknownTop = Object.keys(raw).filter((k) => !ALLOWED_TOP_KEYS.has(k));
  if (unknownTop.length > 0) {
    return {
      ok: false,
      error: `Blocked unrecognized field(s): ${unknownTop.join(", ")}. Only the allowlisted metadata fields are accepted so no NDA data can be submitted.`,
      blocked_keys: unknownTop,
      index,
    };
  }
  const missingTop = RUBRIC.benchmark_submission_allowed_keys.filter((k) => !(k in raw));
  if (missingTop.length > 0) {
    return {
      ok: false,
      error: `Missing required field(s): ${missingTop.join(", ")}.`,
      index,
    };
  }

  // 2. Schema, version, report type
  if (typeof raw.schema !== "string" || !ACCEPTED_SCHEMAS.has(raw.schema)) {
    return {
      ok: false,
      error: `Invalid schema. Expected "${RUBRIC.benchmark_schema}".`,
      index,
    };
  }
  if (raw.rubric_version !== RUBRIC.rubric_version) {
    return {
      ok: false,
      error: `Unsupported rubric_version "${String(raw.rubric_version)}". Expected "${RUBRIC.rubric_version}".`,
      index,
    };
  }
  if (raw.report_type !== "soc2_type1" && raw.report_type !== "soc2_type2") {
    return {
      ok: false,
      error: 'report_type must be "soc2_type1" or "soc2_type2".',
      index,
    };
  }
  if (!isIntInRange(raw.observation_window_days, 0, 1095)) {
    return {
      ok: false,
      error: "observation_window_days must be an integer between 0 and 1095.",
      index,
    };
  }

  // 3. criteria_in_scope & vendor_category
  if (!Array.isArray(raw.criteria_in_scope) || raw.criteria_in_scope.length === 0) {
    return { ok: false, error: "criteria_in_scope must be a non-empty array.", index };
  }
  const dedupCriteria: string[] = [];
  for (const c of raw.criteria_in_scope) {
    if (typeof c !== "string" || !ALLOWED_CRITERIA.has(c)) {
      return {
        ok: false,
        error: `Invalid criterion "${String(c)}". Allowed: ${RUBRIC.allowed_criteria.join(", ")}.`,
        index,
      };
    }
    if (!dedupCriteria.includes(c)) dedupCriteria.push(c);
  }

  if (typeof raw.vendor_category !== "string" || !ALLOWED_CATEGORIES.has(raw.vendor_category)) {
    return {
      ok: false,
      error: `Invalid vendor_category "${String(raw.vendor_category)}".`,
      index,
    };
  }

  let orgSizeBand: OrgSizeBand | undefined;
  if ("org_size_band" in raw && raw.org_size_band !== undefined) {
    if (typeof raw.org_size_band !== "string" || !ALLOWED_ORG_SIZE_BANDS.has(raw.org_size_band)) {
      return {
        ok: false,
        error: `Invalid org_size_band "${String(raw.org_size_band)}". Allowed: ${Array.from(ALLOWED_ORG_SIZE_BANDS).join(", ")}.`,
        index,
      };
    }
    orgSizeBand = raw.org_size_band as OrgSizeBand;
  }

  let reportYear: number | undefined;
  if ("report_year" in raw && raw.report_year !== undefined) {
    if (!isIntInRange(raw.report_year, 2018, 2035)) {
      return {
        ok: false,
        error: "report_year must be an integer between 2018 and 2035.",
        index,
      };
    }
    reportYear = raw.report_year;
  }

  if (typeof raw.depth_level !== "string" || !ALLOWED_LEVELS.has(raw.depth_level as DepthLevelCode)) {
    return { ok: false, error: 'depth_level must be "D1", "D2", "D3", or "D4".', index };
  }

  if (!isIntInRange(raw.total_score, 0, RUBRIC.max_score)) {
    return {
      ok: false,
      error: `total_score must be an integer between 0 and ${RUBRIC.max_score}.`,
      index,
    };
  }

  if (!Array.isArray(raw.capped_by)) {
    return { ok: false, error: "capped_by must be an array of floor-gate tokens.", index };
  }
  const cappedBy: string[] = [];
  for (const token of raw.capped_by) {
    if (typeof token !== "string" || !ALLOWED_CAP_TOKENS.has(token)) {
      return {
        ok: false,
        error: `Invalid capped_by token "${String(token)}".`,
        index,
      };
    }
    if (!cappedBy.includes(token)) cappedBy.push(token);
  }

  // 4. dimensions (strict key allowlist + bounds + sum check)
  if (!isPlainObject(raw.dimensions)) {
    return { ok: false, error: "dimensions must be an object.", index };
  }
  const unknownDim = Object.keys(raw.dimensions).filter((k) => !ALLOWED_DIM_KEYS.has(k));
  if (unknownDim.length > 0) {
    return {
      ok: false,
      error: `Blocked unrecognized field(s) in dimensions: ${unknownDim.join(", ")}.`,
      blocked_keys: unknownDim.map((k) => `dimensions.${k}`),
      index,
    };
  }
  let dimSum = 0;
  for (const dim of RUBRIC.dimensions) {
    const val = raw.dimensions[dim.id];
    if (!isIntInRange(val, 0, DIM_MAX[dim.id])) {
      return {
        ok: false,
        error: `dimensions.${dim.id} must be an integer between 0 and ${DIM_MAX[dim.id]}.`,
        index,
      };
    }
    dimSum += val;
  }
  if (dimSum !== raw.total_score) {
    return {
      ok: false,
      error: `total_score (${raw.total_score}) does not equal the sum of dimensions (${dimSum}).`,
      index,
    };
  }

  // 5. procedure_mix (strict key allowlist + 100% invariant)
  if (!isPlainObject(raw.procedure_mix)) {
    return { ok: false, error: "procedure_mix must be an object.", index };
  }
  const unknownProc = Object.keys(raw.procedure_mix).filter((k) => !ALLOWED_PROC_KEYS.has(k));
  if (unknownProc.length > 0) {
    return {
      ok: false,
      error: `Blocked unrecognized field(s) in procedure_mix: ${unknownProc.join(", ")}.`,
      blocked_keys: unknownProc.map((k) => `procedure_mix.${k}`),
      index,
    };
  }
  const pm = raw.procedure_mix;
  if (!isIntInRange(pm.total_tests, 0, 5000)) {
    return { ok: false, error: "procedure_mix.total_tests must be an integer (0–5000).", index };
  }
  for (const k of [
    "inquiry_only_pct",
    "screenshot_policy_pct",
    "primary_log_pct",
    "obs_reperform_pct",
  ] as const) {
    if (!isIntInRange(pm[k], 0, 100)) {
      return { ok: false, error: `procedure_mix.${k} must be an integer (0–100).`, index };
    }
  }
  const pctSum =
    (pm.inquiry_only_pct as number) +
    (pm.screenshot_policy_pct as number) +
    (pm.primary_log_pct as number) +
    (pm.obs_reperform_pct as number);
  if (pm.total_tests > 0 && pctSum !== 100) {
    return {
      ok: false,
      error: `procedure_mix percentages must sum to 100 (got ${pctSum}).`,
      index,
    };
  }
  if (!isIntInRange(pm.ipe_populations_verified, 0, 5)) {
    return {
      ok: false,
      error: "procedure_mix.ipe_populations_verified must be an integer (0–5).",
      index,
    };
  }
  if (!isIntInRange(pm.exceptions_count, 0, 5000)) {
    return {
      ok: false,
      error: "procedure_mix.exceptions_count must be an integer (0–5000).",
      index,
    };
  }

  const normalized: BenchmarkSubmission = {
    schema: "assurance-facts.benchmark.v1",
    rubric_version: RUBRIC.rubric_version,
    report_type: raw.report_type,
    observation_window_days: raw.observation_window_days,
    criteria_in_scope: dedupCriteria,
    vendor_category: raw.vendor_category,
    ...(orgSizeBand !== undefined ? { org_size_band: orgSizeBand } : {}),
    ...(reportYear !== undefined ? { report_year: reportYear } : {}),
    depth_level: raw.depth_level as DepthLevelCode,
    total_score: raw.total_score,
    capped_by: cappedBy,
    dimensions: {
      testing_depth: raw.dimensions.testing_depth as number,
      population_completeness: raw.dimensions.population_completeness as number,
      bypass_closure: raw.dimensions.bypass_closure as number,
      scoping_specificity: raw.dimensions.scoping_specificity as number,
      negative_path_credibility: raw.dimensions.negative_path_credibility as number,
      governance_grounding: raw.dimensions.governance_grounding as number,
    },
    procedure_mix: {
      total_tests: pm.total_tests as number,
      inquiry_only_pct: pm.inquiry_only_pct as number,
      screenshot_policy_pct: pm.screenshot_policy_pct as number,
      primary_log_pct: pm.primary_log_pct as number,
      obs_reperform_pct: pm.obs_reperform_pct as number,
      ipe_populations_verified: pm.ipe_populations_verified as number,
      exceptions_count: pm.exceptions_count as number,
    },
  };

  const canonical = computeCanonicalDepth(normalized);
  if (Number(normalized.depth_level[1]) > Number(canonical.level[1])) {
    return {
      ok: false,
      error: `Hard floor violation: submitted depth_level "${normalized.depth_level}" exceeds maximum allowed level "${canonical.level}" (capped by: ${canonical.cappedBy.join(", ") || "score range"}).`,
      index,
    };
  }

  return {
    ok: true,
    value: {
      submission: {
        ...normalized,
        depth_level: canonical.level,
        capped_by: canonical.cappedBy,
      },
      computed_depth_level: canonical.level,
      computed_label: canonical.label,
      computed_capped_by: canonical.cappedBy,
    },
  };
}

export function validateSubmitEnvelope(body: unknown): ValidationResult | ValidationFailure {
  // Accept canonical CLI envelope:
  //   { mode: "single_report", count: 1, submission }
  //   { mode: "portfolio_batch", count, submissions }
  // Also accept direct single object or direct array (for paste-to-benchmark UX).
  if (Array.isArray(body)) {
    if (body.length === 0) {
      return { ok: false, error: "Batch array cannot be empty." };
    }
    if (body.length > MAX_BATCH_SIZE) {
      return { ok: false, error: `Maximum ${MAX_BATCH_SIZE} reports per batch.` };
    }
    const items: ValidatedSubmission[] = [];
    for (let i = 0; i < body.length; i++) {
      const res = validateSingleSubmission(body[i], i);
      if (!res.ok) return res;
      items.push(res.value);
    }
    return {
      ok: true,
      mode: items.length === 1 ? "single_report" : "portfolio_batch",
      items,
    };
  }

  if (!isPlainObject(body)) {
    return { ok: false, error: "Request body must be a JSON object or array." };
  }

  if (body.mode === "single_report") {
    const unknownEnv = Object.keys(body).filter(
      (k) => k !== "mode" && k !== "count" && k !== "submission"
    );
    if (unknownEnv.length > 0) {
      return {
        ok: false,
        error: `Blocked unrecognized envelope field(s): ${unknownEnv.join(", ")}.`,
        blocked_keys: unknownEnv,
      };
    }
    const res = validateSingleSubmission(body.submission, 0);
    if (!res.ok) return res;
    return { ok: true, mode: "single_report", items: [res.value] };
  }

  if (body.mode === "portfolio_batch") {
    const unknownEnv = Object.keys(body).filter(
      (k) => k !== "mode" && k !== "count" && k !== "submissions"
    );
    if (unknownEnv.length > 0) {
      return {
        ok: false,
        error: `Blocked unrecognized envelope field(s): ${unknownEnv.join(", ")}.`,
        blocked_keys: unknownEnv,
      };
    }
    if (!Array.isArray(body.submissions) || body.submissions.length === 0) {
      return { ok: false, error: "portfolio_batch requires a non-empty submissions array." };
    }
    if (body.submissions.length > MAX_BATCH_SIZE) {
      return { ok: false, error: `Maximum ${MAX_BATCH_SIZE} reports per batch.` };
    }
    const items: ValidatedSubmission[] = [];
    for (let i = 0; i < body.submissions.length; i++) {
      const res = validateSingleSubmission(body.submissions[i], i);
      if (!res.ok) return res;
      items.push(res.value);
    }
    return { ok: true, mode: "portfolio_batch", items };
  }

  // Bare single submission object
  const res = validateSingleSubmission(body, 0);
  if (!res.ok) return res;
  return { ok: true, mode: "single_report", items: [res.value] };
}

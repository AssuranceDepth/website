import rubricData from "../../content/rubric.json" with { type: "json" };

export type DepthLevelCode = "D1" | "D2" | "D3" | "D4";

export interface ScoringAnchor {
  range: [number, number];
  label: string;
}

export interface RubricDimension {
  id:
    | "testing_depth"
    | "population_completeness"
    | "bypass_closure"
    | "scoping_specificity"
    | "negative_path_credibility"
    | "governance_grounding";
  name: string;
  max_points: number;
  primary_section: string;
  summary: string;
  populations?: string[];
  checks?: string[];
  scoring_anchors: ScoringAnchor[];
}

export interface RubricLevel {
  level: DepthLevelCode;
  label: string;
  min_score: number;
  requires_type2: boolean;
  min_dimensions: Record<string, number>;
  disallowed_flags: string[];
}

export interface RubricSpec {
  standard: string;
  rubric_version: string;
  benchmark_schema: string;
  benchmark_schema_aliases?: string[];
  website: string;
  repository: string;
  authority_basis: string;
  max_score: number;
  dimensions: RubricDimension[];
  levels: RubricLevel[];
  vendor_categories: string[];
  org_size_bands: string[];
  allowed_criteria: string[];
  benchmark_submission_allowed_keys: string[];
  benchmark_submission_optional_keys: string[];
  procedure_mix_allowed_keys: string[];
}

export const RUBRIC: RubricSpec = rubricData as RubricSpec;

export const LEVEL_META: Record<
  DepthLevelCode,
  {
    label: string;
    riskFit: string;
    riskExamples: string;
    pointsSummary: string;
    floorsSummary: string;
  }
> = {
  D4: {
    label: "Verifiable / Full-Population",
    riskFit: "Critical Infrastructure",
    riskExamples: "Auth, secrets, identity, fintech, AI platforms",
    pointsSummary: "85–100",
    floorsSummary: "Type II · Testing ≥ 20 · IPE ≥ 16 · Bypass ≥ 12",
  },
  D3: {
    label: "High-Signal",
    riskFit: "High-Sensitivity Vendors",
    riskExamples: "PII processors, production data & core engineering SaaS",
    pointsSummary: "70–84",
    floorsSummary: "Type II · Testing ≥ 15 · IPE ≥ 12 (no special software needed)",
  },
  D2: {
    label: "Standard Sampled",
    riskFit: "Standard B2B SaaS",
    riskExamples: "Routine operational software with bounded blast radius",
    pointsSummary: "45–69",
    floorsSummary: "Type II · CC6/CC8 not Inquiry/Screenshot-only",
  },
  D1: {
    label: "Baseline / Point-in-Time",
    riskFit: "Low-Risk / Non-Sensitive",
    riskExamples: "Marketing, public-data, or non-production tooling",
    pointsSummary: "0–44",
    floorsSummary: "Or Type I only · or CC6/CC8 Inquiry/Screenshot-only",
  },
};

export const VENDOR_CATEGORY_LABELS: Record<string, string> = {
  ai_llm: "AI / LLM",
  cloud_infra: "Cloud Infrastructure",
  crm_sales: "CRM & Sales",
  data_analytics: "Data & Analytics",
  devtools_infra: "DevTools & Infra",
  fintech_payments: "Fintech & Payments",
  healthtech: "Healthtech",
  hr_payroll: "HR & Payroll",
  productivity_collab: "Productivity & Collab",
  security_identity: "Security & Identity",
  support_ops: "Support & Ops",
  other: "Other",
};

export const ORG_SIZE_BAND_LABELS: Record<string, string> = {
  "1_25": "1–25 employees",
  "26_100": "26–100 employees",
  "101_500": "101–500 employees",
  "500_plus": "500+ employees",
  unknown: "Undisclosed size",
};

export const WINDOW_TIER_LABELS: Record<string, string> = {
  type1: "SOC 2 Type I (Point-in-Time)",
  short_type2: "Short Type II (< 300d)",
  annual_type2: "Annual Type II (≥ 300d)",
};

export const SCOPE_TIER_LABELS: Record<string, string> = {
  security_only: "Security Only (1 TSC)",
  multi_tsc: "Multi-Criteria (2+ TSC)",
};

export const SAMPLE_SUBMISSION = {
  schema: "assurance-facts.benchmark.v1",
  rubric_version: "1.0.0",
  report_type: "soc2_type2",
  observation_window_days: 365,
  criteria_in_scope: ["security", "availability"],
  vendor_category: "devtools_infra",
  org_size_band: "26_100",
  report_year: 2025,
  depth_level: "D2",
  total_score: 58,
  capped_by: [],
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

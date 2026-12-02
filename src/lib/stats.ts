import type { DepthLevelCode } from "./spec.ts";
import type { BenchmarkSubmission, DimensionsMap } from "./validate.ts";

export const OVERALL_UNLOCK_THRESHOLD = 25;
export const CATEGORY_UNLOCK_THRESHOLD = 15;

export interface DepthDistribution {
  D1: number;
  D2: number;
  D3: number;
  D4: number;
}

export interface BenchmarkAggregates {
  total_reports: number;
  overall_unlock_threshold: number;
  category_unlock_threshold: number;
  overall_unlocked: boolean;
  overall_median_score: number | null;
  depth_distribution_pct: DepthDistribution | null;
  dimension_medians: DimensionsMap | null;
}

export interface SingleReportBenchmarkView {
  score_percentile_overall: number | null;
  category: string;
  category_sample_size: number;
  category_unlocked: boolean;
  category_median_score: number | null;
  score_percentile_category: number | null;
}

export interface PortfolioSummaryView {
  count: number;
  median_score: number;
  depth_counts: DepthDistribution;
  weakest_dimension: keyof DimensionsMap;
  dimension_medians: DimensionsMap;
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) return sorted[mid];
  return Math.round(((sorted[mid - 1] + sorted[mid]) / 2) * 10) / 10;
}

function percentileRank(values: number[], target: number): number {
  if (values.length === 0) return 0;
  let below = 0;
  let equal = 0;
  for (const v of values) {
    if (v < target) below++;
    else if (v === target) equal++;
  }
  return Math.round(((below + 0.5 * equal) / values.length) * 100);
}

function computeDimensionMedians(items: BenchmarkSubmission[]): DimensionsMap {
  return {
    testing_depth: median(items.map((i) => i.dimensions.testing_depth)),
    population_completeness: median(items.map((i) => i.dimensions.population_completeness)),
    bypass_closure: median(items.map((i) => i.dimensions.bypass_closure)),
    scoping_specificity: median(items.map((i) => i.dimensions.scoping_specificity)),
    negative_path_credibility: median(items.map((i) => i.dimensions.negative_path_credibility)),
    governance_grounding: median(items.map((i) => i.dimensions.governance_grounding)),
  };
}

export function computeAggregates(pool: BenchmarkSubmission[]): BenchmarkAggregates {
  const n = pool.length;
  const unlocked = n >= OVERALL_UNLOCK_THRESHOLD;

  if (!unlocked) {
    return {
      total_reports: n,
      overall_unlock_threshold: OVERALL_UNLOCK_THRESHOLD,
      category_unlock_threshold: CATEGORY_UNLOCK_THRESHOLD,
      overall_unlocked: false,
      overall_median_score: null,
      depth_distribution_pct: null,
      dimension_medians: null,
    };
  }

  const counts: Record<DepthLevelCode, number> = { D1: 0, D2: 0, D3: 0, D4: 0 };
  for (const item of pool) {
    counts[item.depth_level]++;
  }

  return {
    total_reports: n,
    overall_unlock_threshold: OVERALL_UNLOCK_THRESHOLD,
    category_unlock_threshold: CATEGORY_UNLOCK_THRESHOLD,
    overall_unlocked: true,
    overall_median_score: median(pool.map((p) => p.total_score)),
    depth_distribution_pct: {
      D1: Math.round((counts.D1 / n) * 100),
      D2: Math.round((counts.D2 / n) * 100),
      D3: Math.round((counts.D3 / n) * 100),
      D4: Math.round((counts.D4 / n) * 100),
    },
    dimension_medians: computeDimensionMedians(pool),
  };
}

export function computeSinglePlacement(
  pool: BenchmarkSubmission[],
  target: BenchmarkSubmission
): SingleReportBenchmarkView {
  const overallUnlocked = pool.length >= OVERALL_UNLOCK_THRESHOLD;
  const catItems = pool.filter((p) => p.vendor_category === target.vendor_category);
  const catUnlocked = catItems.length >= CATEGORY_UNLOCK_THRESHOLD;

  return {
    score_percentile_overall: overallUnlocked
      ? percentileRank(
          pool.map((p) => p.total_score),
          target.total_score
        )
      : null,
    category: target.vendor_category,
    category_sample_size: catItems.length,
    category_unlocked: catUnlocked,
    category_median_score: catUnlocked ? median(catItems.map((p) => p.total_score)) : null,
    score_percentile_category: catUnlocked
      ? percentileRank(
          catItems.map((p) => p.total_score),
          target.total_score
        )
      : null,
  };
}

const DIM_MAX_LOOKUP: Record<keyof DimensionsMap, number> = {
  testing_depth: 25,
  population_completeness: 20,
  bypass_closure: 15,
  scoping_specificity: 15,
  negative_path_credibility: 15,
  governance_grounding: 10,
};

export function computePortfolioSummary(items: BenchmarkSubmission[]): PortfolioSummaryView {
  const depthCounts: DepthDistribution = { D1: 0, D2: 0, D3: 0, D4: 0 };
  for (const it of items) depthCounts[it.depth_level]++;

  const dimMedians = computeDimensionMedians(items);
  let weakest: keyof DimensionsMap = "population_completeness";
  let weakestRatio = Infinity;
  for (const key of Object.keys(DIM_MAX_LOOKUP) as (keyof DimensionsMap)[]) {
    const ratio = dimMedians[key] / DIM_MAX_LOOKUP[key];
    if (ratio < weakestRatio) {
      weakestRatio = ratio;
      weakest = key;
    }
  }

  return {
    count: items.length,
    median_score: median(items.map((i) => i.total_score)),
    depth_counts: depthCounts,
    weakest_dimension: weakest,
    dimension_medians: dimMedians,
  };
}

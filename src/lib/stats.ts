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
  dimension_p25: DimensionsMap | null;
  dimension_p75: DimensionsMap | null;
}

export interface SingleReportBenchmarkView {
  score_percentile_overall: number | null;
  dimension_percentiles: DimensionsMap | null;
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

function quantile(values: number[], q: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  if (sorted.length === 1) return sorted[0];
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  const lower = sorted[base];
  const upper = sorted[Math.min(base + 1, sorted.length - 1)];
  return Math.round((lower + rest * (upper - lower)) * 10) / 10;
}

function median(values: number[]): number {
  return quantile(values, 0.5);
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

function computeDimensionQuantile(items: BenchmarkSubmission[], q: number): DimensionsMap {
  return {
    testing_depth: quantile(items.map((i) => i.dimensions.testing_depth), q),
    population_completeness: quantile(items.map((i) => i.dimensions.population_completeness), q),
    bypass_closure: quantile(items.map((i) => i.dimensions.bypass_closure), q),
    scoping_specificity: quantile(items.map((i) => i.dimensions.scoping_specificity), q),
    negative_path_credibility: quantile(
      items.map((i) => i.dimensions.negative_path_credibility),
      q
    ),
    governance_grounding: quantile(items.map((i) => i.dimensions.governance_grounding), q),
  };
}

function computeDimensionMedians(items: BenchmarkSubmission[]): DimensionsMap {
  return computeDimensionQuantile(items, 0.5);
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
      dimension_p25: null,
      dimension_p75: null,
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
    dimension_p25: computeDimensionQuantile(pool, 0.25),
    dimension_p75: computeDimensionQuantile(pool, 0.75),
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
    dimension_percentiles: overallUnlocked
      ? {
          testing_depth: percentileRank(
            pool.map((p) => p.dimensions.testing_depth),
            target.dimensions.testing_depth
          ),
          population_completeness: percentileRank(
            pool.map((p) => p.dimensions.population_completeness),
            target.dimensions.population_completeness
          ),
          bypass_closure: percentileRank(
            pool.map((p) => p.dimensions.bypass_closure),
            target.dimensions.bypass_closure
          ),
          scoping_specificity: percentileRank(
            pool.map((p) => p.dimensions.scoping_specificity),
            target.dimensions.scoping_specificity
          ),
          negative_path_credibility: percentileRank(
            pool.map((p) => p.dimensions.negative_path_credibility),
            target.dimensions.negative_path_credibility
          ),
          governance_grounding: percentileRank(
            pool.map((p) => p.dimensions.governance_grounding),
            target.dimensions.governance_grounding
          ),
        }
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

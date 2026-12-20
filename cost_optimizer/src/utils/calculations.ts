
import type { ModelPricing, TokenPricing } from "../data/models";
import type { Workload } from "../types";

export interface CostInput {
  requests: number;
  inputTokens: number;
  outputTokens: number;
  inputPrice: number;
  outputPrice: number;
}

export interface CostResult {
  totalInputTokens: number;
  totalOutputTokens: number;
  inputCost: number;
  outputCost: number;
  totalCost: number;
}

export interface WorkloadCostInput extends CostInput {
  repeatedPrefixPercentage: number;
  batchEligiblePercentage: number;
  cachedInputPrice?: number;
  batchPricing?: TokenPricing;
  cacheWritePricingAvailable?: boolean;
}

export interface CostBreakdown {
  standardInputCost: number;
  cachedInputCost: number;
  standardOutputCost: number;
  batchInputCost: number;
  batchOutputCost: number;
  batchProcessingCost: number;
  totalCost: number;
  cachedInputTokens: number;
  batchEligibleRequests: number;
  unsupportedFeatures: string[];
  pricingNotes: string[];
}

export interface LeverSavings {
  baseCost: number;
  downgradeCost: number;
  cachingSavings: number;
  batchSavings: number;
  routingSavings: number;
  committedCapacitySavings: number;
  optimizedMonthlyCost: number;
  monthlySavings: number;
  annualSavings: number;
  routingPercentage: number;
  routingReason: string;
  leverOrder: string[];
}

export function calculateModelBaseCost(
  workload: Workload,
  model: ModelPricing
): number {
  const rates =
    model.longContextPricing &&
    workload.inputTokens > model.longContextPricing.thresholdInputTokens
      ? model.longContextPricing
      : model;

  return (
    (workload.requestsPerMonth * workload.inputTokens * rates.inputPrice +
      workload.requestsPerMonth * workload.outputTokens * rates.outputPrice) /
    1_000_000
  );
}

export function roundCurrency(value: number): number {
  if (!Number.isFinite(value)) {
    throw new Error("Currency values must be finite numbers.");
  }

  return Math.round((value + Math.sign(value) * Number.EPSILON) * 100) / 100;
}

// Calculate monthly LLM API cost
export function calculateBaseCost(
  data: CostInput
): CostResult {

  // Validate all input values
  const values = Object.values(data);

  if (
    !values.every(
      value => Number.isFinite(value) && value >= 0
    )
  ) {
    throw new Error(
      "All values must be valid non-negative numbers."
    );
  }

  if (data.requests <= 0) {
    throw new Error(
      "Requests must be greater than zero."
    );
  }

  // Calculate total tokens
  const totalInputTokens =
    data.requests * data.inputTokens;

  const totalOutputTokens =
    data.requests * data.outputTokens;

  // Calculate input token cost
  const inputCost =
    (totalInputTokens * data.inputPrice) / 1_000_000;

  // Calculate output token cost
  const outputCost =
    (totalOutputTokens * data.outputPrice) / 1_000_000;

  // Calculate total monthly cost
  const totalCost = inputCost + outputCost;

  // Return all results
  return {
    totalInputTokens,
    totalOutputTokens,
    inputCost,
    outputCost,
    totalCost
  };
}

export function calculateWorkloadCostBreakdown(
  data: WorkloadCostInput
): CostBreakdown {
  const { requests, inputTokens, outputTokens, inputPrice, outputPrice } = data;
  const percentages = [
    data.repeatedPrefixPercentage,
    data.batchEligiblePercentage
  ];
  const prices = [
    inputPrice,
    outputPrice,
    data.cachedInputPrice,
    data.batchPricing?.inputPrice,
    data.batchPricing?.outputPrice,
    data.batchPricing?.cachedInputPrice
  ].filter((price): price is number => price !== undefined);

  if (
    ![requests, inputTokens, outputTokens, ...percentages].every(Number.isFinite) ||
    !prices.every(price => Number.isFinite(price) && price >= 0)
  ) {
    throw new Error("Workload values and prices must be finite and non-negative.");
  }
  if (requests <= 0) {
    throw new Error("Requests must be greater than zero.");
  }
  if (inputTokens < 0 || outputTokens < 0) {
    throw new Error("All values must be valid non-negative numbers.");
  }
  if (percentages.some(value => value < 0 || value > 100)) {
    throw new Error("Workload percentages must be between 0 and 100.");
  }

  const hasCaching = data.cachedInputPrice !== undefined;
  const hasBatchPricing = data.batchPricing !== undefined;
  const cachedFraction = hasCaching
    ? data.repeatedPrefixPercentage / 100
    : 0;
  const requestedBatchFraction = data.batchEligiblePercentage / 100;
  const batchFraction = hasBatchPricing ? requestedBatchFraction : 0;
  const standardFraction = 1 - batchFraction;
  const uncachedFraction = 1 - cachedFraction;
  const monthlyInputTokens = requests * inputTokens;
  const cachedInputTokens = monthlyInputTokens * cachedFraction;
  const batchEligibleRequests = requests * batchFraction;

  const standardInputCost =
    monthlyInputTokens *
    standardFraction *
    uncachedFraction *
    inputPrice /
    1_000_000;
  const cachedInputCost =
    monthlyInputTokens *
    standardFraction *
    cachedFraction *
    (data.cachedInputPrice ?? inputPrice) /
    1_000_000;
  const standardOutputCost =
    requests *
    standardFraction *
    outputTokens *
    outputPrice /
    1_000_000;

  const batchInputPrice = data.batchPricing?.inputPrice ?? inputPrice;
  const batchOutputPrice = data.batchPricing?.outputPrice ?? outputPrice;
  const batchCachedInputPrice =
    data.batchPricing?.cachedInputPrice ??
    data.cachedInputPrice ??
    batchInputPrice;
  const batchInputCost =
    requests *
    batchFraction *
    inputTokens *
    (uncachedFraction * batchInputPrice +
      cachedFraction * batchCachedInputPrice) /
    1_000_000;
  const batchOutputCost =
    requests * batchFraction * outputTokens * batchOutputPrice / 1_000_000;
  const batchProcessingCost = batchInputCost + batchOutputCost;

  const unsupportedFeatures: string[] = [];
  if (data.repeatedPrefixPercentage > 0 && !hasCaching) {
    unsupportedFeatures.push(
      "Prompt caching is not priced for this model; repeated-prefix tokens use standard input pricing."
    );
  }
  if (data.batchEligiblePercentage > 0 && !hasBatchPricing) {
    unsupportedFeatures.push(
      "Batch pricing is unavailable for this model; all requests use standard pricing."
    );
  }
  if (
    data.repeatedPrefixPercentage > 0 &&
    hasCaching &&
    data.cacheWritePricingAvailable
  ) {
    unsupportedFeatures.push(
      "Cache-write charges are not included because cache-write frequency and TTL are not part of the workload input."
    );
  }

  return {
    standardInputCost,
    cachedInputCost,
    standardOutputCost,
    batchInputCost,
    batchOutputCost,
    batchProcessingCost,
    totalCost:
      standardInputCost +
      cachedInputCost +
      standardOutputCost +
      batchProcessingCost,
    cachedInputTokens,
    batchEligibleRequests,
    unsupportedFeatures,
    pricingNotes: []
  };
}

export function calculateModelCostBreakdown(
  workload: Workload,
  model: ModelPricing
): CostBreakdown {
  const rates =
    model.longContextPricing &&
    workload.inputTokens > model.longContextPricing.thresholdInputTokens
      ? model.longContextPricing
      : model;

  const breakdown = calculateWorkloadCostBreakdown({
    requests: workload.requestsPerMonth,
    inputTokens: workload.inputTokens,
    outputTokens: workload.outputTokens,
    inputPrice: rates.inputPrice,
    outputPrice: rates.outputPrice,
    cachedInputPrice: rates.cachedInputPrice,
    batchPricing: rates.batchPricing ?? (rates === model ? undefined : model.batchPricing),
    repeatedPrefixPercentage: workload.repeatedPrefixPercentage,
    batchEligiblePercentage: workload.batchEligiblePercentage,
    cacheWritePricingAvailable: Boolean(model.cacheWritePrices?.length)
  });
  if (model.pricingNotes) {
    breakdown.pricingNotes.push(model.pricingNotes);
  }
  return breakdown;
}

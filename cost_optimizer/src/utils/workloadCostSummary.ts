import type { ModelPricing } from "../data/models";
import { modelPricing } from "../data/models";
import type { Workload } from "../types";
import {
  calculateModelCostBreakdown,
  type CostBreakdown
} from "./calculations";

export interface UnavailableWorkloadCost {
  id: string;
  provider: string;
  model: string;
  reason: string;
}

export interface WorkloadFeatureNotice {
  id: string;
  provider: string;
  model: string;
  message: string;
}

export interface WorkloadCostSummary extends CostBreakdown {
  totalInputCost: number;
  totalOutputCost: number;
  unavailableWorkloads: UnavailableWorkloadCost[];
  featureNotices: WorkloadFeatureNotice[];
}

export function calculateWorkloadCostSummary(
  workloads: Workload[],
  pricing: ModelPricing[] = modelPricing
): WorkloadCostSummary {
  const summary: WorkloadCostSummary = {
    standardInputCost: 0,
    cachedInputCost: 0,
    standardOutputCost: 0,
    batchInputCost: 0,
    batchOutputCost: 0,
    batchProcessingCost: 0,
    totalCost: 0,
    cachedInputTokens: 0,
    batchEligibleRequests: 0,
    totalInputCost: 0,
    totalOutputCost: 0,
    unsupportedFeatures: [],
    pricingNotes: [],
    unavailableWorkloads: [],
    featureNotices: []
  };

  for (const workload of workloads) {
    const model = pricing.find(
      item =>
        item.provider === workload.provider &&
        item.model === workload.model
    );

    if (!model) {
      summary.unavailableWorkloads.push({
        id: workload.id,
        provider: workload.provider,
        model: workload.model,
        reason: "No pricing data found for this model."
      });
      continue;
    }

    try {
      const cost = calculateModelCostBreakdown(workload, model);
      const rates =
        model.longContextPricing &&
        workload.inputTokens > model.longContextPricing.thresholdInputTokens
          ? model.longContextPricing
          : model;
      const baseInputCost =
        workload.requestsPerMonth *
        workload.inputTokens *
        rates.inputPrice /
        1_000_000;
      const baseOutputCost =
        workload.requestsPerMonth *
        workload.outputTokens *
        rates.outputPrice /
        1_000_000;

      summary.standardInputCost += cost.standardInputCost;
      summary.cachedInputCost += cost.cachedInputCost;
      summary.standardOutputCost += cost.standardOutputCost;
      summary.batchInputCost += cost.batchInputCost;
      summary.batchOutputCost += cost.batchOutputCost;
      summary.batchProcessingCost += cost.batchProcessingCost;
      summary.totalCost += baseInputCost + baseOutputCost;
      summary.totalInputCost += baseInputCost;
      summary.totalOutputCost += baseOutputCost;
      summary.cachedInputTokens += cost.cachedInputTokens;
      summary.batchEligibleRequests += cost.batchEligibleRequests;
      summary.unsupportedFeatures.push(...cost.unsupportedFeatures);
      summary.pricingNotes.push(...cost.pricingNotes);
      summary.featureNotices.push(
        ...[...cost.unsupportedFeatures, ...cost.pricingNotes].map(message => ({
          id: workload.id,
          provider: workload.provider,
          model: workload.model,
          message
        }))
      );
    } catch (error) {
      if (!(error instanceof Error)) {
        throw error;
      }

      summary.unavailableWorkloads.push({
        id: workload.id,
        provider: workload.provider,
        model: workload.model,
        reason: error.message
      });
    }
  }

  return summary;
}

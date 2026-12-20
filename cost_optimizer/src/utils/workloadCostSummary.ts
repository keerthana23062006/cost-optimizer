import type { ModelPricing } from "../data/models";
import { modelPricing } from "../data/models";
import type { Workload } from "../types";
import { calculateBaseCost } from "./calculations";

export interface UnavailableWorkloadCost {
  id: string;
  provider: string;
  model: string;
  reason: string;
}

export interface WorkloadCostSummary {
  totalInputCost: number;
  totalOutputCost: number;
  totalCost: number;
  unavailableWorkloads: UnavailableWorkloadCost[];
}

export function calculateWorkloadCostSummary(
  workloads: Workload[],
  pricing: ModelPricing[] = modelPricing
): WorkloadCostSummary {
  const summary: WorkloadCostSummary = {
    totalInputCost: 0,
    totalOutputCost: 0,
    totalCost: 0,
    unavailableWorkloads: []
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
      const cost = calculateBaseCost({
        requests: workload.requestsPerMonth,
        inputTokens: workload.inputTokens,
        outputTokens: workload.outputTokens,
        inputPrice: model.inputPrice,
        outputPrice: model.outputPrice
      });

      summary.totalInputCost += cost.inputCost;
      summary.totalOutputCost += cost.outputCost;
      summary.totalCost += cost.totalCost;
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

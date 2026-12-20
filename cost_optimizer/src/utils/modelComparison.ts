
import type { Workload } from "../types";
import { modelPricing } from "../data/models";
import { calculateBaseCost } from "./calculations";

export function compareModels(workload: Workload) {
  const currentPricing = modelPricing.find(
    item =>
      item.provider === workload.provider &&
      item.model === workload.model
  );

  if (!currentPricing) {
    throw new Error("Current model pricing not found.");
  }

  const currentCost = calculateBaseCost({
    requests: workload.requestsPerMonth,
    inputTokens: workload.inputTokens,
    outputTokens: workload.outputTokens,
    inputPrice: currentPricing.inputPrice,
    outputPrice: currentPricing.outputPrice
  }).totalCost;

  const alternatives = modelPricing
    .filter(item => item.model !== workload.model)
    .map(item => {
      const result = calculateBaseCost({
        requests: workload.requestsPerMonth,
        inputTokens: workload.inputTokens,
        outputTokens: workload.outputTokens,
        inputPrice: item.inputPrice,
        outputPrice: item.outputPrice
      });

      return {
        provider: item.provider,
        model: item.model,
        monthlyCost: result.totalCost,
        monthlySavings: currentCost - result.totalCost,
        savingsPercentage:
          currentCost > 0
            ? ((currentCost - result.totalCost) / currentCost) * 100
            : 0
      };
    });

  return alternatives.sort(
    (a, b) => a.monthlyCost - b.monthlyCost
  );
}

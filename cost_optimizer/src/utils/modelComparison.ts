
import type { Workload } from "../types";
import type { ModelPricing, ModelTier } from "../data/models";
import { modelPricing } from "../data/models";
import {
  calculateModelCostBreakdown,
  type CostBreakdown
} from "./calculations";

export interface ModelOption {
  provider: string;
  billingProvider?: string;
  model: string;
  displayName: string;
  monthlyCost: number;
  monthlySavings: number;
  savingsPercentage: number;
}

export interface WorkloadOptimization {
  workload: Workload;
  currentMonthlyCost: number;
  recommended: ModelOption;
  alternatives: ModelOption[];
  hasCheaperAlternative: boolean;
  optimizedBreakdown: CostBreakdown;
}

export interface OptimizationSummary {
  currentCost: number;
  optimizedCost: number;
  monthlySavings: number;
  hasCostSavingRecommendation: boolean;
  optimizedBreakdown: CostBreakdown;
  recommendations: WorkloadOptimization[];
}

function isEligibleForQuality(tier: ModelTier, quality: Workload["qualityRequirement"]) {
  if (quality === "cheapest") return true;
  if (quality === "good_enough") return tier !== "lightweight";
  return tier === "frontier";
}

function findCurrentPricing(
  workload: Workload,
  pricing: ModelPricing[]
): ModelPricing {
  const currentPricing = pricing.find(
    item =>
      item.provider === workload.provider &&
      item.model === workload.model
  );

  if (!currentPricing) {
    throw new Error("Current model pricing not found.");
  }

  return currentPricing;
}

function calculateModelCost(workload: Workload, model: ModelPricing): number {
  return calculateModelCostBreakdown(workload, model).totalCost;
}

function toModelOption(
  model: ModelPricing,
  monthlyCost: number,
  currentCost: number
): ModelOption {
  return {
    provider: model.provider,
    billingProvider: model.billingProvider,
    model: model.model,
    displayName: model.displayName ?? model.model,
    monthlyCost,
    monthlySavings: currentCost - monthlyCost,
    savingsPercentage:
      currentCost > 0
        ? ((currentCost - monthlyCost) / currentCost) * 100
        : 0
  };
}

export function compareModels(
  workload: Workload,
  pricing: ModelPricing[] = modelPricing
): ModelOption[] {
  const currentPricing = findCurrentPricing(workload, pricing);
  const currentCost = calculateModelCost(workload, currentPricing);

  return pricing
    .filter(item =>
      item.provider !== workload.provider ||
      item.model !== workload.model
    )
    .filter(item => isEligibleForQuality(item.tier, workload.qualityRequirement))
    .map(item =>
      toModelOption(item, calculateModelCost(workload, item), currentCost)
    )
    .sort((a, b) =>
      a.monthlyCost - b.monthlyCost ||
      a.provider.localeCompare(b.provider) ||
      a.model.localeCompare(b.model)
    );
}

export function calculateOptimizationSummary(
  workloads: Workload[],
  pricing: ModelPricing[] = modelPricing
): OptimizationSummary {
  const recommendations = workloads.map(workload => {
    const currentPricing = findCurrentPricing(workload, pricing);
    const currentBreakdown = calculateModelCostBreakdown(workload, currentPricing);
    const currentMonthlyCost = currentBreakdown.totalCost;
    const alternatives = compareModels(workload, pricing);
    const currentIsEligible = isEligibleForQuality(
      currentPricing.tier,
      workload.qualityRequirement
    );
    const candidates = [
      ...(currentIsEligible
        ? [toModelOption(currentPricing, currentMonthlyCost, currentMonthlyCost)]
        : []),
      ...alternatives
    ];

    if (candidates.length === 0) {
      throw new Error(
        `No models are available for the ${workload.qualityRequirement} quality requirement.`
      );
    }

    candidates.sort((a, b) =>
      a.monthlyCost - b.monthlyCost ||
      Number(!(a.provider === workload.provider && a.model === workload.model)) -
        Number(!(b.provider === workload.provider && b.model === workload.model)) ||
      a.provider.localeCompare(b.provider) ||
      a.model.localeCompare(b.model)
    );

    return {
      workload,
      currentMonthlyCost,
      recommended: candidates[0],
      alternatives,
      hasCheaperAlternative: alternatives.some(
        option => option.monthlyCost < currentMonthlyCost
      ),
      optimizedBreakdown: calculateModelCostBreakdown(
        workload,
        findCurrentPricing(
          { ...workload, provider: candidates[0].provider, model: candidates[0].model },
          pricing
        )
      )
    };
  });

  const currentCost = recommendations.reduce(
    (total, item) => total + item.currentMonthlyCost,
    0
  );
  const optimizedCost = recommendations.reduce(
    (total, item) => total + item.recommended.monthlyCost,
    0
  );
  const optimizedBreakdown: CostBreakdown = {
    standardInputCost: 0,
    cachedInputCost: 0,
    standardOutputCost: 0,
    batchInputCost: 0,
    batchOutputCost: 0,
    batchProcessingCost: 0,
    totalCost: 0,
    cachedInputTokens: 0,
    batchEligibleRequests: 0,
    unsupportedFeatures: [],
    pricingNotes: []
  };
  for (const recommendation of recommendations) {
    for (const key of [
      "standardInputCost",
      "cachedInputCost",
      "standardOutputCost",
      "batchInputCost",
      "batchOutputCost",
      "batchProcessingCost",
      "totalCost",
      "cachedInputTokens",
      "batchEligibleRequests"
    ] as const) {
      optimizedBreakdown[key] += recommendation.optimizedBreakdown[key];
    }
    optimizedBreakdown.unsupportedFeatures.push(
      ...recommendation.optimizedBreakdown.unsupportedFeatures
    );
    optimizedBreakdown.pricingNotes.push(
      ...recommendation.optimizedBreakdown.pricingNotes
    );
  }

  return {
    currentCost,
    optimizedCost,
    monthlySavings: currentCost - optimizedCost,
    optimizedBreakdown,
    hasCostSavingRecommendation: recommendations.some(
      item => item.hasCheaperAlternative
    ),
    recommendations
  };
}

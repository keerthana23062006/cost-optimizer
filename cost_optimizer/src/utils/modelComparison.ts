
import type { Workload } from "../types";
import type { ModelPricing, ModelTier } from "../data/models";
import { modelPricing } from "../data/models";
import {
  calculateModelCostBreakdown,
  calculateModelBaseCost,
  type LeverSavings,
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
  leverSavings: LeverSavings;
}

export interface OptimizationSummary {
  currentCost: number;
  optimizedCost: number;
  monthlySavings: number;
  hasCostSavingRecommendation: boolean;
  optimizedBreakdown: CostBreakdown;
  recommendations: WorkloadOptimization[];
  leverSavings: LeverSavings;
  annualSavings: number;
}

export const METERLINE_COMMITTED_DISCOUNT = 0.20;

export function getRoutingAssumption(workload: Workload): {
  percentage: number;
  reason: string;
} {
  const assumptions: Record<Workload["taskType"], { percentage: number; reason: string }> = {
    classification: {
      percentage: 50,
      reason: "Classification/extraction requests are often repetitive and suitable for a small routed model."
    },
    rag: {
      percentage: 30,
      reason: "A share of RAG queries can use a small model while complex retrieval stays on the current tier."
    },
    chat: {
      percentage: 20,
      reason: "We assume 20% of straightforward chat requests are eligible for routing."
    },
    summarisation: {
      percentage: 15,
      reason: "We assume 15% of shorter summarisation requests are simple enough for a small model."
    },
    code: {
      percentage: 10,
      reason: "Code generation has higher quality risk, so only 10% is assumed routable."
    },
    agentic: {
      percentage: 5,
      reason: "Agentic workflows are conservatively assumed to be 5% routable."
    }
  };
  return assumptions[workload.taskType];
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
    const currentMonthlyCost = calculateModelBaseCost(workload, currentPricing);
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

    const recommendedPricing = findCurrentPricing(
      {
        ...workload,
        provider: candidates[0].provider,
        model: candidates[0].model
      },
      pricing
    );
    const recommendedBaseCost = calculateModelBaseCost(workload, recommendedPricing);
    const optimizedBreakdown = calculateModelCostBreakdown(workload, recommendedPricing);

    const cachingOnlyBreakdown = calculateModelCostBreakdown(
      workload,
      recommendedPricing
    );
    cachingOnlyBreakdown.totalCost = calculateModelCostBreakdown(
      { ...workload, batchEligiblePercentage: 0 },
      recommendedPricing
    ).totalCost;

    const cachingSavings = Math.max(
      0,
      recommendedBaseCost - cachingOnlyBreakdown.totalCost
    );
    const batchSavings = Math.max(
      0,
      cachingOnlyBreakdown.totalCost - optimizedBreakdown.totalCost
    );

    const routing = getRoutingAssumption(workload);
    const routingIsEligible =
      workload.qualityRequirement !== "frontier";
    const routedAlternatives = pricing
      .filter(item => item.tier === "lightweight")
      .filter(() => routingIsEligible)
      .sort((a, b) => {
        const costDifference =
          calculateModelBaseCost(workload, a) -
          calculateModelBaseCost(workload, b);
        return costDifference ||
          a.provider.localeCompare(b.provider) ||
          a.model.localeCompare(b.model);
      });
    const routingModel = routedAlternatives[0];
    const routingSavings = routingModel
      ? Math.max(
          0,
          optimizedBreakdown.totalCost *
            routing.percentage /
            100 -
            calculateModelCostBreakdown(workload, routingModel).totalCost *
              routing.percentage /
              100
        )
      : 0;
    const costBeforeRouting = optimizedBreakdown.totalCost;
    const costAfterRouting =
      costBeforeRouting - routingSavings;
    const committedCapacitySavings =
      costAfterRouting * METERLINE_COMMITTED_DISCOUNT;
    const optimizedMonthlyCost = Math.max(
      0,
      costAfterRouting - committedCapacitySavings
    );
    const leverSavings: LeverSavings = {
      baseCost: currentMonthlyCost,
      downgradeCost: Math.max(0, currentMonthlyCost - recommendedBaseCost),
      cachingSavings,
      batchSavings,
      routingSavings,
      committedCapacitySavings,
      optimizedMonthlyCost,
      monthlySavings: Math.max(0, currentMonthlyCost - optimizedMonthlyCost),
      annualSavings: Math.max(0, currentMonthlyCost - optimizedMonthlyCost) * 12,
      routingPercentage: routingModel ? routing.percentage : 0,
      routingReason: routingModel
        ? routing.reason
        : workload.qualityRequirement === "frontier"
          ? "Routing was not assumed because the workload requires frontier quality."
          : "No lower-cost lightweight model is currently available for routing.",
      leverOrder: [
        "1. Downgrade to the cheapest quality-eligible model",
        "2. Apply prompt caching to the recommended model",
        "3. Apply batch pricing to eligible traffic",
        "4. Route the assumed easy-request share to a lightweight model",
        "5. Apply the 20% Meterline committed-capacity discount"
      ]
    };

    return {
      workload,
      currentMonthlyCost,
      recommended: candidates[0],
      alternatives,
      hasCheaperAlternative: alternatives.some(
        option => option.monthlyCost < currentMonthlyCost
      ),
      optimizedBreakdown,
      leverSavings
    };
  });

  const currentCost = recommendations.reduce(
    (total, item) => total + item.currentMonthlyCost,
    0
  );
  const optimizedCost = recommendations.reduce(
    (total, item) => total + item.leverSavings.optimizedMonthlyCost,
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
  const leverSavings: LeverSavings = {
    baseCost: currentCost,
    downgradeCost: recommendations.reduce(
      (total, item) => total + item.leverSavings.downgradeCost,
      0
    ),
    cachingSavings: recommendations.reduce(
      (total, item) => total + item.leverSavings.cachingSavings,
      0
    ),
    batchSavings: recommendations.reduce(
      (total, item) => total + item.leverSavings.batchSavings,
      0
    ),
    routingSavings: recommendations.reduce(
      (total, item) => total + item.leverSavings.routingSavings,
      0
    ),
    committedCapacitySavings: recommendations.reduce(
      (total, item) => total + item.leverSavings.committedCapacitySavings,
      0
    ),
    optimizedMonthlyCost: optimizedCost,
    monthlySavings: currentCost - optimizedCost,
    annualSavings: (currentCost - optimizedCost) * 12,
    routingPercentage: recommendations.length > 0
      ? recommendations[0].leverSavings.routingPercentage
      : 0,
    routingReason: "Totals apply each workload's task-specific routing assumption.",
    leverOrder: [
      "1. Downgrade to the cheapest quality-eligible model",
      "2. Apply prompt caching to the recommended model",
      "3. Apply batch pricing to eligible traffic",
      "4. Route the assumed easy-request share to a lightweight model",
      "5. Apply the 20% Meterline committed-capacity discount"
    ]
  };

  return {
    currentCost,
    optimizedCost,
    monthlySavings: currentCost - optimizedCost,
    optimizedBreakdown,
    hasCostSavingRecommendation: recommendations.some(
      item => item.hasCheaperAlternative
    ),
    recommendations,
    leverSavings,
    annualSavings: (currentCost - optimizedCost) * 12
  };
}

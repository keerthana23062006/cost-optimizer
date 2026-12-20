
import { describe, it, expect } from "vitest";
import {
  calculateBaseCost,
  calculateWorkloadCostBreakdown
} from "../utils/calculations";
import {
  METERLINE_COMMITTED_DISCOUNT,
  calculateOptimizationSummary,
  getRoutingAssumption
} from "../utils/modelComparison";
import type { Workload } from "../types";

describe("Cost Calculation Engine", () => {

  it("calculates input cost correctly", () => {
    const result = calculateBaseCost({
      requests: 50000,
      inputTokens: 2000,
      outputTokens: 500,
      inputPrice: 2,
      outputPrice: 8
    });

    expect(result.inputCost).toBe(200);
  });

  it("calculates output cost correctly", () => {
    const result = calculateBaseCost({
      requests: 50000,
      inputTokens: 2000,
      outputTokens: 500,
      inputPrice: 2,
      outputPrice: 8
    });

    expect(result.outputCost).toBe(200);
  });

  it("calculates total cost correctly", () => {
    const result = calculateBaseCost({
      requests: 50000,
      inputTokens: 2000,
      outputTokens: 500,
      inputPrice: 2,
      outputPrice: 8
    });

    expect(result.totalCost).toBe(400);
  });

  it("calculates total input tokens", () => {
    const result = calculateBaseCost({
      requests: 100,
      inputTokens: 1000,
      outputTokens: 200,
      inputPrice: 2,
      outputPrice: 8
    });

    expect(result.totalInputTokens).toBe(100000);
  });

  it("calculates total output tokens", () => {
    const result = calculateBaseCost({
      requests: 100,
      inputTokens: 1000,
      outputTokens: 200,
      inputPrice: 2,
      outputPrice: 8
    });

    expect(result.totalOutputTokens).toBe(20000);
  });

  it("handles zero input tokens", () => {
    const result = calculateBaseCost({
      requests: 100,
      inputTokens: 0,
      outputTokens: 200,
      inputPrice: 2,
      outputPrice: 8
    });

    expect(result.inputCost).toBe(0);
  });

  it("rejects negative token counts", () => {
    expect(() =>
      calculateBaseCost({
        requests: 100,
        inputTokens: -100,
        outputTokens: 200,
        inputPrice: 2,
        outputPrice: 8
      })
    ).toThrow();
  });

  it("rejects zero requests", () => {
    expect(() =>
      calculateBaseCost({
        requests: 0,
        inputTokens: 1000,
        outputTokens: 200,
        inputPrice: 2,
        outputPrice: 8
      })
    ).toThrow();
  });

  it("does not double-count caching across batch and standard traffic", () => {
    const result = calculateWorkloadCostBreakdown({
      requests: 1000,
      inputTokens: 1000,
      outputTokens: 500,
      inputPrice: 2,
      outputPrice: 10,
      cachedInputPrice: 0.1,
      batchPricing: {
        inputPrice: 1,
        outputPrice: 5,
        cachedInputPrice: 0.05
      },
      repeatedPrefixPercentage: 30,
      batchEligiblePercentage: 20
    });

    expect(result.cachedInputTokens).toBe(300000);
    expect(result.batchEligibleRequests).toBe(200);

    const standardInput =
      result.standardInputCost + result.cachedInputCost;
    const standardOutput = result.standardOutputCost;
    const batchCost = result.batchProcessingCost;

    expect(result.totalCost).toBeCloseTo(
      standardInput + standardOutput + batchCost,
      8
    );
  });

  it("applies routing and the 20 percent committed discount in sequence", () => {
    const workload: Workload = {
      id: "routing-test",
      provider: "OpenAI",
      model: "gpt-6.3-astra",
      requestsPerMonth: 50000,
      inputTokens: 2000,
      outputTokens: 500,
      taskType: "classification",
      qualityRequirement: "cheapest",
      repeatedPrefixPercentage: 30,
      batchEligiblePercentage: 20
    };

    const summary = calculateOptimizationSummary([workload]);
    const routing = getRoutingAssumption(workload);

    expect(routing.percentage).toBe(50);
    expect(METERLINE_COMMITTED_DISCOUNT).toBe(0.20);
    expect(summary.leverSavings.routingSavings).toBeGreaterThanOrEqual(0);
    expect(summary.leverSavings.committedCapacitySavings).toBeGreaterThan(0);
    expect(summary.annualSavings).toBeCloseTo(summary.monthlySavings * 12, 8);
  });

  it("does not assume routing when frontier quality is required", () => {
    const workload: Workload = {
      id: "frontier-routing-test",
      provider: "OpenAI",
      model: "gpt-6.3-astra",
      requestsPerMonth: 50000,
      inputTokens: 2000,
      outputTokens: 500,
      taskType: "chat",
      qualityRequirement: "frontier",
      repeatedPrefixPercentage: 30,
      batchEligiblePercentage: 20
    };

    const summary = calculateOptimizationSummary([workload]);
    expect(summary.leverSavings.routingSavings).toBe(0);
    expect(summary.recommendations[0].leverSavings.routingPercentage).toBe(0);
  });
});

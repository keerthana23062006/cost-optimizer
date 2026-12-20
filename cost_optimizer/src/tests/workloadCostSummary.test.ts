import { describe, expect, it } from "vitest";
import type { Workload } from "../types";
import { calculateWorkloadCostSummary } from "../utils/workloadCostSummary";

function createWorkload(overrides: Partial<Workload> = {}): Workload {
  return {
    id: "workload-1",
    provider: "OpenAI",
    model: "gpt-6.2-sol",
    requestsPerMonth: 1000,
    inputTokens: 1000,
    outputTokens: 500,
    taskType: "chat",
    qualityRequirement: "good_enough",
    repeatedPrefixPercentage: 30,
    batchEligiblePercentage: 10,
    ...overrides
  };
}

describe("calculateWorkloadCostSummary", () => {
  it("adds baseline input and output costs across workloads", () => {
    const summary = calculateWorkloadCostSummary([
      createWorkload(),
      createWorkload({
        id: "workload-2",
        model: "gpt-6-luna"
      })
    ]);

    expect(summary.totalInputCost).toBeCloseTo(2.1);
    expect(summary.totalOutputCost).toBeCloseTo(5.25);
    expect(summary.totalCost).toBeCloseTo(7.35);
    expect(summary.unavailableWorkloads).toEqual([]);
  });

  it("reports missing pricing instead of presenting a partial total", () => {
    const summary = calculateWorkloadCostSummary([
      createWorkload({
        model: "unknown-model"
      })
    ]);

    expect(summary.unavailableWorkloads).toEqual([
      {
        id: "workload-1",
        provider: "OpenAI",
        model: "unknown-model",
        reason: "No pricing data found for this model."
      }
    ]);
  });

  it("reports invalid stored workload values", () => {
    const summary = calculateWorkloadCostSummary([
      createWorkload({
        inputTokens: -1
      })
    ]);

    expect(summary.unavailableWorkloads).toHaveLength(1);
    expect(summary.unavailableWorkloads[0].reason).toBe(
      "All values must be valid non-negative numbers."
    );
  });
});

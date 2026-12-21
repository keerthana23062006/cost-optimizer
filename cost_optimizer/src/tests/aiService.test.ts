import { describe, expect, it } from "vitest";
import {
  extractedWorkloadsSchema,
  extractWorkloadLocally,
  workloadDescriptionSchema
} from "../services/aiService";

describe("workload AI extraction", () => {
  it("creates schema-valid structured details from plain English", () => {
    const extracted = extractWorkloadLocally(
      "Run 25,000 classification requests per month with 800 input tokens and 100 output tokens. 40% is repeated and 20% is batch eligible."
    );

    expect(workloadDescriptionSchema.safeParse(extracted).success).toBe(true);
    expect(extracted.taskType).toBe("classification");
    expect(extracted.requestsPerMonth).toBe(25000);
  });

  it("rejects values outside the workload schema", () => {
    expect(workloadDescriptionSchema.safeParse({
      provider: "OpenAI",
      model: "gpt-6-luna",
      requestsPerMonth: 0,
      inputTokens: -1,
      outputTokens: 500,
      taskType: "chat",
      qualityRequirement: "good_enough",
      repeatedPrefixPercentage: 30,
      batchEligiblePercentage: 10
    }).success).toBe(false);
  });

  it("accepts multiple validated workload lines", () => {
    const extracted = extractWorkloadLocally(
      "Run 25,000 classification requests per month with 800 input tokens and 100 output tokens."
    );
    const result = extractedWorkloadsSchema.safeParse({
      workloads: [extracted, { ...extracted, model: "gpt-6.2-sol" }]
    });

    expect(result.success).toBe(true);
    if (result.success) expect(result.data.workloads).toHaveLength(2);
  });

  it("rejects empty or invalid workload lists", () => {
    expect(extractedWorkloadsSchema.safeParse({ workloads: [] }).success).toBe(false);
    expect(extractedWorkloadsSchema.safeParse({
      workloads: [{ provider: "OpenAI" }]
    }).success).toBe(false);
  });
});

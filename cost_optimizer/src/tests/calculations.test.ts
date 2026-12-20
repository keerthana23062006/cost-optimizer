
import { describe, it, expect } from "vitest";
import { calculateBaseCost } from "../utils/calculations";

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
});

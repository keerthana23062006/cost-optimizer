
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

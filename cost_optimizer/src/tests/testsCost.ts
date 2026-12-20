import { calculateBaseCost } from "../utils/calculations";

const result = calculateBaseCost({
  requests: 50000,
  inputTokens: 2000,
  outputTokens: 500,
  inputPrice: 2,
  outputPrice: 8
});

console.log(result);

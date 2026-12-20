
export interface ModelPricing {
  provider: string;
  model: string;
  inputPrice: number;
  outputPrice: number;
  cachedInputPrice?: number;
  sourceUrl: string;
  checkedAt: string;
}

export const modelPricing: ModelPricing[] = [
  {
    provider: "OpenAI",
    model: "gpt-6.3-astra",
    inputPrice: 8,
    outputPrice: 40,
    cachedInputPrice: 0.4,
    sourceUrl: "https://developers.openai.com/api/docs/pricing",
    checkedAt: "2026-12-18"
  },
  {
    provider: "OpenAI",
    model: "gpt-6.2-sol",
    inputPrice: 2,
    outputPrice: 10,
    cachedInputPrice: 0.1,
    sourceUrl: "https://developers.openai.com/api/docs/pricing",
    checkedAt: "2026-12-18"
  },
  {
    provider: "OpenAI",
    model: "gpt-6-luna",
    inputPrice: 0.1,
    outputPrice: 0.5,
    cachedInputPrice: 0.01,
    sourceUrl: "https://developers.openai.com/api/docs/pricing",
    checkedAt: "2026-12-18"
  }
];

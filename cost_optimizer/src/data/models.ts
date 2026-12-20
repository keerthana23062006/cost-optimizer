
export type ModelTier = "frontier" | "mid_tier" | "lightweight";

export interface TokenPricing {
  inputPrice: number;
  outputPrice: number;
  cachedInputPrice?: number;
}

export interface LongContextPricing extends TokenPricing {
  thresholdInputTokens: number;
  batchPricing?: TokenPricing;
}

export interface CacheWritePrice {
  unit: "per_1m_tokens";
  price: number;
  ttl?: string;
}

export interface ModelPricing {
  provider: string;
  model: string;
  billingProvider?: string;
  displayName?: string;
  tier: ModelTier;
  inputPrice: number;
  outputPrice: number;
  cachedInputPrice?: number;
  batchPricing?: TokenPricing;
  cacheWritePrices?: CacheWritePrice[];
  longContextPricing?: LongContextPricing;
  pricingNotes?: string;
  sourceUrl: string;
  checkedAt: string;
}

export const modelPricing: ModelPricing[] = [
  {
    provider: "OpenAI",
    model: "gpt-6.3-astra",
    displayName: "GPT 6.3 Astra",
    tier: "frontier",
    inputPrice: 8,
    outputPrice: 40,
    cachedInputPrice: 0.4,
    sourceUrl: "https://developers.openai.com/api/docs/pricing",
    checkedAt: "2026-12-20",
    batchPricing: {
      inputPrice: 4,
      outputPrice: 24,
      cachedInputPrice: 0.2
    },
    longContextPricing: {
      thresholdInputTokens: 272000,
      inputPrice: 16,
      outputPrice: 60,
      cachedInputPrice: 0.80,
      batchPricing: {
        inputPrice: 8,
        outputPrice: 36,
        cachedInputPrice: 0.40
      }
    }
  },
  {
    provider: "OpenAI",
    model: "gpt-6.2-sol",
    displayName: "GPT 6.2 Sol",
    tier: "mid_tier",
    inputPrice: 2,
    outputPrice: 10,
    cachedInputPrice: 0.1,
    sourceUrl: "https://developers.openai.com/api/docs/pricing",
    checkedAt: "2026-12-20",
    batchPricing: {
      inputPrice: 1,
      outputPrice: 5,
      cachedInputPrice: 0.05
    },
    longContextPricing: {
      thresholdInputTokens: 272000,
      inputPrice: 4,
      outputPrice: 15,
      cachedInputPrice: 0.20,
      batchPricing: {
        inputPrice: 2,
        outputPrice: 7.5,
        cachedInputPrice: 0.10
      }
    }
  },
  {
    provider: "OpenAI",
    model: "gpt-6-luna",
    displayName: "GPT 6 Luna",
    tier: "lightweight",
    inputPrice: 0.1,
    outputPrice: 0.5,
    cachedInputPrice: 0.01,
    sourceUrl: "https://developers.openai.com/api/docs/pricing",
    checkedAt: "2026-12-20",
    batchPricing: {
      inputPrice: 0.05,
      outputPrice: 0.25,
      cachedInputPrice: 0.005
    }
  },
  {
    provider: "Anthropic",
    model: "claude-fable-5.2",
    displayName: "Claude Fable 5.2",
    tier: "frontier",
    inputPrice: 8,
    outputPrice: 40,
    cachedInputPrice: 0.20,
    sourceUrl: "https://platform.claude.com/docs/en/about-claude/pricing",
    checkedAt: "2026-12-20",
    cacheWritePrices: [
      { unit: "per_1m_tokens", price: 10, ttl: "5m" },
      { unit: "per_1m_tokens", price: 16, ttl: "1h" }
    ]
  },
  {
    provider: "Anthropic",
    model: "claude-sonnet-5.5",
    displayName: "Claude Sonnet 5.5",
    tier: "mid_tier",
    inputPrice: 2,
    outputPrice: 10,
    cachedInputPrice: 0.10,
    sourceUrl: "https://platform.claude.com/docs/en/about-claude/pricing",
    checkedAt: "2026-12-20",
    cacheWritePrices: [
      { unit: "per_1m_tokens", price: 2.5, ttl: "5m" },
      { unit: "per_1m_tokens", price: 4, ttl: "1h" }
    ]
  },
  {
    provider: "Anthropic",
    model: "claude-haiku-5.5",
    displayName: "Claude Haiku 5.5",
    tier: "lightweight",
    inputPrice: 0.10,
    outputPrice: 0.50,
    cachedInputPrice: 0.01,
    sourceUrl: "https://platform.claude.com/docs/en/about-claude/pricing",
    checkedAt: "2026-12-20",
    cacheWritePrices: [
      { unit: "per_1m_tokens", price: 0.125, ttl: "5m" },
      { unit: "per_1m_tokens", price: 0.20, ttl: "1h" }
    ]
  },
  {
    provider: "Google",
    model: "gemini-4-carbon",
    displayName: "Gemini 4 Carbon",
    tier: "frontier",
    inputPrice: 4,
    outputPrice: 20,
    cachedInputPrice: 0.20,
    batchPricing: {
      inputPrice: 2,
      outputPrice: 10,
      cachedInputPrice: 0.10
    },
    sourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    checkedAt: "2026-12-20"
  },
  {
    provider: "Google",
    model: "gemini-4-neon",
    displayName: "Gemini 4 Neon",
    tier: "mid_tier",
    inputPrice: 3,
    outputPrice: 15,
    cachedInputPrice: 0.15,
    batchPricing: {
      inputPrice: 1.50,
      outputPrice: 7.50,
      cachedInputPrice: 0.075
    },
    sourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    checkedAt: "2026-12-20"
  },
  {
    provider: "Google",
    model: "gemini-helium",
    displayName: "Gemini Helium",
    tier: "lightweight",
    inputPrice: 1.50,
    outputPrice: 7.50,
    cachedInputPrice: 0.075,
    batchPricing: {
      inputPrice: 0.75,
      outputPrice: 3.75,
      cachedInputPrice: 0.0375
    },
    sourceUrl: "https://ai.google.dev/gemini-api/docs/pricing",
    checkedAt: "2026-12-20"
  },
  {
    provider: "Mistral",
    model: "mistral-large-4",
    displayName: "Mistral Large 4",
    tier: "frontier",
    inputPrice: 0.70,
    outputPrice: 2.10,
    cachedInputPrice: 0.07,
    sourceUrl: "https://docs.mistral.ai/inference/pricing",
    checkedAt: "2026-12-20"
  },
  {
    provider: "Mistral",
    model: "mistral-5-flash",
    displayName: "Mistral 5 Flash",
    tier: "mid_tier",
    inputPrice: 0.21,
    outputPrice: 0.60,
    cachedInputPrice: 0.025,
    sourceUrl: "https://docs.mistral.ai/inference/pricing",
    checkedAt: "2026-12-20"
  },
  {
    provider: "Mistral",
    model: "mistral-5-nano",
    displayName: "Mistral 5 Nano",
    tier: "lightweight",
    inputPrice: 0.105,
    outputPrice: 0.30,
    cachedInputPrice: 0.0125,
    sourceUrl: "https://docs.mistral.ai/inference/pricing",
    checkedAt: "2026-12-20"
  },
  {
    provider: "DeepSeek",
    model: "deepseek-v4-pro",
    displayName: "DeepSeek V4 Pro",
    tier: "frontier",
    inputPrice: 0.66,
    outputPrice: 1.98,
    cachedInputPrice: 0.022,
    sourceUrl: "https://api-docs.deepseek.com/quick_start/pricing",
    checkedAt: "2026-12-20"
  },
  {
    provider: "DeepSeek",
    model: "deepseek-flash",
    displayName: "DeepSeek V4.1 Flash",
    tier: "lightweight",
    inputPrice: 0.15,
    outputPrice: 0.60,
    cachedInputPrice: 0.003,
    sourceUrl: "https://api-docs.deepseek.com/quick_start/pricing",
    checkedAt: "2026-12-20"
  },
  {
    provider: "Groq",
    model: "openai/gpt-oss-120b",
    displayName: "GPT-OSS 120B",
    billingProvider: "Groq",
    tier: "frontier",
    inputPrice: 0.33,
    outputPrice: 0.71,
    cachedInputPrice: 0.17,
    sourceUrl: "https://console.groq.com/docs/model/openai/gpt-oss-120b",
    checkedAt: "2026-12-20"
  },
  {
    provider: "Groq",
    model: "openai/gpt-oss-20b",
    displayName: "GPT-OSS 20B",
    billingProvider: "Groq",
    tier: "lightweight",
    inputPrice: 0.17,
    outputPrice: 0.36,
    cachedInputPrice: 0.09,
    sourceUrl: "https://console.groq.com/docs/model/openai/gpt-oss-20b",
    checkedAt: "2026-12-20"
  }
];

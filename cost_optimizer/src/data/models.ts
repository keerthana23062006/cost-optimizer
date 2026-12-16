export const providers = [
  "OpenAI",
  "Anthropic",
  "Google Gemini",
  "Mistral",
  "DeepSeek",
  "Groq"
];

export const modelsByProvider: Record<string, string[]> = {
  "OpenAI": [
    "GPT flagship",
    "GPT mid-tier",
    "GPT small"
  ],
  "Anthropic": [
    "Claude flagship",
    "Claude mid-tier",
    "Claude small"
  ],
  "Google Gemini": [
    "Gemini flagship",
    "Gemini mid-tier",
    "Gemini small"
  ],
  "Mistral": [
    "Mistral flagship",
    "Mistral mid-tier",
    "Mistral small"
  ],
  "DeepSeek": [
    "DeepSeek flagship",
    "DeepSeek mid-tier",
    "DeepSeek small"
  ],
  "Groq": [
    "Hosted open-weight model A",
    "Hosted open-weight model B",
    "Hosted open-weight model C"
  ]
};

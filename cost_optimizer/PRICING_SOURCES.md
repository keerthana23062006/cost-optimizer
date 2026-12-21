# Pricing Sources

Prices are USD per 1 million tokens unless specified. Catalog values were checked on 2026-12-20. DeepSeek is entered at the off-peak rates; its peak rates are substantially higher. Prices can change, so refresh before launch.

| Provider / model | Input | Cached input | Output | Batch input/output | Official source |
|---|---:|---:|---:|---:|---|
| OpenAI GPT 6.3 Astra | $8.00 | $0.40 | $40.00 | $4.00 / $20.00 | [Pricing](https://developers.openai.com/api/docs/pricing), [Batch API](https://developers.openai.com/api/docs/guides/batch) |
| OpenAI GPT 6.2 Sol | $2.00 | $0.10 | $10.00 | $1.00 / $5.00 | [Pricing](https://developers.openai.com/api/docs/pricing), [Batch API](https://developers.openai.com/api/docs/guides/batch) |
| OpenAI GPT 6 Luna | $0.10 | $0.01 | $0.50 | $0.05 / $0.25 | [Pricing](https://developers.openai.com/api/docs/pricing), [Batch API](https://developers.openai.com/api/docs/guides/batch) |
| Anthropic Claude Fable 5.2 | $8.00 | $0.20 | $40.00 | Not modeled | [Pricing](https://platform.claude.com/docs/en/about-claude/pricing) |
| Anthropic Claude Sonnet 5.5 | $2.00 | $0.10 | $10.00 | Not modeled | [Pricing](https://platform.claude.com/docs/en/about-claude/pricing) |
| Anthropic Claude Haiku 5.5 | $0.10 | $0.01 | $0.50 | Not modeled | [Pricing](https://platform.claude.com/docs/en/about-claude/pricing) |
| Google Gemini 4 Carbon | $4.00 | $0.20 | $20.00 | $2.00 / $10.00 | [Gemini API pricing](https://ai.google.dev/gemini-api/docs/pricing) |
| Google Gemini 4 Neon | $3.00 | $0.15 | $15.00 | $1.50 / $7.50 | [Gemini API pricing](https://ai.google.dev/gemini-api/docs/pricing) |
| Google Gemini Helium | $1.50 | $0.075 | $7.50 | $0.75 / $3.75 | [Gemini API pricing](https://ai.google.dev/gemini-api/docs/pricing) |
| Mistral Large 4 | $0.70 | $0.07 | $2.10 | Not modeled | [Inference pricing](https://docs.mistral.ai/inference/pricing) |
| Mistral 5 Flash | $0.21 | $0.025 | $0.60 | Not modeled | [Inference pricing](https://docs.mistral.ai/inference/pricing) |
| Mistral 5 Nano | $0.105 | $0.0125 | $0.30 | Not modeled | [Inference pricing](https://docs.mistral.ai/inference/pricing) |
| DeepSeek V4 Pro (off-peak) | $0.66 | $0.022 | $1.98 | Not modeled | [Models and pricing](https://api-docs.deepseek.com/quick_start/pricing) |
| DeepSeek V4.1 Flash (off-peak) | $0.15 | $0.003 | $0.60 | Not modeled | [Models and pricing](https://api-docs.deepseek.com/quick_start/pricing) |
| Groq-hosted GPT-OSS 120B | $0.33 | $0.17 | $0.71 | Not modeled | [Model pricing](https://console.groq.com/docs/model/openai/gpt-oss-120b) |
| Groq-hosted GPT-OSS 20B | $0.17 | $0.09 | $0.36 | Not modeled | [Model pricing](https://console.groq.com/docs/model/openai/gpt-oss-20b) |

## Important limitations

- DeepSeek's listed prices change with peak/off-peak periods. This estimate uses off-peak rates only and can understate costs during peak hours.
- OpenAI Batch API prices are modeled at 50% of standard input/output/cached-input rates.
- Google batch prices are separately listed by Google and are entered directly.
- Anthropic cache-write costs are not included in the estimate. Workload inputs do not describe cache writes or TTL; the engine emits a notice.
- Providers without a confirmed batch rate are not given a batch discount.
- Long-context rates are modeled for the OpenAI entries only.
- Current DeepSeek and Groq catalogs have only two priced model entries each, not three. Do not claim those providers meet the flagship/mid/small catalog requirement until a third currently available, priced model is verified.

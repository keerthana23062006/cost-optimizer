# Model Quality Tiers

The tier field is a product heuristic, not a universal quality guarantee. The assignment requires defensible quality placements. This file cites provider descriptions and makes the remaining evidence gap visible; no model should be represented as benchmark-equivalent solely because of its tier label.

| Provider | Model | Tier | Placement reasoning and source |
|---|---|---|---|
| OpenAI | GPT 6.3 Astra | Frontier | Highest-priced flagship group in the [official pricing table](https://developers.openai.com/api/docs/pricing); price is not itself a benchmark. |
| OpenAI | GPT 6.2 Sol | Mid-tier | Middle-priced family member; [official pricing](https://developers.openai.com/api/docs/pricing). |
| OpenAI | GPT 6 Luna | Lightweight | Lowest-priced family member; [official pricing](https://developers.openai.com/api/docs/pricing). |
| Anthropic | Claude Fable 5.2 | Frontier | High-capability family placement; [official pricing and model table](https://platform.claude.com/docs/en/about-claude/pricing). |
| Anthropic | Claude Sonnet 5.5 | Mid-tier | General-purpose balance placement; [official pricing and model table](https://platform.claude.com/docs/en/about-claude/pricing). |
| Anthropic | Claude Haiku 5.5 | Lightweight | Lower-cost, high-volume family placement; [official pricing and model table](https://platform.claude.com/docs/en/about-claude/pricing). |
| Google | Gemini 4 Carbon | Frontier | Google describes Carbon for complex reasoning and software engineering; [official pricing/model descriptions](https://ai.google.dev/gemini-api/docs/pricing). |
| Google | Gemini 4 Neon | Mid-tier | General frontier-capable model at a lower price point; [official pricing/model descriptions](https://ai.google.dev/gemini-api/docs/pricing). |
| Google | Gemini Helium | Lightweight | Described for speed, efficiency, and high-volume tasks; [official pricing/model descriptions](https://ai.google.dev/gemini-api/docs/pricing). |
| Mistral | Mistral Large 4 | Frontier | Largest/high-end generalist in the current priced set; [official pricing](https://docs.mistral.ai/inference/pricing) and [model catalog](https://docs.mistral.ai/models). |
| Mistral | Mistral 5 Flash | Mid-tier | Balance of capability, speed, and cost per the [official model catalog](https://docs.mistral.ai/models). |
| Mistral | Mistral 5 Nano | Lightweight | Compact cost/latency-sensitive model per the [official model catalog](https://docs.mistral.ai/models). |
| DeepSeek | DeepSeek V4 Pro | Frontier | Pro is the higher-capability priced offering in the current [official pricing table](https://api-docs.deepseek.com/quick_start/pricing). |
| DeepSeek | DeepSeek V4.1 Flash | Lightweight | Flash is the lower-cost offering in the current [official pricing table](https://api-docs.deepseek.com/quick_start/pricing). |
| Groq | GPT-OSS 120B | Frontier | Groq documents the 120B model's agentic/reasoning use and benchmark scores on its [model page](https://console.groq.com/docs/model/openai/gpt-oss-120b). |
| Groq | GPT-OSS 20B | Lightweight | Groq describes the 20B model as cost-efficient; see its [model page](https://console.groq.com/docs/model/openai/gpt-oss-20b). |

## Task-specific application

The current engine applies these tier rules across all task types: frontier requirements only accept frontier models; good-enough accepts frontier and mid-tier; cheapest accepts any tier. This is a conservative simplification, not a task-specific benchmark ranking. The routing percentages (classification 50%, RAG 30%, chat 20%, summarisation 15%, code 10%, agentic 5%) are explicit assumptions, not measured quality results.

## Remaining catalog gap

DeepSeek and Groq currently have only two priced entries. The source pages consulted did not provide a third suitable priced model for each. Their catalogs must be expanded from official sources, or those provider groups must be described as incomplete. Do not invent prices to satisfy the requested three-model coverage.

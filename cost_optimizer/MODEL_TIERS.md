# Model Quality Tiers

The implementation uses `frontier`, `mid_tier`, and `lightweight`.

- Frontier: highest-quality placement; used when `must stay frontier`.
- Mid tier: suitable for normal quality-sensitive workloads.
- Lightweight: eligible for cheapest mode and conservative routing of easy requests.

Routing is not assumed for frontier quality.

Task-specific routing assumptions are classification 50%, RAG 30%, chat 20%, summarisation 15%, code 10%, and agentic 5%. These are product assumptions, not benchmark claims.

Before submission, each model placement must be backed by a public benchmark, leaderboard, or provider documentation link.

The live provider catalog covers six provider groups: OpenAI, Anthropic, Google, Mistral, DeepSeek, and Groq.

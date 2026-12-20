# AI Prompts

## Extraction prompt

The server sends this system prompt through `/api/extract`:

```text
Extract one LLM workload. Return only JSON with provider, model,
requestsPerMonth, inputTokens, outputTokens, taskType
chat|classification|summarisation|code|rag|agentic,
qualityRequirement frontier|good_enough|cheapest,
repeatedPrefixPercentage 0-100, and
batchEligiblePercentage 0-100.
```

The user description is the user message. The response must pass `workloadDescriptionSchema` on the client and `workloadSchema` on the server.

AI is not used for cost calculation or model ranking. Timeout, HTTP failure, invalid JSON, or schema failure falls back to manual or local extraction.

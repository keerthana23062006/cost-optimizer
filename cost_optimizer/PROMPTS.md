# AI Prompts

## Extraction prompt

The server sends this system prompt through `/api/extract`:

```text
Extract one or more distinct LLM workload lines from the description.
Return only JSON with a workloads array. Each item must have provider,
model, requestsPerMonth, inputTokens, outputTokens, taskType
chat|classification|summarisation|code|rag|agentic,
qualityRequirement frontier|good_enough|cheapest,
repeatedPrefixPercentage 0-100, and batchEligiblePercentage 0-100.
Do not invent missing numeric values; estimate them only when the text
gives enough context, otherwise use zero for percentages and conservative
token/request estimates.
```

The user description is the user message. The response must pass `extractedWorkloadsSchema` on the client and server. Every extracted field is marked AI-inferred until the user edits it, and each line must be reviewed before it is added to the calculation.

AI is not used for cost calculation or model ranking. Timeout, HTTP failure, invalid JSON, or schema failure falls back to manual or local extraction.

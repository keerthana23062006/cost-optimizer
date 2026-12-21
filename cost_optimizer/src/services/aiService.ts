import { z } from "zod";
import { modelPricing } from "../data/models";

export const workloadDescriptionSchema = z.object({
  provider: z.string().min(1),
  model: z.string().min(1),
  requestsPerMonth: z.number().finite().positive(),
  inputTokens: z.number().finite().nonnegative(),
  outputTokens: z.number().finite().nonnegative(),
  taskType: z.enum(["chat", "classification", "summarisation", "code", "rag", "agentic"]),
  qualityRequirement: z.enum(["frontier", "good_enough", "cheapest"]),
  repeatedPrefixPercentage: z.number().finite().min(0).max(100),
  batchEligiblePercentage: z.number().finite().min(0).max(100)
});

export type WorkloadDescription = z.infer<typeof workloadDescriptionSchema>;
export const extractedWorkloadsSchema = z.object({
  workloads: z.array(workloadDescriptionSchema).min(1).max(20)
});

function extractNumber(text: string, pattern: RegExp, fallback: number) {
  const match = text.match(pattern);
  if (!match) return fallback;
  const value = Number(match[1].replace(/,/g, ""));
  return Number.isFinite(value) ? value : fallback;
}

export function extractWorkloadLocally(description: string): WorkloadDescription {
  const lower = description.toLowerCase();
  const providerNames = Array.from(new Set(modelPricing.map(item => item.provider)));
  const provider = providerNames.find(name => lower.includes(name.toLowerCase())) ?? modelPricing[0].provider;
  const providerModels = modelPricing.filter(item => item.provider === provider);
  const model =
    providerModels.find(item => lower.includes(item.model.toLowerCase()))?.model ??
    providerModels[0].model;

  let taskType: WorkloadDescription["taskType"] = "chat";
  if (/(classif|categor|intent|sentiment)/.test(lower)) taskType = "classification";
  else if (/summar|report/.test(lower)) taskType = "summarisation";
  else if (/(code|software|program)/.test(lower)) taskType = "code";
  else if (/(rag|retriev|knowledge base|documents)/.test(lower)) taskType = "rag";
  else if (/(agent|tool call|workflow)/.test(lower)) taskType = "agentic";

  let qualityRequirement: WorkloadDescription["qualityRequirement"] = "good_enough";
  if (/(highest|best|frontier|maximum quality)/.test(lower)) qualityRequirement = "frontier";
  else if (/(cheap|low cost|budget|cost first)/.test(lower)) qualityRequirement = "cheapest";

  return workloadDescriptionSchema.parse({
    provider,
    model,
    requestsPerMonth: extractNumber(lower, /([\d,]+)\s+(?:[a-z-]+\s+){0,3}(?:requests?|calls?|queries?)(?:\s+per\s+(?:month|day))?/i, 50000),
    inputTokens: extractNumber(lower, /([\d,]+)\s*(?:input\s+)?tokens?(?:\s+(?:in|per request|each|per call))?/i, 2000),
    outputTokens: extractNumber(lower, /([\d,]+)\s*(?:output\s+)?tokens?(?:\s+(?:out|per request|each|per call))?/i, 500),
    taskType,
    qualityRequirement,
    repeatedPrefixPercentage: extractNumber(lower, /(\d{1,3})\s*%\s*(?:is\s+)?(?:repeated|cache|prefix)/i, 30),
    batchEligiblePercentage: extractNumber(lower, /(\d{1,3})\s*%\s*(?:is\s+)?(?:batch|asynchronous)/i, 10)
  });
}

export async function extractWorkloadWithAI(description: string): Promise<WorkloadDescription[]> {
  const response = await fetch("/api/extract", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ description })
  });

  if (!response.ok) {
    const payload = await response.json() as { error?: string };
    throw new Error(payload.error || `LLM API request failed (${response.status}).`);
  }

  const payload = await response.json() as unknown;
  const result = extractedWorkloadsSchema.safeParse(payload);
  if (!result.success) {
    throw new Error("The AI result did not pass the workload schema.");
  }
  return result.data.workloads;
}
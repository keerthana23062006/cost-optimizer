
import { useState } from "react";
import type { Workload } from "../types";
import { modelPricing } from "../data/models";
import { extractWorkloadLocally, extractWorkloadWithAI } from "../services/aiService";

const providers = Array.from(
  new Set(modelPricing.map(item => item.provider))
);

function modelsForProvider(provider: string) {
  return modelPricing
    .filter(item => item.provider === provider)
    .map(item => item.model);
}

interface Props {
  onAdd: (workload: Workload) => void;
}

function WorkloadForm({ onAdd }: Props) {
  const [provider, setProvider] = useState("");
  const [model, setModel] = useState("");

  const [requests, setRequests] = useState("");
  const [inputTokens, setInputTokens] = useState("");
  const [outputTokens, setOutputTokens] = useState("");

  const [taskType, setTaskType] = useState<Workload["taskType"] | "">("");
  const [quality, setQuality] =
    useState<Workload["qualityRequirement"] | "">("");

  const [repeatedPrefix, setRepeatedPrefix] = useState("");
  const [batchEligible, setBatchEligible] = useState("");

  const [error, setError] = useState("");
  const [description, setDescription] = useState("");
  const [aiStatus, setAiStatus] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  function handleProviderChange(value: string) {
    setProvider(value);
    setModel("");
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (
      !provider ||
      !model ||
      !taskType ||
      !quality ||
      [requests, inputTokens, outputTokens, repeatedPrefix, batchEligible]
        .some(value => value.trim() === "")
    ) {
      setError("Please complete all workload fields.");
      return;
    }

    const values = [
      requests,
      inputTokens,
      outputTokens,
      repeatedPrefix,
      batchEligible
    ].map(Number);

    const [r, input, output, repeated, batch] = values;

    if (values.some(value => !Number.isFinite(value))) {
      setError("Please enter valid numbers.");
      return;
    }

    if (r <= 0 || input < 0 || output < 0) {
      setError("Requests must be positive. Tokens cannot be negative.");
      return;
    }

    if (
      repeated < 0 || repeated > 100 ||
      batch < 0 || batch > 100
    ) {
      setError("Percentages must be between 0 and 100.");
      return;
    }

    const newWorkload: Workload = {
      id: crypto.randomUUID(),
      provider,
      model,
      requestsPerMonth: r,
      inputTokens: input,
      outputTokens: output,
      taskType: taskType as Workload["taskType"],
      qualityRequirement: quality as Workload["qualityRequirement"],
      repeatedPrefixPercentage: repeated,
      batchEligiblePercentage: batch
    };

    onAdd(newWorkload);
    setDescription("");
    setProvider("");
    setModel("");
    setRequests("");
    setInputTokens("");
    setOutputTokens("");
    setTaskType("");
    setQuality("");
    setRepeatedPrefix("");
    setBatchEligible("");
  }

  async function handleAnalyze() {
    setError("");
    setAiStatus("");
    if (!description.trim()) {
      setError("Describe the workload before analyzing it.");
      return;
    }

    setIsAnalyzing(true);
    try {
      const extracted = await extractWorkloadWithAI(description);
      applyExtractedValues(extracted);
      setAiStatus("AI extracted and validated the workload. Review it below before adding.");
    } catch (aiError) {
      try {
        const fallback = extractWorkloadLocally(description);
        applyExtractedValues(fallback);
        setAiStatus(
          `AI unavailable: ${aiError instanceof Error ? aiError.message : "Unknown error."} Local fallback values are ready to edit manually.`
        );
      } catch {
        setError("The AI and local fallback could not create valid workload details.");
      }
    } finally {
      setIsAnalyzing(false);
    }
  }

  function applyExtractedValues(extracted: {
    provider: string;
    model: string;
    requestsPerMonth: number;
    inputTokens: number;
    outputTokens: number;
    taskType: Workload["taskType"];
    qualityRequirement: Workload["qualityRequirement"];
    repeatedPrefixPercentage: number;
    batchEligiblePercentage: number;
  }) {
    const nextProvider = providers.includes(extracted.provider)
      ? extracted.provider
      : modelPricing[0].provider;
    const nextModels = modelsForProvider(nextProvider);
    setProvider(nextProvider);
    setModel(nextModels.includes(extracted.model) ? extracted.model : nextModels[0]);
    setRequests(String(extracted.requestsPerMonth));
    setInputTokens(String(extracted.inputTokens));
    setOutputTokens(String(extracted.outputTokens));
    setTaskType(extracted.taskType);
    setQuality(extracted.qualityRequirement);
    setRepeatedPrefix(String(extracted.repeatedPrefixPercentage));
    setBatchEligible(String(extracted.batchEligiblePercentage));
  }

  return (
    <form className="workload-form" onSubmit={handleSubmit}>
      <div className="form-heading">
        <div>
          <span className="eyebrow">WORKLOAD INPUT</span>
          <h2>Describe your AI usage</h2>
        </div>
        <span className="step-badge">Step 1 of 2</span>
      </div>

      <label htmlFor="workload-description">Plain-English description</label>
      <textarea
        id="workload-description"
        rows={5}
        value={description}
        placeholder="Example: We run 50,000 chat requests per month using 2,000 input tokens and 500 output tokens. 30% have a repeated prefix."
        onChange={e => setDescription(e.target.value)}
      />
      <button
        type="button"
        className="analyze-button"
        onClick={handleAnalyze}
        disabled={isAnalyzing}
      >
        {isAnalyzing ? "Analyzing workload..." : "Extract workload with AI"}
      </button>
      {aiStatus && <p className="ai-status" role="status">{aiStatus}</p>}

      <div className="review-divider">
        <span>Review & edit details</span>
      </div>

      <label>AI Provider</label>
      <select
        value={provider}
        onChange={e => handleProviderChange(e.target.value)}
      >
        <option value="">Select a provider</option>
        {providers.map(item => (
          <option key={item} value={item}>{item}</option>
        ))}
      </select>

      <label>AI Model</label>
      <select
        value={model}
        onChange={e => setModel(e.target.value)}
        disabled={!provider}
      >
        <option value="">Select a model</option>
        {modelsForProvider(provider).map(item => (
          <option key={item} value={item}>{item}</option>
        ))}
      </select>

      <label>Requests per month</label>
      <input
        type="number"
        min="1"
        placeholder="Enter requests per month"
        value={requests}
        onChange={e => setRequests(e.target.value)}
      />

      <label>Input tokens per request</label>
      <input
        type="number"
        min="0"
        placeholder="Enter input tokens"
        value={inputTokens}
        onChange={e => setInputTokens(e.target.value)}
      />

      <label>Output tokens per request</label>
      <input
        type="number"
        min="0"
        placeholder="Enter output tokens"
        value={outputTokens}
        onChange={e => setOutputTokens(e.target.value)}
      />

      <label>Task type</label>
      <select
        value={taskType}
        onChange={e =>
          setTaskType(e.target.value as Workload["taskType"])
        }
      >
        <option value="">Select task type</option>
        <option value="chat">Chat</option>
        <option value="classification">Classification</option>
        <option value="summarisation">Summarisation</option>
        <option value="code">Code generation</option>
        <option value="rag">RAG</option>
        <option value="agentic">Agentic</option>
      </select>

      <label>Quality requirement</label>
      <select
        value={quality}
        onChange={e =>
          setQuality(
            e.target.value as Workload["qualityRequirement"]
          )
        }
      >
        <option value="">Select quality requirement</option>
        <option value="frontier">Frontier quality</option>
        <option value="good_enough">Good enough</option>
        <option value="cheapest">Cheapest possible</option>
      </select>

      <label>Repeated prefix (%)</label>
      <input
        type="number"
        min="0"
        max="100"
        placeholder="Enter 0-100"
        value={repeatedPrefix}
        onChange={e => setRepeatedPrefix(e.target.value)}
      />

      <label>Batch eligible requests (%)</label>
      <input
        type="number"
        min="0"
        max="100"
        placeholder="Enter 0-100"
        value={batchEligible}
        onChange={e => setBatchEligible(e.target.value)}
      />

      {error && <p className="error">{error}</p>}

      <button type="submit">Add workload</button>
    </form>
  );
}

export default WorkloadForm;

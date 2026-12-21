
import { useState } from "react";
import type { Workload } from "../types";
import { modelPricing } from "../data/models";
import {
  extractWorkloadLocally,
  extractWorkloadWithAI,
  type WorkloadDescription
} from "../services/aiService";

type PendingWorkload = WorkloadDescription & {
  draftId: string;
  source: "AI" | "Local fallback";
};
type WorkloadField = keyof WorkloadDescription;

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
  const [pendingWorkloads, setPendingWorkloads] = useState<PendingWorkload[]>([]);
  const [selectedDraftId, setSelectedDraftId] = useState("");
  const [inferenceSource, setInferenceSource] = useState<PendingWorkload["source"] | null>(null);
  const [inferredFields, setInferredFields] = useState<Set<WorkloadField>>(
    new Set()
  );

  function markFieldEdited(field: WorkloadField) {
    setInferredFields(previous => {
      const next = new Set(previous);
      next.delete(field);
      return next;
    });
  }

  function fieldLabel(label: string, field: WorkloadField) {
    return (
      <label>
        {label}
        {inferredFields.has(field) && (
          <span className="inferred-label">
            · {inferenceSource === "AI" ? "AI-inferred, review" : "Local fallback, review"}
          </span>
        )}
      </label>
    );
  }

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
    if (selectedDraftId) {
      setPendingWorkloads(previous =>
        previous.filter(item => item.draftId !== selectedDraftId)
      );
    }
    setSelectedDraftId("");
    setInferenceSource(null);
    setInferredFields(new Set());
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
      const drafts = extracted.map(item => ({
        ...item,
        draftId: crypto.randomUUID(),
        source: "AI" as const
      }));
      setPendingWorkloads(drafts);
      applyExtractedValues(drafts[0]);
      setAiStatus(
        `Extracted ${drafts.length} workload line${drafts.length === 1 ? "" : "s"}. Review each inferred line before adding it.`
      );
    } catch (aiError) {
      try {
        const fallback = extractWorkloadLocally(description);
        const draft = {
          ...fallback,
          draftId: crypto.randomUUID(),
          source: "Local fallback" as const
        };
        setPendingWorkloads([draft]);
        applyExtractedValues(draft);
        setAiStatus(
          `AI unavailable: ${aiError instanceof Error ? aiError.message : "Unknown error."} Local fallback values are ready to edit manually.`
        );
      } catch (fallbackError) {
        setError(
          `AI extraction failed and local fallback could not create valid workload details: ${fallbackError instanceof Error ? fallbackError.message : "Unknown error."}`
        );
      }
    } finally {
      setIsAnalyzing(false);
    }
  }

  function applyExtractedValues(extracted: PendingWorkload) {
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
    setSelectedDraftId(extracted.draftId);
    setInferenceSource(extracted.source);
    setInferredFields(new Set([
      "provider",
      "model",
      "requestsPerMonth",
      "inputTokens",
      "outputTokens",
      "taskType",
      "qualityRequirement",
      "repeatedPrefixPercentage",
      "batchEligiblePercentage"
    ]));
  }

  function reviewPendingWorkload(extracted: PendingWorkload) {
    if (selectedDraftId && selectedDraftId !== extracted.draftId) {
      const current = pendingWorkloads.find(item => item.draftId === selectedDraftId);
      if (current) {
        setPendingWorkloads(previous => previous.map(item =>
          item.draftId === selectedDraftId
            ? {
                ...item,
                provider,
                model,
                requestsPerMonth: Number(requests),
                inputTokens: Number(inputTokens),
                outputTokens: Number(outputTokens),
                taskType: taskType || current.taskType,
                qualityRequirement: quality || current.qualityRequirement,
                repeatedPrefixPercentage: Number(repeatedPrefix),
                batchEligiblePercentage: Number(batchEligible)
              }
            : item
        ));
      }
    }
    applyExtractedValues(extracted);
  }

  function removePendingWorkload(draftId: string) {
    const remaining = pendingWorkloads.filter(item => item.draftId !== draftId);
    setPendingWorkloads(remaining);
    if (selectedDraftId === draftId) {
      setSelectedDraftId("");
      setInferenceSource(null);
      setInferredFields(new Set());
    }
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

      {fieldLabel("AI Provider", "provider")}
      <select
        value={provider}
        onChange={e => {
          handleProviderChange(e.target.value);
          markFieldEdited("provider");
          markFieldEdited("model");
        }}
      >
        <option value="">Select a provider</option>
        {providers.map(item => (
          <option key={item} value={item}>{item}</option>
        ))}
      </select>

      {fieldLabel("AI Model", "model")}
      <select
        value={model}
        onChange={e => {
          setModel(e.target.value);
          markFieldEdited("model");
        }}
        disabled={!provider}
      >
        <option value="">Select a model</option>
        {modelsForProvider(provider).map(item => (
          <option key={item} value={item}>{item}</option>
        ))}
      </select>

      {fieldLabel("Requests per month", "requestsPerMonth")}
      <input
        type="number"
        min="1"
        placeholder="Enter requests per month"
        value={requests}
        onChange={e => {
          setRequests(e.target.value);
          markFieldEdited("requestsPerMonth");
        }}
      />

      {fieldLabel("Input tokens per request", "inputTokens")}
      <input
        type="number"
        min="0"
        placeholder="Enter input tokens"
        value={inputTokens}
        onChange={e => {
          setInputTokens(e.target.value);
          markFieldEdited("inputTokens");
        }}
      />

      {fieldLabel("Output tokens per request", "outputTokens")}
      <input
        type="number"
        min="0"
        placeholder="Enter output tokens"
        value={outputTokens}
        onChange={e => {
          setOutputTokens(e.target.value);
          markFieldEdited("outputTokens");
        }}
      />

      {fieldLabel("Task type", "taskType")}
      <select
        value={taskType}
        onChange={e => {
          setTaskType(e.target.value as Workload["taskType"]);
          markFieldEdited("taskType");
        }}
      >
        <option value="">Select task type</option>
        <option value="chat">Chat</option>
        <option value="classification">Classification</option>
        <option value="summarisation">Summarisation</option>
        <option value="code">Code generation</option>
        <option value="rag">RAG</option>
        <option value="agentic">Agentic</option>
      </select>

      {fieldLabel("Quality requirement", "qualityRequirement")}
      <select
        value={quality}
        onChange={e => {
          setQuality(e.target.value as Workload["qualityRequirement"]);
          markFieldEdited("qualityRequirement");
        }}
      >
        <option value="">Select quality requirement</option>
        <option value="frontier">Frontier quality</option>
        <option value="good_enough">Good enough</option>
        <option value="cheapest">Cheapest possible</option>
      </select>

      {fieldLabel("Repeated prefix (%)", "repeatedPrefixPercentage")}
      <input
        type="number"
        min="0"
        max="100"
        placeholder="Enter 0-100"
        value={repeatedPrefix}
        onChange={e => {
          setRepeatedPrefix(e.target.value);
          markFieldEdited("repeatedPrefixPercentage");
        }}
      />

      {fieldLabel("Batch eligible requests (%)", "batchEligiblePercentage")}
      <input
        type="number"
        min="0"
        max="100"
        placeholder="Enter 0-100"
        value={batchEligible}
        onChange={e => {
          setBatchEligible(e.target.value);
          markFieldEdited("batchEligiblePercentage");
        }}
      />

      {error && <p className="error">{error}</p>}

      {pendingWorkloads.length > 0 && (
        <section className="extracted-workloads" aria-label="Extracted workload lines">
          <h3>Extracted lines — review before adding</h3>
          {pendingWorkloads.map((item, index) => (
            <div className="extracted-workload" key={item.draftId}>
              <span>
                {index + 1}. {item.provider} / {item.model} ·{" "}
                {item.requestsPerMonth.toLocaleString()} requests/month
              </span>
              <button
                type="button"
                onClick={() => reviewPendingWorkload(item)}
              >
                {selectedDraftId === item.draftId ? "Currently reviewing" : "Review and edit"}
              </button>
              <button
                type="button"
                onClick={() => removePendingWorkload(item.draftId)}
              >
                Remove line
              </button>
            </div>
          ))}
        </section>
      )}

      <button type="submit">
        {selectedDraftId ? "Review and add workload" : "Add workload"}
      </button>
    </form>
  );
}

export default WorkloadForm;

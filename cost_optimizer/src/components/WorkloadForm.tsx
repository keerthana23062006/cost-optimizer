
import { useState } from "react";
import type { Workload } from "../types";
import { providers, modelsByProvider } from "../data/models";

interface Props {
  onAdd: (workload: Workload) => void;
}

function WorkloadForm({ onAdd }: Props) {
  const [provider, setProvider] = useState("OpenAI");
  const [model, setModel] = useState(
    modelsByProvider["OpenAI"][0]
  );

  const [requests, setRequests] = useState("50000");
  const [inputTokens, setInputTokens] = useState("2000");
  const [outputTokens, setOutputTokens] = useState("500");

  const [taskType, setTaskType] = useState<Workload["taskType"]>("chat");
  const [quality, setQuality] =
    useState<Workload["qualityRequirement"]>("good_enough");

  const [repeatedPrefix, setRepeatedPrefix] = useState("30");
  const [batchEligible, setBatchEligible] = useState("10");

  const [error, setError] = useState("");

  function handleProviderChange(value: string) {
    setProvider(value);
    setModel(modelsByProvider[value][0]);
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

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
      taskType,
      qualityRequirement: quality,
      repeatedPrefixPercentage: repeated,
      batchEligiblePercentage: batch
    };

    onAdd(newWorkload);
  }

  return (
    <form className="workload-form" onSubmit={handleSubmit}>
      <h2>Add a workload</h2>

      <label>AI Provider</label>
      <select
        value={provider}
        onChange={e => handleProviderChange(e.target.value)}
      >
        {providers.map(item => (
          <option key={item} value={item}>{item}</option>
        ))}
      </select>

      <label>AI Model</label>
      <select
        value={model}
        onChange={e => setModel(e.target.value)}
      >
        {modelsByProvider[provider].map(item => (
          <option key={item} value={item}>{item}</option>
        ))}
      </select>

      <label>Requests per month</label>
      <input
        type="number"
        min="1"
        value={requests}
        onChange={e => setRequests(e.target.value)}
      />

      <label>Input tokens per request</label>
      <input
        type="number"
        min="0"
        value={inputTokens}
        onChange={e => setInputTokens(e.target.value)}
      />

      <label>Output tokens per request</label>
      <input
        type="number"
        min="0"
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
        <option value="frontier">Frontier quality</option>
        <option value="good_enough">Good enough</option>
        <option value="cheapest">Cheapest possible</option>
      </select>

      <label>Repeated prefix (%)</label>
      <input
        type="number"
        min="0"
        max="100"
        value={repeatedPrefix}
        onChange={e => setRepeatedPrefix(e.target.value)}
      />

      <label>Batch eligible requests (%)</label>
      <input
        type="number"
        min="0"
        max="100"
        value={batchEligible}
        onChange={e => setBatchEligible(e.target.value)}
      />

      {error && <p className="error">{error}</p>}

      <button type="submit">Add workload</button>
    </form>
  );
}

export default WorkloadForm;

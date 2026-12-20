
import { useEffect, useState } from "react";
import type { Workload } from "./types";
import WorkloadForm from "./components/WorkloadForm";
import WorkloadCard from "./components/WorkloadCard";
import CostSummary from "./components/CostSummary";
import { calculateWorkloadCostSummary } from "./utils/workloadCostSummary";
import { compareModels } from "./utils/modelComparison";
import "./App.css";

function App() {
  const [workloads, setWorkloads] = useState<Workload[]>(() => {
    try {
      const saved = localStorage.getItem("llm-workloads");
      return saved ? JSON.parse(saved) as Workload[] : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(
      "llm-workloads",
      JSON.stringify(workloads)
    );
  }, [workloads]);

  function addWorkload(workload: Workload) {
    setWorkloads(previous => [...previous, workload]);
  }

  function deleteWorkload(id: string) {
    setWorkloads(previous =>
      previous.filter(item => item.id !== id)
    );
  }

  const costSummary = calculateWorkloadCostSummary(workloads);
  const recommendations = workloads.map(workload => {
    let alternatives: ReturnType<typeof compareModels> = [];
    try {
      alternatives = compareModels(workload);
    } catch {
      alternatives = [];
    }
    return {
      workload,
      recommended: alternatives[0],
      optimizedMonthlyCost: alternatives[0]?.monthlyCost ?? 0
    };
  });
  const optimizedCost = recommendations.reduce(
    (total, item) => total + item.optimizedMonthlyCost,
    0
  );

  return (
    <main className="container">
      <header>
        <h1>LLM Cost Optimizer</h1>
        <p>Understand and optimize your monthly AI costs.</p>
      </header>

      <WorkloadForm onAdd={addWorkload} />

      {workloads.length > 0 &&
        costSummary.unavailableWorkloads.length === 0 && (
          <CostSummary
            totalCost={costSummary.totalCost}
            totalInputCost={costSummary.totalInputCost}
            totalOutputCost={costSummary.totalOutputCost}
            optimizedCost={optimizedCost}
            recommendations={recommendations}
          />
        )}

      {costSummary.unavailableWorkloads.length > 0 && (
        <div className="error" role="alert">
          <p>Unable to calculate a complete monthly estimate:</p>
          <ul>
            {costSummary.unavailableWorkloads.map(item => (
              <li key={item.id}>
                {item.provider} / {item.model}: {item.reason}
              </li>
            ))}
          </ul>
        </div>
      )}

      <section className="workload-section">
        <h2>Your Workloads ({workloads.length})</h2>

        {workloads.length === 0 ? (
          <p>No workloads added yet. Add your first workload above.</p>
        ) : (
          <div className="workload-list">
            {workloads.map(workload => (
              <WorkloadCard
                key={workload.id}
                workload={workload}
                onDelete={deleteWorkload}
              />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default App;

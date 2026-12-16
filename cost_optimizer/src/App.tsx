
import { useEffect, useState } from "react";
import type { Workload } from "./types";
import WorkloadForm from "./components/WorkloadForm";
import WorkloadCard from "./components/WorkloadCard";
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

  return (
    <main className="container">
      <header>
        <h1>LLM Cost Optimizer</h1>
        <p>Understand and optimize your monthly AI costs.</p>
      </header>

      <WorkloadForm onAdd={addWorkload} />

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

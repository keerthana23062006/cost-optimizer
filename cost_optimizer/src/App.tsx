
import { useEffect, useState } from "react";
import type { Workload } from "./types";
import WorkloadForm from "./components/WorkloadForm";
import WorkloadCard from "./components/WorkloadCard";
import CostSummary from "./components/CostSummary";
import ReportCapture from "./components/ReportCapture";
import { calculateWorkloadCostSummary } from "./utils/workloadCostSummary";
import { calculateOptimizationSummary } from "./utils/modelComparison";
import "./App.css";

interface PublicReportData {
  id: string;
  createdAt: string;
  workloads: Workload[];
  currentMonthlyCost: number;
  optimizedMonthlyCost: number;
  monthlySavings: number;
  annualSavings: number;
}

function PublicReport({ reportId }: { reportId: string }) {
  const [report, setReport] = useState<PublicReportData | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/reports/${reportId}`)
      .then(async response => {
        if (!response.ok) throw new Error("This report could not be found.");
        return await response.json() as PublicReportData;
      })
      .then(setReport)
      .catch((caught: unknown) =>
        setError(caught instanceof Error ? caught.message : "Could not load report.")
      );
  }, [reportId]);

  const formatMoney = (value: number) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD"
    }).format(value);

  if (error) return <main className="container"><p className="error" role="alert">{error}</p></main>;
  if (!report) return <main className="container"><p>Loading report...</p></main>;

  return (
    <main className="container">
      <header>
        <h1>LLM Cost Optimizer Report</h1>
        <p>Public savings estimate</p>
      </header>
      <section className="cost-summary">
        <div className="cost-overview">
          <div className="cost-current">
            <p>Current monthly cost</p>
            <h1>{formatMoney(report.currentMonthlyCost)}</h1>
          </div>
          <div className="cost-optimized">
            <p>Optimized monthly cost</p>
            <h1>{formatMoney(report.optimizedMonthlyCost)}</h1>
            <span>{formatMoney(report.monthlySavings)} per month · {formatMoney(report.annualSavings)} per year</span>
          </div>
        </div>
        <h2>Workloads</h2>
        <div className="workload-list">
          {report.workloads.map(workload => (
            <article className="workload-card" key={workload.id}>
              <h3>{workload.provider} / {workload.model}</h3>
              <p>{workload.requestsPerMonth.toLocaleString()} requests/month</p>
              <p>{workload.inputTokens.toLocaleString()} input · {workload.outputTokens.toLocaleString()} output tokens</p>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}

function App() {
  const reportMatch = window.location.pathname.match(/^\/report\/([^/]+)$/);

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
  let optimization;
  try {
    optimization = calculateOptimizationSummary(workloads);
  } catch {
    optimization = undefined;
  }
  const recommendations = optimization?.recommendations.map(item => ({
    workload: item.workload,
    recommended: item.recommended,
    alternatives: item.alternatives,
    optimizedMonthlyCost: item.leverSavings.optimizedMonthlyCost,
    monthlySavings: item.leverSavings.monthlySavings,
    reason: `${item.recommended.displayName} is the lowest-cost eligible option for this quality requirement.`
  })) ?? [];
  const optimizedCost = optimization?.optimizedCost ?? 0;

  if (reportMatch) {
    return <PublicReport reportId={reportMatch[1]} />;
  }

  return (
    <main className="container">
      <header>
        <h1>LLM Cost Optimizer</h1>
        <p>Understand and optimize your monthly AI costs.</p>
      </header>

      <WorkloadForm onAdd={addWorkload} />

      {workloads.length > 0 &&
        costSummary.unavailableWorkloads.length === 0 && (
          <>
            <CostSummary
              totalCost={costSummary.totalCost}
              totalInputCost={costSummary.totalInputCost}
              totalOutputCost={costSummary.totalOutputCost}
              optimizedCost={optimizedCost}
              recommendations={recommendations}
              annualSavings={optimization?.annualSavings ?? 0}
              leverSavings={optimization?.leverSavings}
            />
            <ReportCapture
              workloads={workloads}
              currentMonthlyCost={costSummary.totalCost}
              optimizedMonthlyCost={optimizedCost}
              monthlySavings={Math.max(0, costSummary.totalCost - optimizedCost)}
              annualSavings={Math.max(0, costSummary.totalCost - optimizedCost) * 12}
            />
          </>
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

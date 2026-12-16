
import type { Workload } from "../types";

interface Props {
  workload: Workload;
  onDelete: (id: string) => void;
}

function WorkloadCard({ workload, onDelete }: Props) {
  return (
    <div className="workload-card">
      <div className="card-heading">
        <h3>{workload.provider}</h3>
        <button
          type="button"
          className="delete-button"
          onClick={() => onDelete(workload.id)}
        >
          Delete
        </button>
      </div>

      <p><strong>Model:</strong> {workload.model}</p>
      <p><strong>Requests/month:</strong> {workload.requestsPerMonth.toLocaleString()}</p>
      <p><strong>Input tokens:</strong> {workload.inputTokens.toLocaleString()}</p>
      <p><strong>Output tokens:</strong> {workload.outputTokens.toLocaleString()}</p>
      <p><strong>Task:</strong> {workload.taskType}</p>
      <p><strong>Quality:</strong> {workload.qualityRequirement}</p>
      <p><strong>Repeated prefix:</strong> {workload.repeatedPrefixPercentage}%</p>
      <p><strong>Batch eligible:</strong> {workload.batchEligiblePercentage}%</p>
    </div>
  );
}

export default WorkloadCard;

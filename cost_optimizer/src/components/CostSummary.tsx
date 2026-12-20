
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import type { Workload } from "../types";

interface Props {
  totalCost: number;
  totalInputCost: number;
  totalOutputCost: number;
  optimizedCost: number;
  recommendations: Array<{
    workload: Workload;
    recommended: {
      provider: string;
      model: string;
      monthlyCost: number;
      monthlySavings: number;
      savingsPercentage: number;
    } | undefined;
  }>;
}

function CostSummary({
  totalCost,
  totalInputCost,
  totalOutputCost,
  optimizedCost,
  recommendations
}: Props) {
  const formatMoney = (value: number) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD"
    }).format(value);

  const savings = Math.max(0, totalCost - optimizedCost);
  const savingsPercentage = totalCost > 0 ? (savings / totalCost) * 100 : 0;
  const chartData = [
    { name: "Current", cost: totalCost, fill: "#94a3b8" },
    { name: "Optimized", cost: optimizedCost, fill: "#4338ca" }
  ];

  return (
    <section className="cost-summary">
      <div className="dashboard-heading">
        <div>
          <span className="eyebrow">OPTIMIZATION RESULTS</span>
          <h2>Monthly Cost Dashboard</h2>
        </div>
        <span className="savings-badge">{savingsPercentage.toFixed(0)}% potential savings</span>
      </div>

      <div className="cost-overview">
        <div className="cost-current">
          <p>Current monthly cost</p>
          <h1>{formatMoney(totalCost)}</h1>
          <span>{formatMoney(totalInputCost)} input + {formatMoney(totalOutputCost)} output</span>
        </div>
        <div className="cost-optimized">
          <p>Optimized monthly cost</p>
          <h1>{formatMoney(optimizedCost)}</h1>
          <span>{formatMoney(savings)} saved per month</span>
        </div>
      </div>

      <div className="dashboard-grid">
        <div className="chart-card">
          <h3>Cost comparison</h3>
          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 12, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(value: number) => `$${value}`}
                />
                <Tooltip formatter={(value) => formatMoney(Number(value))} />
                <Bar dataKey="cost" radius={[8, 8, 0, 0]} barSize={72}>
                  {chartData.map(entry => (
                    <Cell key={entry.name} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="recommendations-card">
          <h3>Recommended models</h3>
          {recommendations.map(({ workload, recommended }) => (
            <div className="recommendation" key={workload.id}>
              <div>
                <strong>{recommended?.model ?? workload.model}</strong>
                <p>{recommended?.provider ?? workload.provider}</p>
              </div>
              <div className="recommendation-saving">
                <strong>{formatMoney(recommended?.monthlyCost ?? 0)}</strong>
                <span>/month</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default CostSummary;

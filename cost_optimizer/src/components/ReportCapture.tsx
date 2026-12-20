import { useState, type FormEvent } from "react";
import type { Workload } from "../types";

interface Props {
  workloads: Workload[];
  currentMonthlyCost: number;
  optimizedMonthlyCost: number;
  monthlySavings: number;
  annualSavings: number;
}

function ReportCapture({
  workloads,
  currentMonthlyCost,
  optimizedMonthlyCost,
  monthlySavings,
  annualSavings
}: Props) {
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [spendBand, setSpendBand] = useState("unknown");
  const [website, setWebsite] = useState("");
  const [status, setStatus] = useState("");
  const [reportUrl, setReportUrl] = useState("");
  const [loading, setLoading] = useState(false);

  async function copyReportUrl() {
    if (!reportUrl) return;
    try {
      await navigator.clipboard.writeText(reportUrl);
      setStatus("Public report link copied.");
    } catch {
      setStatus(`Copy this link: ${reportUrl}`);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setStatus("");
    try {
      const reportResponse = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workloads,
          currentMonthlyCost,
          optimizedMonthlyCost,
          monthlySavings,
          annualSavings
        })
      });
      if (!reportResponse.ok) throw new Error("Could not create report.");
      const report = await reportResponse.json() as { id: string; url: string };
      const publicUrl = `${window.location.origin}${report.url}`;
      setReportUrl(publicUrl);

      const leadResponse = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reportId: report.id,
          email,
          company: company || undefined,
          role: role || undefined,
          spendBand,
          website: website || undefined
        })
      });
      const lead = await leadResponse.json() as { message?: string; error?: string };
      if (!leadResponse.ok) {
        setStatus(`Report created, but lead capture failed: ${lead.error || "Unknown error"}`);
      } else {
        setStatus(lead.message || "Report saved.");
      }
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Could not save report.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="report-capture">
      <div>
        <span className="eyebrow">SAVE YOUR REPORT</span>
        <h2>Keep and share this estimate</h2>
      </div>
      <form onSubmit={submit}>
        <label htmlFor="lead-email">Email</label>
        <input
          id="lead-email"
          type="email"
          required
          maxLength={254}
          value={email}
          onChange={event => setEmail(event.target.value)}
        />
        <label htmlFor="lead-company">Company (optional)</label>
        <input
          id="lead-company"
          maxLength={120}
          value={company}
          onChange={event => setCompany(event.target.value)}
        />
        <label htmlFor="lead-role">Role (optional)</label>
        <input
          id="lead-role"
          maxLength={120}
          value={role}
          onChange={event => setRole(event.target.value)}
        />
        <label htmlFor="lead-spend">Monthly LLM spend</label>
        <select
          id="lead-spend"
          value={spendBand}
          onChange={event => setSpendBand(event.target.value)}
        >
          <option value="unknown">Prefer not to say</option>
          <option value="under_100">Under $100</option>
          <option value="100_1000">$100-$1,000</option>
          <option value="1000_10000">$1,000-$10,000</option>
          <option value="10000_plus">$10,000+</option>
        </select>
        <input
          className="honeypot"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          value={website}
          onChange={event => setWebsite(event.target.value)}
        />
        <button type="submit" disabled={loading}>
          {loading ? "Saving..." : "Save and email report"}
        </button>
      </form>
      {status && <p className="ai-status" role="status">{status}</p>}
      {reportUrl && (
        <p>
          <a href={reportUrl}>Open public report</a>
          {" · "}
          <button type="button" className="copy-link-button" onClick={copyReportUrl}>
            Copy link
          </button>
        </p>
      )}
    </section>
  );
}

export default ReportCapture;

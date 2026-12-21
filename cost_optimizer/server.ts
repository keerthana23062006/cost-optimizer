import "dotenv/config";
import express, { type Request, type Response, type NextFunction } from "express";
import { DatabaseSync } from "node:sqlite";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { z } from "zod";

const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "256kb" }));

const db = new DatabaseSync(
  process.env.DATABASE_PATH || path.join(process.cwd(), "cost-optimizer.sqlite")
);
db.exec(`
  CREATE TABLE IF NOT EXISTS reports (
    id TEXT PRIMARY KEY,
    created_at TEXT NOT NULL,
    public_json TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS leads (
    id TEXT PRIMARY KEY,
    report_id TEXT,
    email TEXT NOT NULL,
    company TEXT,
    role TEXT,
    spend_band TEXT,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS abuse_usage (
    key TEXT PRIMARY KEY,
    date TEXT NOT NULL,
    ip_calls INTEGER NOT NULL DEFAULT 0,
    ai_calls INTEGER NOT NULL DEFAULT 0,
    estimated_cost REAL NOT NULL DEFAULT 0
  );
`);

const reportSchema = z.object({
  workloads: z.array(z.object({
    id: z.string(),
    provider: z.string(),
    model: z.string(),
    requestsPerMonth: z.number().positive(),
    inputTokens: z.number().nonnegative(),
    outputTokens: z.number().nonnegative(),
    taskType: z.enum(["chat", "classification", "summarisation", "code", "rag", "agentic"]),
    qualityRequirement: z.enum(["frontier", "good_enough", "cheapest"]),
    repeatedPrefixPercentage: z.number().min(0).max(100),
    batchEligiblePercentage: z.number().min(0).max(100)
  })).min(1).max(20),
  currentMonthlyCost: z.number().nonnegative(),
  optimizedMonthlyCost: z.number().nonnegative(),
  monthlySavings: z.number().nonnegative(),
  annualSavings: z.number().nonnegative()
});

const leadSchema = z.object({
  reportId: z.string().min(1).optional(),
  email: z.string().trim().email().max(254),
  company: z.string().trim().max(120).optional(),
  role: z.string().trim().max(120).optional(),
  spendBand: z.enum(["under_100", "100_1000", "1000_10000", "10000_plus", "unknown"]).optional(),
  website: z.string().trim().max(200).optional()
});

const workloadSchema = z.object({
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
const extractedWorkloadsSchema = z.object({
  workloads: z.array(workloadSchema).min(1).max(20)
});

function today() {
  return new Date().toISOString().slice(0, 10);
}

function clientIp(req: Request) {
  const forwarded = req.header("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || req.ip || "unknown";
}

function abuseTracker(category: "lead" | "ai") {
  return (req: Request, res: Response, next: NextFunction) => {
    const ip = clientIp(req);
    const key = `${category}:${ip}`;
    const date = today();
    const row = db.prepare("SELECT ip_calls, ai_calls, estimated_cost FROM abuse_usage WHERE key = ? AND date = ?")
      .get(key, date) as { ip_calls: number; ai_calls: number; estimated_cost: number } | undefined;
    const calls = row?.ip_calls ?? 0;
    const limit = category === "lead" ? 10 : 20;
    if (calls >= limit) {
      res.status(429).json({ error: "Rate limit exceeded. Please try again tomorrow." });
      return;
    }

    if (row) {
      db.prepare("UPDATE abuse_usage SET ip_calls = ip_calls + 1 WHERE key = ? AND date = ?")
        .run(key, date);
    } else {
      db.prepare("INSERT INTO abuse_usage (key, date, ip_calls, ai_calls, estimated_cost) VALUES (?, ?, 1, 0, 0)")
        .run(key, date);
    }
    next();
  };
}

app.post("/api/reports", (req, res) => {
  const parsed = reportSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid report data.", details: parsed.error.flatten() });
    return;
  }

  const id = randomUUID();
  const publicReport = {
    id,
    createdAt: new Date().toISOString(),
    workloads: parsed.data.workloads.map(({ id: workloadId, provider, model, requestsPerMonth, inputTokens, outputTokens, taskType, qualityRequirement, repeatedPrefixPercentage, batchEligiblePercentage }) => ({
      id: workloadId,
      provider,
      model,
      requestsPerMonth,
      inputTokens,
      outputTokens,
      taskType,
      qualityRequirement,
      repeatedPrefixPercentage,
      batchEligiblePercentage
    })),
    currentMonthlyCost: parsed.data.currentMonthlyCost,
    optimizedMonthlyCost: parsed.data.optimizedMonthlyCost,
    monthlySavings: parsed.data.monthlySavings,
    annualSavings: parsed.data.annualSavings
  };
  db.prepare("INSERT INTO reports (id, created_at, public_json) VALUES (?, ?, ?)")
    .run(id, publicReport.createdAt, JSON.stringify(publicReport));
  res.status(201).json({ id, url: `/report/${id}`, ogImageUrl: `/report/${id}.svg` });
});

app.get("/api/reports/:id", (req, res) => {
  const row = db.prepare("SELECT public_json FROM reports WHERE id = ?").get(req.params.id) as
    | { public_json: string }
    | undefined;
  if (!row) {
    res.status(404).json({ error: "Report not found." });
    return;
  }
  res.json(JSON.parse(row.public_json));
});

app.post("/api/leads", abuseTracker("lead"), async (req, res) => {
  const parsed = leadSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid lead details.", details: parsed.error.flatten() });
    return;
  }
  if (parsed.data.website) {
    res.status(400).json({ error: "Submission rejected." });
    return;
  }

  const id = randomUUID();
  db.prepare(
    "INSERT INTO leads (id, report_id, email, company, role, spend_band, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
  ).run(
    id,
    parsed.data.reportId ?? null,
    parsed.data.email,
    parsed.data.company ?? null,
    parsed.data.role ?? null,
    parsed.data.spendBand ?? null,
    new Date().toISOString()
  );

  let emailResult = { sent: false };
  try {
    emailResult = await awaitSendEmail(parsed.data.email, parsed.data.reportId);
  } catch (error) {
    console.error("Report email delivery failed:", error);
    emailResult = { sent: false };
  }
  res.status(201).json({
    id,
    emailSent: emailResult.sent,
    message: emailResult.sent
      ? "Report saved. Check your email for the link."
      : "Report saved, but email delivery is not configured or failed."
  });
});

async function awaitSendEmail(email: string, reportId?: string) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  const appUrl =
    process.env.APP_URL || process.env.RENDER_EXTERNAL_URL || "http://localhost:4174";
  if (!apiKey || !from || !reportId) return { sent: false };

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      from,
      to: [email],
      subject: "Your LLM Cost Optimizer report",
      html: `<p>Your report is ready:</p><p><a href="${appUrl}/report/${reportId}">${appUrl}/report/${reportId}</a></p>`
    })
  });
  return { sent: response.ok };
}

app.post("/api/extract", abuseTracker("ai"), async (req, res) => {
  const description = typeof req.body?.description === "string"
    ? req.body.description.trim()
    : "";
  if (!description) {
    res.status(400).json({ error: "Description is required." });
    return;
  }
  if (description.length > 4000) {
    res.status(413).json({ error: "Description is limited to 4000 characters." });
    return;
  }

  const apiUrl = process.env.LLM_API_URL;
  const apiKey = process.env.LLM_API_KEY;
  const model = process.env.LLM_MODEL || "gpt-4o-mini";
  if (!apiUrl || !apiKey) {
    res.status(503).json({ error: "LLM API is not configured. Use the manual form." });
    return;
  }

  const ip = clientIp(req);
  const key = `ai:${ip}`;
  const date = today();
  const aiRow = db.prepare("SELECT ai_calls, estimated_cost FROM abuse_usage WHERE key = ? AND date = ?")
    .get(key, date) as { ai_calls: number; estimated_cost: number } | undefined;
  const globalUsage = db.prepare(
    "SELECT COALESCE(SUM(estimated_cost), 0) AS estimated_cost, COALESCE(SUM(ai_calls), 0) AS ai_calls FROM abuse_usage WHERE date = ?"
  ).get(date) as { estimated_cost: number; ai_calls: number };
  const estimatedCost = aiRow?.estimated_cost ?? 0;
  const estimatedRequestCost = 0.5;
  if (
    estimatedCost + estimatedRequestCost > 5 ||
    globalUsage.estimated_cost + estimatedRequestCost > 5 ||
    globalUsage.ai_calls >= 10
  ) {
    res.status(503).json({ error: "The daily AI cost limit was reached. Use the manual form." });
    return;
  }

  db.prepare("UPDATE abuse_usage SET ai_calls = ai_calls + 1, estimated_cost = estimated_cost + ? WHERE key = ? AND date = ?")
    .run(estimatedRequestCost, key, date);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(apiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`
      },
      signal: controller.signal,
      body: JSON.stringify({
        model,
        temperature: 0,
        max_tokens: 512,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              "Extract one or more distinct LLM workload lines from the description. Return JSON with a workloads array. Each item must have provider, model, requestsPerMonth, inputTokens, outputTokens, taskType chat|classification|summarisation|code|rag|agentic, qualityRequirement frontier|good_enough|cheapest, repeatedPrefixPercentage 0-100, and batchEligiblePercentage 0-100. Do not invent missing numeric values; estimate them only when the text gives enough context, otherwise use zero for percentages and conservative token/request estimates."
          },
          { role: "user", content: description }
        ]
      })
    });
    if (!response.ok) {
      res.status(response.status).json({ error: `LLM API request failed (${response.status}).` });
      return;
    }
    const payload = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
    const content = payload.choices?.[0]?.message?.content;
    if (!content) {
      res.status(502).json({ error: "LLM API returned no content." });
      return;
    }
    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(content);
    } catch {
      const match = content.match(/\{[\s\S]*\}/);
      parsedJson = match ? JSON.parse(match[0]) : null;
    }
    const parsed = extractedWorkloadsSchema.safeParse(parsedJson);
    if (!parsed.success) {
      res.status(502).json({ error: "The AI result did not pass the workload schema." });
      return;
    }
    res.json(parsed.data);
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      res.status(504).json({ error: "AI extraction timed out." });
    } else {
      res.status(502).json({ error: "AI extraction failed." });
    }
  } finally {
    clearTimeout(timeout);
  }
});

app.get("/report/:id.svg", (req, res) => {
  const row = db.prepare("SELECT public_json FROM reports WHERE id = ?").get(req.params.id) as
    | { public_json: string }
    | undefined;
  if (!row) {
    res.status(404).send("Report not found");
    return;
  }
  const report = JSON.parse(row.public_json) as { monthlySavings: number; annualSavings: number };
  const money = (value: number) => `$${value.toLocaleString("en-US", { maximumFractionDigits: 0 })}`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630"><rect width="1200" height="630" fill="#eef2ff"/><rect x="60" y="60" width="1080" height="510" rx="24" fill="#fff"/><text x="120" y="180" font-family="Arial" font-size="34" fill="#4338ca" font-weight="700">LLM COST OPTIMIZER</text><text x="120" y="330" font-family="Arial" font-size="82" fill="#1e293b" font-weight="700">${money(report.monthlySavings)} / month</text><text x="120" y="420" font-family="Arial" font-size="42" fill="#64748b">${money(report.annualSavings)} potential annual savings</text></svg>`;
  res.setHeader("Content-Type", "image/svg+xml");
  res.send(svg);
});

const __dirname = path.dirname(fileURLToPath(import.meta.url));
app.use(express.static(path.join(__dirname, "dist")));
app.get("/report/:id", (req, res) => {
  const row = db.prepare("SELECT public_json FROM reports WHERE id = ?").get(req.params.id) as
    | { public_json: string }
    | undefined;
  if (!row) {
    res.status(404).send("Report not found");
    return;
  }
  const report = JSON.parse(row.public_json) as {
    monthlySavings: number;
    annualSavings: number;
  };
  const appUrl = process.env.APP_URL || `${req.protocol}://${req.get("host")}`;
  const title = `Save $${Math.round(report.monthlySavings).toLocaleString("en-US")} per month`;
  const description = `$${Math.round(report.annualSavings).toLocaleString("en-US")} in potential annual LLM savings`;
  const templatePath = path.join(__dirname, "dist", "index.html");
  const template = readFileSync(templatePath, "utf8");
  const html = template
    .replace("<title>LLM Cost Optimizer</title>", `<title>${title}</title>`)
    .replace("</head>", [
      `<meta property="og:title" content="${title}">`,
      `<meta property="og:description" content="${description}">`,
      `<meta property="og:type" content="website">`,
      `<meta property="og:image" content="${appUrl}/report/${req.params.id}.svg">`,
      `<meta name="twitter:card" content="summary_large_image">`,
      `<meta name="twitter:title" content="${title}">`,
      `<meta name="twitter:description" content="${description}">`,
      `<meta name="twitter:image" content="${appUrl}/report/${req.params.id}.svg">`,
      "</head>"
    ].join(""));
  res.type("html").send(html);
});

const port = Number(process.env.PORT || 4174);
const server = app.listen(port, () => {
  const address = server.address();
  const listenPort = typeof address === "object" && address ? address.port : port;
  console.log(`Cost Optimizer backend listening on http://localhost:${listenPort}`);
});

import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { createServer, type Server } from "node:http";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const workload = {
  id: "server-test-workload",
  provider: "OpenAI",
  model: "gpt-6-luna",
  requestsPerMonth: 1000,
  inputTokens: 1000,
  outputTokens: 200,
  taskType: "chat",
  qualityRequirement: "good_enough",
  repeatedPrefixPercentage: 20,
  batchEligiblePercentage: 10
};

describe("report and lead API", () => {
  let serverProcess: ChildProcessWithoutNullStreams;
  let mockLlmServer: Server;
  let serverUrl = "";
  let mockLlmUrl = "";
  let databaseDirectory = "";
  let mockLlmMaxTokens: number | undefined;

  beforeAll(async () => {
    databaseDirectory = await mkdtemp(path.join(tmpdir(), "cost-optimizer-api-"));
    mockLlmServer = createServer((request, response) => {
      let body = "";
      request.setEncoding("utf8");
      request.on("data", chunk => {
        body += chunk;
      });
      request.on("end", () => {
        const requestBody = JSON.parse(body) as { max_tokens?: number };
        mockLlmMaxTokens = requestBody.max_tokens;
        response.writeHead(200, { "Content-Type": "application/json" });
        response.end(JSON.stringify({
          choices: [{
            message: {
              content: JSON.stringify({
                workloads: [
                  { ...workload, id: undefined },
                  { ...workload, model: "second-model", id: undefined }
                ]
              })
            }
          }]
        }));
      });
    });
    await new Promise<void>(resolve => mockLlmServer.listen(0, "127.0.0.1", resolve));
    const mockAddress = mockLlmServer.address();
    if (!mockAddress || typeof mockAddress === "string") {
      throw new Error("Mock LLM server did not receive a TCP address.");
    }
    mockLlmUrl = `http://127.0.0.1:${mockAddress.port}`;

    serverProcess = spawn(
      process.execPath,
      ["--import", "tsx", "server.ts"],
      {
        cwd: process.cwd(),
        env: {
          ...process.env,
          PORT: "0",
          DATABASE_PATH: path.join(databaseDirectory, "test.sqlite"),
          RESEND_API_KEY: "",
          EMAIL_FROM: "",
          LLM_API_URL: mockLlmUrl,
          LLM_API_KEY: "test-key",
          LLM_MODEL: "test-model"
        },
        stdio: ["pipe", "pipe", "pipe"]
      }
    );

    serverUrl = await new Promise<string>((resolve, reject) => {
      let output = "";
      const timeout = setTimeout(() => {
        reject(new Error(`Server did not start. Output: ${output}`));
      }, 10000);
      serverProcess.stdout.on("data", chunk => {
        output += chunk.toString();
        const match = output.match(/http:\/\/localhost:(\d+)/);
        if (match) {
          clearTimeout(timeout);
          resolve(`http://localhost:${match[1]}`);
        }
      });
      serverProcess.stderr.on("data", chunk => {
        output += chunk.toString();
      });
      serverProcess.once("error", error => {
        clearTimeout(timeout);
        reject(error);
      });
      serverProcess.once("exit", code => {
        if (!serverUrl) {
          clearTimeout(timeout);
          reject(new Error(`Server exited before starting (${code}). Output: ${output}`));
        }
      });
    });
  }, 15000);

  afterAll(async () => {
    if (serverProcess?.exitCode === null) {
      await new Promise<void>(resolve => {
        serverProcess.once("exit", () => resolve());
        serverProcess.kill();
      });
    }
    if (databaseDirectory) {
      await rm(databaseDirectory, { recursive: true, force: true });
    }
    await new Promise<void>((resolve, reject) => {
      mockLlmServer.close(error => error ? reject(error) : resolve());
    });
  });

  it("creates and retrieves a public report without lead details", async () => {
    const createResponse = await fetch(`${serverUrl}/api/reports`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        workloads: [workload],
        currentMonthlyCost: 4,
        optimizedMonthlyCost: 2,
        monthlySavings: 2,
        annualSavings: 24,
        email: "private@example.com",
        company: "Private Company"
      })
    });
    expect(createResponse.status).toBe(201);
    const created = await createResponse.json() as { id: string; url: string };

    const publicResponse = await fetch(`${serverUrl}/api/reports/${created.id}`);
    expect(publicResponse.status).toBe(200);
    const publicReport = await publicResponse.text();
    expect(publicReport).not.toContain("private@example.com");
    expect(publicReport).not.toContain("Private Company");

    const imageResponse = await fetch(`${serverUrl}${created.url}.svg`);
    expect(imageResponse.status).toBe(200);
    expect(imageResponse.headers.get("content-type")).toContain("image/svg+xml");
  });

  it("rejects malformed report payloads", async () => {
    const response = await fetch(`${serverUrl}/api/reports`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ workloads: [] })
    });
    expect(response.status).toBe(400);
  });

  it("extracts multiple workloads and enforces the reserved daily AI budget", async () => {
    for (let call = 0; call < 10; call++) {
      const response = await fetch(`${serverUrl}/api/extract`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: "Two workloads for separate tasks" })
      });
      expect(response.status).toBe(200);
      await expect(response.json()).resolves.toMatchObject({
        workloads: [
          { model: "gpt-6-luna" },
          { model: "second-model" }
        ]
      });
    }
    expect(mockLlmMaxTokens).toBe(512);

    const overBudgetResponse = await fetch(`${serverUrl}/api/extract`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ description: "One more workload" })
    });
    expect(overBudgetResponse.status).toBe(503);
  });

  it("saves a lead when optional email delivery is not configured", async () => {
    const response = await fetch(`${serverUrl}/api/leads`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "person@example.com" })
    });
    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toMatchObject({
      emailSent: false,
      message: "Report saved, but email delivery is not configured or failed."
    });
  });
});

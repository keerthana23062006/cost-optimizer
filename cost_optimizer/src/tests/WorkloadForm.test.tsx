// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { WorkloadDescription } from "../services/aiService";

vi.mock("../services/aiService", () => ({
  extractWorkloadLocally: vi.fn(),
  extractWorkloadWithAI: vi.fn()
}));

import WorkloadForm from "../components/WorkloadForm";
import { extractWorkloadWithAI } from "../services/aiService";

const firstWorkload: WorkloadDescription = {
  provider: "OpenAI",
  model: "gpt-6-luna",
  requestsPerMonth: 1000,
  inputTokens: 500,
  outputTokens: 100,
  taskType: "chat",
  qualityRequirement: "good_enough",
  repeatedPrefixPercentage: 20,
  batchEligiblePercentage: 10
};

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("WorkloadForm extracted lines", () => {
  it("preserves edits when reviewing, adding, and removing extracted lines", async () => {
    vi.mocked(extractWorkloadWithAI).mockResolvedValue([
      firstWorkload,
      { ...firstWorkload, model: "gpt-6.2-sol", requestsPerMonth: 2000 }
    ]);
    const onAdd = vi.fn();
    const user = userEvent.setup();

    render(<WorkloadForm onAdd={onAdd} />);
    await user.type(
      screen.getByLabelText("Plain-English description"),
      "Two separate workloads"
    );
    await user.click(screen.getByRole("button", { name: "Extract workload with AI" }));

    expect(await screen.findByText("Extracted lines — review before adding")).toBeTruthy();
    expect(screen.getAllByRole("button", { name: "Review and edit" })).toHaveLength(1);

    await user.click(screen.getByRole("button", { name: "Review and edit" }));
    const requestsInput = screen.getByPlaceholderText("Enter requests per month");
    await user.clear(requestsInput);
    await user.type(requestsInput, "3000");

    await user.click(screen.getByRole("button", { name: "Review and edit" }));
    await user.click(screen.getByRole("button", { name: "Review and edit" }));
    expect(requestsInput).toHaveProperty("value", "3000");

    await user.click(screen.getByRole("button", { name: "Review and add workload" }));
    expect(onAdd).toHaveBeenCalledWith(expect.objectContaining({
      model: "gpt-6.2-sol",
      requestsPerMonth: 3000
    }));

    await user.click(screen.getByRole("button", { name: "Remove line" }));
    expect(screen.queryByText("Extracted lines — review before adding")).toBeNull();
  });
});

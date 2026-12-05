import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createInitialState } from "../../../lib/tutorEngine";
import { POST } from "./route";

const { generateContent } = vi.hoisted(() => ({ generateContent: vi.fn() }));
vi.mock("@google/genai", () => ({
  GoogleGenAI: class {
    models = { generateContent };
  },
}));

function submit(overrides: Record<string, unknown> = {}) {
  return POST(new Request("http://localhost/api/tutor", {
    method: "POST",
    body: JSON.stringify({
      state: createInitialState(),
      userMessage: "My first middle index is 4.",
      showSolutionClicked: false,
      ...overrides,
    }),
  }));
}

beforeEach(() => {
  vi.stubEnv("GEMINI_API_KEY", "test-only-key");
  generateContent.mockReset();
});

afterEach(() => vi.unstubAllEnvs());

describe("POST /api/tutor", () => {
  it("redirects blank submissions without calling Gemini", async () => {
    const response = await submit({ userMessage: " \n " });

    expect(await response.json()).toMatchObject({
      turnCount: 1,
      hintCount: 0,
      messages: [{ role: "assistant", tag: "redirect" }],
    });
    expect(generateContent).not.toHaveBeenCalled();
  });

  it("handles an explicit reveal with empty input without using Gemini", async () => {
    const response = await submit({ userMessage: "", showSolutionClicked: true });

    expect(await response.json()).toMatchObject({
      turnCount: 1,
      solutionRevealed: true,
      status: "completed",
      understandingLabel: "Getting Started",
    });
    expect(generateContent).not.toHaveBeenCalled();
  });

  it("returns completed runs unchanged", async () => {
    const state = { ...createInitialState(), status: "completed" };
    const response = await submit({ state });

    expect(await response.json()).toEqual(state);
    expect(generateContent).not.toHaveBeenCalled();
  });

  it("rejects invalid counters before calling Gemini", async () => {
    const response = await submit({ state: { ...createInitialState(), turnCount: 4 } });

    expect(response.status).toBe(400);
    expect(generateContent).not.toHaveBeenCalled();
  });

  it("reconciles a premature reveal from the primary model", async () => {
    generateContent.mockResolvedValueOnce({
      text: '{"action":"solution","assessment":"partial"}',
    });

    const response = await submit();
    expect(await response.json()).toMatchObject({
      turnCount: 1,
      solutionRevealed: false,
      messages: [
        { role: "user", content: "My first middle index is 4." },
        { role: "assistant", tag: "hint-1" },
      ],
    });
    expect(generateContent).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
      model: "gemini-3.5-flash-lite",
    }));
  });

  it("tries the secondary model when the primary output fails validation", async () => {
    generateContent
      .mockResolvedValueOnce({ text: '{"action":"hint","assessment":"unexpected"}' })
      .mockResolvedValueOnce({ text: '{"action":"clarification","assessment":"incorrect"}' });

    const response = await submit();
    expect((await response.json()).clarificationUsed).toBe(true);
    expect(generateContent.mock.calls.map(([request]) => request.model)).toEqual([
      "gemini-3.5-flash-lite",
      "gemini-3.8-flash",
    ]);
  });

  it("labels a fallback response and still enforces the final-turn transition", async () => {
    generateContent.mockRejectedValue(new Error("Provider error with test-only-key"));
    const response = await submit({ state: { ...createInitialState(), turnCount: 2 } });
    const state = await response.json();

    expect(generateContent).toHaveBeenCalledTimes(2);
    expect(state).toMatchObject({ turnCount: 3, status: "completed", solutionRevealed: true });
    expect(state.messages.at(-1)).toMatchObject({
      tag: "solution",
      content: expect.stringContaining("Fallback Mode (AI temporarily unavailable)"),
    });
    expect(JSON.stringify(state)).not.toContain("test-only-key");
  });

  it("uses personalized Gemini hint replies when safe and blocks leaked final answers", async () => {
    generateContent.mockResolvedValueOnce({
      text: '{"action":"hint","assessment":"partial","reply":"You compared the midpoint correctly. Which bound should move next?"}',
    });
    const safeRes = await submit({ userMessage: "low=0, high=8, mid=4, array[4]=23" });
    const safeState = await safeRes.json();
    expect(safeState.messages.at(-1)).toEqual({
      role: "assistant",
      tag: "hint-1",
      content: "You compared the midpoint correctly. Which bound should move next?",
    });

    generateContent.mockResolvedValueOnce({
      text: '{"action":"hint","assessment":"partial","reply":"The target sits at the fifth index. Can you explain why?"}',
    });
    const leakRes = await submit({ userMessage: "low=5, high=8" });
    const leakState = await leakRes.json();
    expect(leakState.messages.at(-1)?.content).not.toContain("fifth index");
    expect(leakState.messages.at(-1)?.tag).toBe("hint-1");
  });

  it("rejects a generated clue disguised as a neutral clarification", async () => {
    generateContent.mockResolvedValueOnce({
      text: '{"action":"clarification","assessment":"incorrect","reply":"What happens if you move low right of mid?"}',
    });

    const response = await submit();
    const state = await response.json();
    expect(state).toMatchObject({ hintCount: 0, clarificationUsed: true });
    expect(state.messages.at(-1)?.content).toBe("Could you describe what you have tried so far?");
  });

  it("passes the selected experience to Gemini without spending a turn on the selection", async () => {
    generateContent.mockResolvedValueOnce({ text: '{"action":"hint","assessment":"incorrect"}' });
    const response = await submit({ learnerLevel: "returning" });

    expect(JSON.parse(generateContent.mock.calls[0][0].contents)).toMatchObject({
      learnerLevel: "returning", turn: 1, hintCount: 0,
    });
    expect(await response.json()).toMatchObject({ turnCount: 1, hintCount: 1 });
  });

  it("adapts fallback hints to experience while preserving hint and turn counts", async () => {
    vi.stubEnv("GEMINI_API_KEY", "");
    const beginner = await (await submit({ learnerLevel: "beginner" })).json();
    const returning = await (await submit({ learnerLevel: "returning" })).json();

    expect(beginner.messages.at(-1)?.content).toContain("ends of the range");
    expect(returning.messages.at(-1)?.content).toContain("justify the bound update");
    expect(beginner).toMatchObject({ turnCount: 1, hintCount: 1 });
    expect(returning).toMatchObject({ turnCount: 1, hintCount: 1 });
  });
});

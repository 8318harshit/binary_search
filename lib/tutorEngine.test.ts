import { describe, expect, it } from "vitest";
import { workedSolution } from "./conceptCard";
import { createInitialState, reconcileTransition } from "./tutorEngine";

describe("reconcileTransition", () => {
  it("delivers two progressive hints before revealing the solution on turn 3", () => {
    const request = { action: "hint" } as const;
    const first = reconcileTransition(createInitialState(), request, false);
    const second = reconcileTransition(first, request, false);
    const third = reconcileTransition(second, request, false);

    expect(first.messages.at(-1)?.tag).toBe("hint-1");
    expect(second.messages.at(-1)?.tag).toBe("hint-2");
    expect(second.solutionRevealed).toBe(false);
    expect(third).toMatchObject({
      turnCount: 3,
      hintCount: 2,
      status: "completed",
      solutionRevealed: true,
      understandingLabel: "Getting Started",
    });
    expect(third.messages.at(-1)).toMatchObject({
      tag: "solution",
      content: workedSolution,
    });
    expect(reconcileTransition(third, request, false)).toBe(third);
  });

  it("allows one neutral clarification followed by at most one hint", () => {
    const clarify = { action: "clarification" } as const;
    const first = reconcileTransition(createInitialState(), clarify, false);
    const second = reconcileTransition(first, clarify, false);
    const third = reconcileTransition(second, { action: "hint" }, false);

    expect(first.clarificationUsed).toBe(true);
    expect(first.messages.at(-1)?.tag).toBe("clarification");
    expect(second.messages.at(-1)?.tag).toBe("hint-1");
    expect(third.hintCount).toBe(1);
  });

  it("overrides a premature reveal and a late clarification", () => {
    const initial = createInitialState();
    const first = reconcileTransition(initial, { action: "solution" }, false);
    const second = reconcileTransition(first, { action: "clarification" }, false);

    expect(initial.messages).toEqual([]);
    expect(first.messages.at(-1)?.tag).toBe("hint-1");
    expect(second.messages.at(-1)?.tag).toBe("hint-2");
    expect(second.clarificationUsed).toBe(false);
    expect(second.solutionRevealed).toBe(false);
  });

  it("reveals on explicit request and counts the current turn", () => {
    const state = reconcileTransition(createInitialState(), null, true);

    expect(state).toMatchObject({
      turnCount: 1,
      hintCount: 0,
      status: "completed",
      solutionRevealed: true,
      understandingLabel: "Getting Started",
    });
  });

  it("ends a correct attempt with a summary and the exact understanding label", () => {
    const state = reconcileTransition(
      createInitialState(),
      { action: "summary", assessment: "correct" },
      false,
    );

    expect(state).toMatchObject({
      turnCount: 1,
      status: "completed",
      solutionRevealed: false,
      understandingLabel: "Demonstrated Understanding",
    });
    expect(state.messages.at(-1)?.tag).toBe("summary");
  });

  it("does not close a partial attempt early when the AI asks for a summary", () => {
    const assessment = { action: "summary", assessment: "partial" } as const;
    const first = reconcileTransition(createInitialState(), assessment, false);
    const second = reconcileTransition(first, assessment, false);
    const third = reconcileTransition(second, assessment, false);

    expect(first.status).toBe("active");
    expect(third.solutionRevealed).toBe(true);
    expect(third.understandingLabel).toBe("Getting Started");
  });

  it("creates a fresh history on reset", () => {
    expect(createInitialState()).toEqual({
      turnCount: 0,
      hintCount: 0,
      clarificationUsed: false,
      status: "active",
      solutionRevealed: false,
      messages: [],
    });
    expect(createInitialState().messages).not.toBe(createInitialState().messages);
  });
});

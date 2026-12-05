import { workedSolution } from "./conceptCard";

export type LearnerLevel = "beginner" | "returning";

export type UnderstandingLabel =
  | "Demonstrated Understanding"
  | "Developing"
  | "Getting Started";

export type TutorMessage = {
  role: "user" | "assistant";
  content: string;
  tag?: "hint-1" | "hint-2" | "clarification" | "redirect" | "solution" | "summary" | "fallback";
};

export type RunState = {
  turnCount: number;
  hintCount: number;
  clarificationUsed: boolean;
  status: "active" | "completed";
  solutionRevealed: boolean;
  understandingLabel?: UnderstandingLabel;
  summaryExplanation?: string;
  nextStep?: string;
  messages: TutorMessage[];
};

export type TutorAiResult = {
  action: "hint" | "clarification" | "redirect" | "solution" | "summary";
  assessment?: "correct" | "partial" | "incorrect";
  reply?: string;
  summaryExplanation?: string;
  nextStep?: string;
};

const MAX_TURNS = 3;
const REDIRECT = {
  tag: "redirect",
  content: "Return to the Binary Search practice problem and describe the steps you have worked through.",
} as const;
const HINTS = {
  beginner: [
    "Start with the indices at both ends of the range. How can you use those indices to find a middle position and compare its value with the target?",
    "Use the comparison to decide which half can still contain the target. Which end of the range should move past the middle position you just checked?",
  ],
  returning: [
    "What is the first midpoint comparison, and how does it justify the bound update?",
    "After that update, what range remains? Compute its midpoint and justify which bound moves next.",
  ],
} as const;

const SUMMARIES = {
  correct: {
    understandingLabel: "Demonstrated Understanding",
    summaryExplanation: "You traced the middle indices and bound updates and identified the final index and inspection count.",
    nextStep: "Explain how the bounds show that a target is absent when the search range becomes invalid.",
  },
  assisted: {
    understandingLabel: "Developing",
    summaryExplanation: "You completed the trace correctly after using a hint.",
    nextStep: "Trace the same search again without hints, explaining why each bound moves past mid.",
  },
  incorrect: {
    understandingLabel: "Getting Started",
    summaryExplanation: "Start by tracing one comparison at a time.",
    nextStep: "Set the initial bounds, calculate the first middle index, and compare its value with 31.",
  },
} as const;

export function createInitialState(): RunState {
  return {
    turnCount: 0,
    hintCount: 0,
    clarificationUsed: false,
    status: "active",
    solutionRevealed: false,
    messages: [],
  };
}

/**
 * Reconcile a learner turn against the current run. The caller may append
 * the learner's message to state before calling.
 */
export function reconcileTransition(
  state: Readonly<RunState>,
  aiResult: TutorAiResult | null,
  isExplicitShowSolution: boolean,
  learnerLevel: LearnerLevel = "beginner",
): RunState {
  if (state.status === "completed") return state;

  const turnCount = Math.min(state.turnCount + 1, MAX_TURNS);
  const redirect = !isExplicitShowSolution && aiResult?.action === "redirect";
  const assessment = isExplicitShowSolution || redirect ? "incorrect" : aiResult?.assessment ?? "incorrect";

  const customReply = typeof aiResult?.reply === "string" ? aiResult.reply.trim() : "";
  const customSummary = typeof aiResult?.summaryExplanation === "string" ? aiResult.summaryExplanation.trim() : "";
  const customNextStep = typeof aiResult?.nextStep === "string" ? aiResult.nextStep.trim() : "";

  if (isExplicitShowSolution || assessment === "correct" || turnCount === MAX_TURNS) {
    const solutionRevealed = isExplicitShowSolution || (!redirect && assessment !== "correct");
    const summaryKey = solutionRevealed || assessment === "incorrect"
      ? "incorrect"
      : state.hintCount > 0 ? "assisted" : "correct";
    const baseSummary = SUMMARIES[summaryKey];
    const hasAssessment = !isExplicitShowSolution && !redirect;
    const summaryExplanation = hasAssessment && customSummary ? customSummary : baseSummary.summaryExplanation;
    const nextStep = hasAssessment && customNextStep ? customNextStep : baseSummary.nextStep;
    const reply = solutionRevealed
      ? { tag: "solution", content: workedSolution } as const
      : redirect
        ? REDIRECT
        : { tag: "summary", content: summaryExplanation } as const;
    const message: TutorMessage = {
      role: "assistant",
      ...reply,
    };
    return {
      ...state,
      understandingLabel: baseSummary.understandingLabel,
      summaryExplanation,
      nextStep,
      turnCount,
      status: "completed",
      solutionRevealed,
      messages: [...state.messages, message],
    };
  }

  const clarify = aiResult?.action === "clarification" && turnCount === 1
    && !state.clarificationUsed && state.hintCount === 0;
  const hintLimit = state.clarificationUsed ? 1 : HINTS[learnerLevel].length;
  const hint = !clarify && !redirect && state.hintCount < hintLimit
    ? HINTS[learnerLevel][state.hintCount]
    : undefined;

  let reply: Pick<TutorMessage, "content" | "tag"> = REDIRECT;
  if (clarify) {
    reply = {
      tag: "clarification",
      content: "Could you describe what you have tried so far?",
    };
  } else if (hint) {
    reply = {
      tag: state.hintCount === 0 ? "hint-1" : "hint-2",
      content: aiResult?.action === "hint" && customReply ? customReply : hint,
    };
  }

  return {
    ...state,
    turnCount,
    hintCount: state.hintCount + (hint ? 1 : 0),
    clarificationUsed: state.clarificationUsed || clarify,
    messages: [...state.messages, { role: "assistant", ...reply }],
  };
}

"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { practiceProblem } from "../../lib/practiceProblem";
import type { LearnerLevel, RunState } from "../../lib/tutorEngine";
import { TutorMessage } from "./tutor-message";

function RunSummary({ state }: { state: RunState }) {
  const [copyStatus, setCopyStatus] = useState("");

  async function copySummary() {
    try {
      await navigator.clipboard.writeText(
        [state.understandingLabel, state.summaryExplanation, `Next step: ${state.nextStep}`].join("\n"),
      );
      setCopyStatus("Summary copied.");
    } catch {
      setCopyStatus("Couldn’t copy the summary. You can select and copy the text.");
    }
  }

  return (
    <section className="run-summary" aria-labelledby="summary-title">
      <div className="summary-heading">
        <h3 id="summary-title">Run summary</h3>
        <span className="understanding-label">{state.understandingLabel}</span>
      </div>
      <p>{state.summaryExplanation}</p>
      <p><strong>Next step</strong> {state.nextStep}</p>
      <div className="summary-actions">
        <Link href="/" className="button secondary-button">Start New Run</Link>
        <button type="button" className="button secondary-button" onClick={() => void copySummary()}>Copy Summary</button>
      </div>
      {copyStatus && <p role="status">{copyStatus}</p>}
    </section>
  );
}

export function TutorPanel({ initialState, learnerLevel }: {
  initialState: RunState;
  learnerLevel: LearnerLevel;
}) {
  const [state, setState] = useState(initialState);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const inFlight = useRef(false);
  const thread = useRef<HTMLDivElement>(null);
  const completed = state.status === "completed";
  const disabled = completed || pending;

  useEffect(() => {
    const log = thread.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [state.messages, pending]);

  async function submit(showSolutionClicked: boolean) {
    const userMessage = showSolutionClicked ? "" : draft.trim();
    if (completed || inFlight.current) return;

    inFlight.current = true;
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ state, userMessage, showSolutionClicked, learnerLevel }),
      });
      if (!response.ok) throw new Error("Tutor request failed");
      const updatedState: RunState = await response.json();
      setState(updatedState);
      setDraft("");
    } catch {
      setError("The tutor couldn’t respond. Please try again.");
    } finally {
      inFlight.current = false;
      setPending(false);
    }
  }

  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submit(false);
  }

  return (
    <section className="panel tutor" aria-labelledby="tutor-title">
      <div className="tutor-header">
        <h2 id="tutor-title">Tutor</h2>
        <div className="counters" aria-live="polite" aria-atomic="true">
          <span className="counter turn-counter">Turn <strong>{state.turnCount} / 3</strong></span>
          <span className="counter">Hints <strong>{state.hintCount} / {state.clarificationUsed ? 1 : 2}</strong></span>
          <span className="counter">Clarification <strong>{state.clarificationUsed ? 1 : 0} / 1</strong></span>
        </div>
        <div className="mobile-problem">
          <span>Array [{practiceProblem.array.join(", ")}]</span>
          <strong>Target {practiceProblem.target}</strong>
        </div>
      </div>

      <div className="thread" ref={thread} role="log" aria-label="Tutor conversation" tabIndex={0}>
        <ol>
          <TutorMessage message={{
            role: "assistant",
            content: "Share your attempt at the practice problem, or ask for help when you’re ready.",
          }} />
          {state.messages.map((message, index) => <TutorMessage key={index} message={message} />)}
        </ol>
        {pending && <p className="pending-message" role="status">Tutor is responding…</p>}
      </div>

      {completed && <RunSummary state={state} />}

      <form className="composer" onSubmit={send}>
        {error && <p className="request-error" role="alert">{error}</p>}
        <label htmlFor="tutor-input">Your response</label>
        <textarea
          id="tutor-input"
          value={draft}
          disabled={disabled}
          placeholder={completed ? "Run complete" : "Explain your reasoning…"}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }
          }}
        />
        <div className="composer-actions">
          <button className="button secondary-button" type="button" disabled={disabled} onClick={() => void submit(true)}>
            Show Solution
          </button>
          <button className="button send-button" type="submit" disabled={disabled}>
            Send <span aria-hidden="true">↑</span>
          </button>
        </div>
      </form>
    </section>
  );
}

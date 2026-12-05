"use client";

import { useState } from "react";
import { practiceProblem } from "../../lib/practiceProblem";

export function RangeReplay({ rows }: { rows: string[][] }) {
  const [step, setStep] = useState(0);
  const [, low, high, mid, inspected, decision] = rows[step];
  const bounds = { low: Number(low), high: Number(high), mid: Number(mid) };

  return (
    <section className="range-replay" aria-label="Search range replay">
      <h4>Replay the search</h4>
      <ol className="array-grid" aria-label="Array highlighted by search range">
        {practiceProblem.array.map((value, index) => {
          const position = index === bounds.mid ? "midpoint"
            : index >= bounds.low && index <= bounds.high ? "in range" : "discarded";
          return (
            <li key={index} className={`replay-${position.replace(" ", "-")}`} aria-label={`Index ${index}, value ${value}, ${position}`}>
              <span className="array-value">{value}</span>
              <span className="array-index">{index}</span>
            </li>
          );
        })}
      </ol>
      <p aria-live="polite">Step {step + 1} of {rows.length} · low {low}, high {high}, mid {mid} ({inspected}). {decision}</p>
      <div className="replay-controls">
        <button type="button" className="button secondary-button" disabled={step === 0}
          onClick={() => setStep(step - 1)}>Previous</button>
        <button type="button" className="button secondary-button" disabled={step === rows.length - 1}
          onClick={() => setStep(step + 1)}>Next</button>
      </div>
    </section>
  );
}

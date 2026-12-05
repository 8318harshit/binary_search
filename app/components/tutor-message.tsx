import type { TutorMessage as Message } from "../../lib/tutorEngine";
import { RangeReplay } from "./range-replay";

const labels = {
  "hint-1": "Hint 1",
  "hint-2": "Hint 2",
  clarification: "Clarification",
  redirect: "Redirect",
  solution: "Solution",
  summary: "Summary",
  fallback: "Fallback",
} satisfies Record<NonNullable<Message["tag"]>, string>;

const FALLBACK_LABEL = "Fallback Mode (AI temporarily unavailable)";

function WorkedSolution({ content }: { content: string }) {
  const [table, outcome, explanation] = content.split("\n\n");
  const [headers, , ...rows] = table.split("\n").map((line) =>
    line.slice(1, -1).split("|").map((cell) => cell.trim().replaceAll("`", "")),
  );

  return (
    <>
      <div className="solution-table" tabIndex={0} role="region" aria-label="Worked solution table">
        <table>
          <thead><tr>{headers.map((header) => <th key={header} scope="col">{header}</th>)}</tr></thead>
          <tbody>{rows.map((row) => (
            <tr key={row[0]}>{row.map((cell, index) => <td key={index}>{cell}</td>)}</tr>
          ))}</tbody>
        </table>
      </div>
      <p>{outcome?.replace(/^- /, "").replaceAll("**", "").replaceAll("`", "").replaceAll(" | ", " · ")}</p>
      {explanation && <p className="solution-explanation">{explanation.replaceAll("`", "")}</p>}
      {rows.length > 0 && <RangeReplay rows={rows} />}
    </>
  );
}

export function TutorMessage({ message }: { message: Message }) {
  const fallback = message.role === "assistant" && message.content.startsWith(`${FALLBACK_LABEL}\n\n`);
  const content = fallback ? message.content.slice(FALLBACK_LABEL.length + 2) : message.content;

  return (
    <li className={`message ${message.role === "user" ? "learner-message" : ""}`}>
      <div className="message-meta">
        <span>{message.role === "user" ? "You" : "Tutor"}</span>
        {message.tag && <span className="message-tag">{labels[message.tag]}</span>}
        {fallback && message.tag !== "fallback" && <span className="message-tag">Fallback</span>}
      </div>
      <div className="message-bubble">
        {fallback && <p className="fallback-notice">{FALLBACK_LABEL}</p>}
        {message.tag === "solution" && content.startsWith("|")
          ? <WorkedSolution content={content} />
          : <p className="message-content">{content}</p>}
      </div>
    </li>
  );
}

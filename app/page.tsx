import { practiceProblem } from "../lib/practiceProblem";

export default function Home() {
  const midpoint = Math.floor(practiceProblem.array.length / 2);

  return (
    <main className="landing">
      <section className="lesson-intro" aria-labelledby="lesson-title">
        <div>
          <h1 id="lesson-title">Binary<br />Search<span>.</span></h1>
          <p className="lesson-description">
            Start in the middle. Rule out half the possibilities. Practice finding a number in a sorted array with a tutor who guides you step by step.
          </p>
        </div>

        <figure className="lesson-figure">
          <figcaption>Find <strong>{practiceProblem.target}</strong> in the sorted array</figcaption>
          <ol className="lesson-array" aria-label="Sorted array">
            {practiceProblem.array.map((value, index) => (
              <li key={value} className={index === midpoint ? "lesson-midpoint" : undefined}>
                {value}
                {index === midpoint && <span>Start here</span>}
              </li>
            ))}
          </ol>
        </figure>
      </section>

      <form className="level-form" action="/practice" method="get">
        <fieldset>
          <legend>How familiar are you with Binary Search?</legend>
          <div className="level-options">
            <label className="level-option">
              <input type="radio" name="level" value="beginner" required />
              <span><strong>I’m new to it</strong><small>Walk through the basics step by step.</small></span>
            </label>
            <label className="level-option">
              <input type="radio" name="level" value="returning" required />
              <span><strong>I’ve learned it before</strong><small>Jump into tracing the search yourself.</small></span>
            </label>
          </div>
        </fieldset>
        <button type="submit" className="button send-button">
          Start practice <span aria-hidden="true">→</span>
        </button>
      </form>
    </main>
  );
}

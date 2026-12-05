import { practiceProblem } from "../../lib/conceptCard";

export function PracticePanel() {
  const { array, target } = practiceProblem;
  const explanationPoints = [
    <>Initial <code>low</code> and <code>high</code></>,
    <><code>mid</code> index and <code>array[mid]</code> in every iteration</>,
    <>How <code>low</code> or <code>high</code> changes after each comparison</>,
    <>Final index where <code>{target}</code> is found</>,
    <>Number of middle elements inspected</>,
  ];

  return (
    <aside className="practice" aria-label="Practice materials">
      <section className="panel practice-card" aria-labelledby="practice-title">
        <h2 id="practice-title">Practice problem</h2>
        <p className="muted practice-intro">Explain how Binary Search locates <strong>{target}</strong> in this sorted array.</p>

        <div className="array-heading">
          <h3>Sorted array</h3>
          <span className="target">Target <strong>{target}</strong></span>
        </div>
        <ul className="array-grid" aria-label="Array values with zero-based indices">
          {array.map((value, index) => (
            <li key={value} aria-label={`Index ${index}, value ${value}`}>
              <span className="array-value">{value}</span>
              <span className="array-index">{index}</span>
            </li>
          ))}
        </ul>

        <div className="explanation">
          <h3>Include in your explanation</h3>
          <ol>
            {explanationPoints.map((point, index) => (
              <li key={index}><span>{point}</span></li>
            ))}
          </ol>
        </div>
      </section>

      <details className="panel reference">
        <summary>Concept Card<span className="reference-detail">Quick reference</span></summary>
        <div className="reference-body">
          <p>Binary Search repeatedly halves the search range in a sorted ascending array of distinct elements. Indices start at zero, and each comparison eliminates roughly half of the remaining range.</p>
          <ol>
            <li>Set <code>low = 0</code> and <code>high = n - 1</code>.</li>
            <li>While <code>low &lt;= high</code>, calculate <code>mid = Math.floor((low + high) / 2)</code>.</li>
            <li>Compare <code>array[mid]</code> with target: equal → found at <code>mid</code>; smaller → <code>low = mid + 1</code>; larger → <code>high = mid - 1</code>.</li>
            <li>If <code>low &gt; high</code>, the target is not present.</li>
          </ol>
          <p>Time <code>O(log n)</code> · Auxiliary space <code>O(1)</code> (iterative) · Distinct elements assumed</p>
        </div>
      </details>
    </aside>
  );
}

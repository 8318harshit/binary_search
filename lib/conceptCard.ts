export { practiceProblem } from "./practiceProblem";

export const referenceAnswerTable = `| Iteration | Low | High | Mid | Array[Mid] | Decision |
|---|---|---|---|---|---|
| 1 | 0 | 8 | 4 | 23 | 31 > 23 -> set \`low = 5\` |
| 2 | 5 | 8 | 6 | 38 | 31 < 38 -> set \`high = 5\` |
| 3 | 5 | 5 | 5 | 31 | Target found |`;

export const conceptCard = `## 3. Source of Truth: Concept Card (Binary Search)
Do NOT introduce external topics or extra datasets. Everything must be grounded strictly in this card:

### Learning Objective
Explain how Binary Search works on a sorted array, trace changes to the search bounds, and identify the target's position.

### Learning Notes
- Binary Search finds an element in a **sorted (ascending)** array of distinct elements by repeatedly dividing the search range in half (0-based indexing).
- Algorithm:
  1. \`low = 0\`, \`high = n - 1\`
  2. \`mid = Math.floor((low + high) / 2)\`
  3. Compare \`array[mid]\` with \`target\`:
     - Equal -> found at \`mid\`
     - \`array[mid] < target\` -> search right half (\`low = mid + 1\`)
     - \`array[mid] > target\` -> search left half (\`high = mid - 1\`)
  4. Repeat while \`low <= high\`. If \`low > high\`, target is not present.
- Complexity: Time \`O(log n)\`, Auxiliary Space \`O(1)\` (iterative).

### Practice Problem (MUST stay visible throughout the entire run)
- **Array:** \`[3, 8, 12, 17, 23, 31, 38, 42, 56]\`
- **Target:** \`31\`
- **Task:** Explain how Binary Search locates \`31\`, including:
  1. Initial \`low\` and \`high\`
  2. \`mid\` index and \`array[mid]\` in every iteration
  3. How \`low\` or \`high\` changes after each comparison
  4. Final index where \`31\` is found
  5. Number of middle elements inspected

### Reference Answer (Correctness Criteria)
${referenceAnswerTable}

- **Final index:** \`5\` | **Middle elements inspected:** \`3\` | **Search successful:** Yes.
- **Correct when:** Learner gives the \`mid\` sequence \`4, 6, 5\`, correct \`low\`/\`high\` updates, final index \`5\`, and \`3\` middle elements inspected (equivalent prose or tables accepted).

### Suggested Hint Progression
- **Hint 1:** Guide the learner to calculate the first middle index and compare its value with \`31\`.
- **Hint 2:** Help the learner narrow the remaining search range based on the first comparison, without revealing the final answer.

### Evaluation Checkpoints
- Why Binary Search requires sorted input and why it can discard half of the remaining range.
- How to calculate the midpoint and update the bounds.
- Why the search ends on a match or when the bounds describe an empty range.`;

export const workedSolution = `${referenceAnswerTable}

- **Final index:** \`5\` | **Middle elements inspected:** \`3\` | **Search successful:** Yes.

Starting with \`low = 0\` and \`high = 8\`, the first midpoint \`mid = 4\` holds \`23 < 31\`, so the left half is discarded (\`low = 5\`). Next, \`mid = 6\` holds \`38 > 31\`, narrowing the right bound (\`high = 5\`), and the third check at \`mid = 5\` matches \`31\`.`;

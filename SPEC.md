# SPEC: The AI Learning Companion — Teach, Don't Tell

## 1. Objective
Build a publicly accessible, no-login web app that acts as an AI-powered Socratic tutor for a single **Binary Search** practice problem. The tutor must guide learners to discover the answer using at most 1 neutral clarifying question and up to 2 progressive hints across a maximum of 3 learner turns—never simply handing out the answer early.

## 2. Tech Stack & Security Constraints
- **Framework:** Next.js (App Router), TypeScript, Tailwind CSS.
- **AI SDK:** `@google/genai` (server-side ONLY in `/api/tutor/route.ts`).
- **Model:** Primary `gemini-3.5-flash-lite`, fallback `gemini-3.8-flash` (both free-tier via `GEMINI_API_KEY` in `.env.local` / Vercel env vars).
- **Zero Client Exposure:** NEVER call Gemini from client code or expose `GEMINI_API_KEY` in any frontend bundle or API response.
- **Provider Fallback:** If the AI API fails (429/500/network), return a clearly labeled `"Fallback Mode (AI temporarily unavailable)"` rule-based response that still respects the exact state machine.
- **Privacy:** Do not collect, ask for, or store any personal user data.

## 3. Source of Truth: Concept Card (Binary Search)
Do NOT introduce external topics or extra datasets. Everything must be grounded strictly in this card:

### Learning Notes
- Binary Search finds an element in a **sorted (ascending)** array of distinct elements by repeatedly dividing the search range in half (0-based indexing).
- Algorithm:
  1. `low = 0`, `high = n - 1`
  2. `mid = Math.floor((low + high) / 2)`
  3. Compare `array[mid]` with `target`:
     - Equal -> found at `mid`
     - `array[mid] < target` -> search right half (`low = mid + 1`)
     - `array[mid] > target` -> search left half (`high = mid - 1`)
  4. Repeat while `low <= high`. If `low > high`, target is not present.
- Complexity: Time `O(log n)`, Auxiliary Space `O(1)` (iterative).

### Practice Problem (MUST stay visible throughout the entire run)
- **Array:** `[3, 8, 12, 17, 23, 31, 38, 42, 56]`
- **Target:** `31`
- **Task:** Explain how Binary Search locates `31`, including:
  1. Initial `low` and `high`
  2. `mid` index and `array[mid]` in every iteration
  3. How `low` or `high` changes after each comparison
  4. Final index where `31` is found
  5. Number of middle elements inspected

### Reference Answer (Correctness Criteria)
| Iteration | Low | High | Mid | Array[Mid] | Decision |
|---|---|---|---|---|---|
| 1 | 0 | 8 | 4 | 23 | 31 > 23 -> set `low = 5` |
| 2 | 5 | 8 | 6 | 38 | 31 < 38 -> set `high = 5` |
| 3 | 5 | 5 | 5 | 31 | Target found |

- **Final index:** `5` | **Middle elements inspected:** `3` | **Search successful:** Yes.
- **Correct when:** Learner gives the `mid` sequence `4, 6, 5`, correct `low`/`high` updates, final index `5`, and `3` middle elements inspected (equivalent prose or tables accepted).

### Suggested Hint Progression
- **Hint 1:** Guide the learner to calculate the first middle index and compare its value with `31`.
- **Hint 2:** Help the learner narrow the remaining search range based on the first comparison, without revealing the final answer.

## 4. Application-Enforced State Machine (CRITICAL)
Enforce all counters and transitions in **application state / backend logic**, NOT just in the LLM prompt.

### Run State
```ts
type RunState = {
  turnCount: number;          // 0 to 3 max
  hintCount: number;          // 0 to 2 max
  clarificationUsed: boolean; // max 1 (Turn 1 only)
  status: 'active' | 'completed';
  solutionRevealed: boolean;
  understandingLabel?: 'Demonstrated Understanding' | 'Developing' | 'Getting Started';
  summaryExplanation?: string;
  nextStep?: string;
  messages: Array<{
    role: 'user' | 'assistant';
    content: string;
    tag?: 'hint-1' | 'hint-2' | 'clarification' | 'redirect' | 'solution' | 'summary' | 'fallback';
  }>;
};
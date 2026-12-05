# AI Learning Companion

AI Learning Companion is a no-login, Socratic tutor for one Binary Search exercise. The learner traces how Binary Search finds `31` in the sorted array `[3, 8, 12, 17, 23, 31, 38, 42, 56]`. The exercise asks for the initial bounds, each middle index and value, the bound updates, the final index, and the number of middle elements inspected.

The practice problem and collapsible Concept Card stay available alongside the conversation. Before answering, learners choose whether they are new to Binary Search or have studied it before. Beginners receive smaller steps in plain language, while returning learners get shorter prompts that ask them to justify their reasoning. The choice costs no learner turn and does not affect the grading criteria.

The run ends with an understanding label, a brief explanation, and one next step. Learners can copy that summary without the conversation, replay the search range after a solution reveal, or choose **Start New Run** to reset the conversation and select their experience again.

## Tech stack

| Area | Tools |
| --- | --- |
| Web app | Next.js App Router, React, TypeScript, Tailwind CSS |
| AI provider | Google Gemini through the server-side `@google/genai` SDK |
| Automated testing | Vitest, Vitest UI, jsdom |

## Local setup

Use Node.js 26 with npm. From the repository root, install the locked dependencies and start the development server.

```bash
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). You can use the tutor in rule-based fallback mode with an empty or missing Gemini key.

To enable model-assisted assessment, create `.env.local` from the example if you do not already have one.

```bash
cp -n .env.example .env.local
```

Set the following variable in `.env.local` and restart the development server.

```dotenv
GEMINI_API_KEY=your_gemini_api_key
```

Keep the key server-side. `.env.local` is ignored by Git. For a local production build, run `npm run build` followed by `npm start`.

## AI and prompt architecture

1. The client sends `{ state, userMessage, showSolutionClicked, learnerLevel }` to `POST /api/tutor`. The route validates the payload and handles completed runs, explicit solution requests, blank input, and recognized prompt-override attempts directly.
2. For an ordinary attempt, the route sends the learner's conversation history, turn count, and hint/clarification state to Gemini. The system prompt uses the Binary Search Concept Card as its sole subject-matter source and instructs the model to treat learner text as untrusted. A JSON schema requests `action`, `assessment`, `reply`, `summaryExplanation`, and `nextStep`.
3. The route tries `gemini-3.5-flash-lite` first and `gemini-3.8-flash` if the first request fails or returns invalid output. Use a project on the Gemini free tier. If neither model yields a valid result, or the key is absent, the engine uses experience-specific templates labeled **Fallback Mode (AI temporarily unavailable)**. [Gemini pricing and free-tier availability](https://aistudio.google.com/docs/pricing)
4. The route passes the decision and sanitized AI text to `reconcileTransition()`. The engine enforces turn, hint, and clarification limits. It uses fixed wording for the neutral clarification and sends the reference answer only through the solution transition.

The source material lives in [`lib/conceptCard.ts`](lib/conceptCard.ts), the state machine in [`lib/tutorEngine.ts`](lib/tutorEngine.ts), and the model integration in [`app/api/tutor/route.ts`](app/api/tutor/route.ts). See [`SPEC.md`](SPEC.md) for the exercise and correctness criteria.

## State-machine flow

| Event | Result |
| --- | --- |
| Start or reset | The run is active with zero turns, zero hints, and no revealed solution. |
| Turn 1 clarification | The engine may ask one neutral clarification. A run that uses it can receive one hint total. |
| Unresolved attempt before turn 3 | The engine may give the next progressive hint. The first hint focuses on the initial midpoint, and the second on narrowing the search range. The maximum is two hints per run. |
| Blank, off-topic, or recognized prompt-override input | A brief redirect consumes a turn and preserves the hint count. A redirect on turn 3 closes the run without a reveal. |
| Correct trace | The run closes with **Demonstrated Understanding** if no hint was used or **Developing** if the learner used a hint. |
| Turn 3 unresolved/partial | The run closes, displays **Getting Started**, and shows the worked solution table with a concise explanation. |
| **Show Solution** or plain answer request | Counts as the current turn, displays **Getting Started**, and reveals the worked solution immediately. |

## Project description (≤150 words)

AI Learning Companion is a Socratic Binary Search tutor built around a "Teach, Don't Tell" learning flow. Rather than giving away answers upfront, it evaluates a learner's step-by-step trace against a grounded Binary Search Concept Card using Google Gemini (`gemini-3.5-flash-lite` with `gemini-3.8-flash` fallback) behind a server-side Next.js API route so API keys never reach the browser. A strict TypeScript state machine enforces at most 3 learner turns, 2 progressive hints, and 1 Turn-1 neutral clarification, while rejecting prompt-injection attempts and premature answer leaks. Hints target specific misconceptions (such as 1-based indexing or linear scanning) based on conversation context. Each completed run reports one evidence-based understanding label (**Demonstrated Understanding**, **Developing**, or **Getting Started**), a concise explanation, one tailored next-step recommendation, and a **Start New Run** reset control.

## Automated tests

```bash
npm test           # Run all Vitest suites once
npx vitest --ui    # Open the interactive runner
npm run build      # Verify the production build and TypeScript checks
```

The tests mock Gemini, so they run without network access or a key. They cover the transition limits, answer classification outcomes, solution reveals, redirects, provider fallback, and the **Start New Run** interaction.

## Known limitations

- The tutor supports one fixed Binary Search exercise grounded in the provided Concept Card.
- When the Gemini API is temporarily unavailable or rate-limited, the tutor falls back to template-based hints labeled **Fallback Mode (AI temporarily unavailable)**.
- Live model access depends on the configured Gemini account, model availability, and quota. Automated tests verify the provider handoff with mocks.
- The app has no account or database. Run state lives in browser memory and is sent with each request. Refreshing the page clears it, and the server validates the state supplied by the browser without keeping an authoritative run history.
- The tutor does not ask for personal details, but free-text learner messages are sent to Gemini as entered when model assessment is enabled. Keep responses focused on the exercise.

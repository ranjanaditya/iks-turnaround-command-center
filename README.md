# IKS Health Turnaround Command Center

An eight-screen React and TypeScript prototype of the Director, PMO interview case. The first screen opens on the recommended portfolio at day zero. The six decision approvals begin open so the presenter can record them during a rehearsal. Selecting a scenario changes the plan being examined. Marking a decision records an approval and its day.

## Open the prototype

Open the [interview panel demo](https://iks-turnaround-command-center.vercel.app/) without signing in. Vercel automatically updates this URL after a successful build from `main`.

Open **dist/Turnaround Command Center.html** in a browser for a completely offline demo, including the first launch. The hosted edition also caches its screens and fonts after the first successful online load. The evidence library includes external source links, which require a connection.

For development, use Node 22 or later.

```sh
npm ci
npm run dev
```

```sh
npm test
npm run build
npm run preview -- --port 4187
```

The build produces the deployable static site in `dist` and the portable HTML inside it. All three typefaces are bundled locally. State is stored in the current browser.

## Present the case

- Start the guided tour on **Answer**. Space and the left and right arrow keys move between stops. Auto-play takes 20 seconds per stop. Escape exits.
- Use **1–8** to jump between screens. Use **P** for presenter view with an elapsed timer. The day slider moves by one day with an arrow, or ten with Shift and an arrow.
- On **Answer**, mark a decision and inspect its entry under **Operating system → Decision log**. For the contract counter-offer, complete the readiness checklist and obtain COO and CTO sign-off before recording the CEO decision. The same checklist is available on **$16M deal** and **Stakeholders**.
- On **Portfolio**, apply the pause and stop or withdraw a squad. Function rows retain exhibit demand because the case gives no signed-off replacement allocation.
- On **$16M deal**, drag the full-scope date. The pilot and contractual dates remain distinguishable from the internal delivery target.
- On **Stress test**, start the inject, log each response and reveal the recommendation. The CTO shock changes Technology availability across the app and trips T5. **T** starts or pauses the five-minute script.
- Open **Ask PMO Copilot** for the offline console. **Cmd/Ctrl+K** opens the command palette. Answers have source chips, a trust label and a tool trace. The copilot can draft a decision memo, a client counter-offer or the fortnightly CEO readout. Add a note to the readout and print it from the console or presenter tools.

## Case figures used in the instruments

| Where to look | Figure and interpretation | Source | Test coverage |
| --- | --- | --- | --- |
| Answer and Portfolio | 79 demanded / 47 available. Ratios are 1.69, 1.64, 1.80, 1.60 and 1.71 by function | X3 | Five demand ratios and original total |
| Portfolio | About 6.6 FTE per $1M. Pause releases about 18, stop about 8. Demand becomes about 53, about 6 over baseline supply | X2, X3, A6 | Portfolio proxy and functional releases |
| Portfolio and Stress test | A withdrawn squad leaves Technology at 9–10 of 23, a 13–14 FTE gap | X3, X5, A8 | Squad range and cumulative shocks |
| Stress test | $28.0M claimed, $22.0M after overlap, $13.8M continuing on $8.0M spend | B0–B5, X2, X5, A5 | Both claimed ceilings and spend |
| Stress test | $5M–$9M illustrative planning range at 37%–67% realisation | B5, E2 | Both realisation ranges |
| Deal | About $44,000 daily revenue. Full scope on days 100, 120 and 140 defers $1.8M, $2.6M and $3.5M before pilot billings | X4, K2 | Launch-day boundary cases |
| Deal | Liability at typical caps is $24M–$48M. Annual revenue is about $355,000 per FTE | X4, E12 | Fees, caps and revenue per FTE |
| Commitments | At month six, 13% and 19% new run-rates yield 19.0% and 22.0% trailing attrition | C4, A1 | Rolling window and endpoints |
| Commitments | 18.0% illustrative in-period average versus the 19.5% EBITDA exit run-rate | C2, E1 | Outcome interpolation and average |
| Stakeholders | Five programmes at 13 sponsor hours require 65 hours against four available | X5, E11 | Ownership and weekly hours |

The unmodified seed is in `src/data/case-data.json`. Shared calculations are in `src/lib/calc.ts`. The four what-if patterns, twelve scripted answers and nine claim corrections use the supplied case records. Interim outcomes remain illustrative until re-baselining.

## Relationships available in the demo

| Screen | Interaction |
| --- | --- |
| Answer | Programme nodes show their resource demand. A decision highlights its programmes and affected protected outcomes. A metric opens its calculation and sources. |
| Commitments | Expand a commitment for the negotiated terms, the day-180 test and cited evidence. Inspect a month on the trailing-window chart. |
| Portfolio | Programme rows trace their functions. Function rows trace the programmes that draw on them. |
| Roadmap | Select a station to trace its predecessors, successors and resource order. Scrubbing changes the phase and which stations are due. |
| Operating system | Inspect a forum for membership and purpose. T5 reflects the CTO withdrawal. |
| Deal | The selected full-scope day updates the date marker, testing window, risk flag and deferred revenue. |
| Stakeholders | Inspect a role for its trade and decision rights. Complete the three readiness checks before COO and CTO sign-off. |
| Stress test | Each incoming shock updates its KPI. The two portfolio cuts enter the bridge when the recommendation is revealed. |

## Optional live copilot

The static build and the standalone HTML use the offline provider. The optional serverless handler is in `api/copilot.ts`. A deployment that supports Node API routes can enable it with `VITE_LIVE_COPILOT=true` at build time and server-only `COPILOT_API_KEY` and `COPILOT_MODEL` environment variables. Use a tool-capable Chat Completions model supporting temperature 0.2. The route calls the same calculation functions as the browser. Local claim guards and deterministic what-ifs take precedence. A missing key, invalid source or provider failure returns the user to the offline case.

## Reproduce the checks

Run the preview on port 4187 and use the following commands with Google Chrome installed.

```sh
node scripts/presentation-check.mjs
node scripts/case-workflow-check.mjs
node scripts/offline-check.mjs
```

The presentation check exercises the decision log, contract simulator, incident state, keyboard tour, copilot and offline reload. It captures all eight screens in both themes, checks four viewport sizes and runs axe at desktop size. Screenshots, the print layout and the machine-readable results are written to `test-results`.


The production Vercel project builds the demo from this repository. It works without credentials or an AI API key. To share a portable copy, use **dist/Turnaround Command Center.html** from a production build.

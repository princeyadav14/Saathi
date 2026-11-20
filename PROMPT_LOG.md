# Prompt log

Every prompt given to Claude Code while building Saathi, with a one-line outcome. Newest at the bottom.

---

## 1. Plan before code

> Read CLAUDE.md fully before anything else. I'm building a mobile-first prototype of a ride-sharing app for IIT Kanpur students, and it's part of a product case study I'm submitting, so the thinking matters as much as the code.
>
> Don't write any code yet. First give me:
> 1. The folder structure you'd use
> 2. The order you'd build it in, phase by phase
> 3. Anything in my brief that's unclear, contradictory or risky, with what you'd suggest as the default for each
>
> Also start PROMPT_LOG.md and add this prompt as the first entry.

**Outcome:** Wrote a plan: folder structure, an 8-phase build order (engine and tests first), and 20 unclear or risky points in the brief, each with a default. No code written.

---

## 2. Approve plan with changes, start Phase 0

> Your plan (the one in ~/.claude/plans) is approved with these changes. The approval menu froze in my terminal, so I'm approving here.
>
> Go with all your defaults (1–20), including react-router-dom. Changes:
>
> - #5: keep "post before requesting", but make it quick. The post form should come pre-filled with everything from the search, so I only have to set flexibility and group size.
> - #7: keep the fair split, but the request sheet must show both sides ("You'd leave 30 min later · They'd leave 30 min earlier") and let me adjust the time before sending.
> - Demo personas must have obviously fake WhatsApp numbers (like +91 90000 000xx), never real-looking ones.
> - Make one git commit at the end of every phase with a clear message.
> - Add reference/ to .gitignore right at the start.
> - Do ONE phase at a time. After each phase, stop and tell me what you built, what I should click or check, and any decision you made on your own. Don't start the next phase until I say so.
>
> First add my previous prompt and this one to PROMPT_LOG.md. Then start Phase 0 (scaffold + design tokens + empty shell). Don't deploy to Vercel yet.

**Outcome:** Phase 0 done: Vite + React + TS + Tailwind + Vitest scaffold, design tokens, Inter, mobile frame, router shell with placeholder screens. Build and tests pass. Committed.

---

## 3. Phase 1: matching engine

> Phase 0 looks good, and I agree with all your decisions, including the darker green for text and "Find" as the tab name.
>
> Go ahead with Phase 1: the matching engine with no UI (types, config, geo, time, capacity, matching, format), following CLAUDE.md §6 and the defaults we agreed.
>
> A few things that matter to me for this phase:
> - Write test names in plain English that a non-engineer can read, e.g. "Aman (5–6 PM, can leave 30 min early) matches Rohan leaving at 5:30 as Flexible". These tests become my evals deliverable.
> - Use a few named personas in the tests so the scenarios feel real, not just trip A and trip B.
> - Cover the edge cases from your plan: midnight crossing, 1-day flex, the exact 2 km / 25% / 8 km boundaries, off-by-one-minute flexibility, capacity exactly full, self-match, same-gender, and a group too big for any allowed vehicle.
>
> When you're done, stop and give me:
> 1. A table of every rule with the tests that cover it
> 2. Any rule where you weren't sure what the right behaviour was, and what you chose
> 3. Test count and pass/fail
>
> Then commit and log this prompt in PROMPT_LOG.md.

**Outcome:** Built the matching engine as pure functions (types, places/vehicles/rules config, time, geo, capacity, matching, validation, format), with 117 plain-English persona tests (128 in total with the token tests), all passing. Mutation-checked: breaking the thresholds or the touching-spans rule makes tests fail. Committed.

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

---

## 4. Faster: fixed routes + data layer, no map

> I'm short on time and usage, so let's go faster: fewer phases, shorter summaries, only what's needed for a working demo.
>
> 1) Replace the straight-line "on the way" rule with fixed routes in src/config/routes.ts (ordered place IDs):
> - city: iitk-gate → kalyanpur → rawatpur → swaroop-nagar → moti-jheel → z-square → kanpur-central → anwarganj
> - No other routes yet (airport, Lucknow, Rave Moti = same-destination only). I'll add more later.
> Rules: same "from" place required; same destination = match; different destinations match only if both are on the same route after the pickup (earlier stop dropped first; return trips read the route in reverse). Remove the 25%/8 km detour rule and detourKm; show copy like "Drops you at Z Square first, then goes on to Central". Update CLAUDE.md §6 and the tests (on-route match, Central vs Lucknow Airport rejected, return trip, different pickup rejected).
>
> 2) Data layer, kept simple: repository interface + localStorage, seed data (about 30 trips, 12 personas with fake +91 90000 numbers, mixed group sizes, 2 rides already partly filled, dates relative to today, several on-route matches), and rides.ts with only: send request, accept (forms or joins a ride), decline, cancel. Vehicle is fixed when the ride forms; if the host cancels, the ride ends. No vehicle upgrades, no host handover.
>
> Skip the map entirely; it's future scope now. Update CLAUDE.md to say so.
>
> Short summary when done: what changed, test count, anything I must decide. Commit and log this prompt.

**Outcome:** Fixed routes replace distance maths (geo.ts removed, place IDs now kebab-case). Data layer added: async repository + localStorage (reseeds after 3 days), seed (12 personas, 33 trips, 2 rides, 3 pending requests), rides.ts (send/accept/decline/cancel). Map removed from scope and deps. 156 tests pass; build passes. Committed.

---

## 5. Build all the screens

> Keep both decisions as they are: places on no route match only the exact same destination, and a ride with one trip left ends. Make sure that remaining trip goes back to "open" and shows up in search again.
>
> Now build all the screens in one go, using the design system from Phase 0 and CLAUDE.md §7 (no map):
> 1. Welcome: IITK email sign-in (domain check only) + "Try demo as…" persona picker
> 2. Find: "Where to?" place picker, date chips, group size stepper, results in Perfect and Flexible sections with "Join ride (N seats left)" cards and the drop-order line, and a "Post your trip" nudge
> 3. Post trip: the full form with two flexibility controls and the live summary line; pre-filled when coming from a search
> 4. Request sheet: shows both sides of the compromise, time editable within both people's limits
> 5. My trips: my trips, ride members and seats left, incoming/outgoing requests with accept/decline, WhatsApp link shown only after acceptance, and a badge for pending requests
> 6. Settings: switch persona, reset demo data
>
> Every screen needs an empty state. Keep it clean and Uber-like: one clear black primary button per screen. Then run the demo flow yourself (A posts, B finds and requests, A accepts, B sees the contact, C joins until it's full) and fix anything broken. Short summary, commit, log this prompt. Stop before any deploy.

**Outcome:** All six screens built (Welcome, Find, Post trip, Matches + request sheet, My trips, Settings) with empty/loading/error states. A shrinking ride returns the last trip to open (tested). Demo flow (A posts, B requests, A accepts, B sees contact, C joins until full) runs as a UI test; fixed a My trips bug where the cancel-confirm state reset on re-render. 166 tests pass, build passes. Committed, not deployed.

---

## 6. Polish fixes, evals, Vercel prep

> Checked the app in the browser at phone width. It looks good. A few fixes, then the final step:
>
> Fixes:
> 1. Meeting times must be at least 15 minutes from now and rounded to 5 minutes (it showed "Meet 9:24 PM" at 9:23 PM, and "4:53 PM" on a request).
> 2. Match card hierarchy: put the meeting time first and bold, with the compromise text on the same line (e.g. "9:40 PM · No change for either of you"). Move their leave window into smaller grey text.
> 3. If a trip's leave window ends within the next hour, show a small "Leaving soon" label.
> 4. Incoming requests on My trips must show what accepting means for me, using the same compromise copy as match cards (e.g. "You'd leave 10 min earlier") plus the vehicle and seats ("3 people · fits in a cab").
> 5. Keep the six flexibility chips (None, 15m, 30m, 1h, 3h, 1 day) on one line at 390px width. Make them slightly smaller or let the row scroll sideways.
> Add tests for 1, 3 and 4.
>
> Final step:
> 1. Write EVALS.md: (a) the rules → tests table with test count, and the "we broke the rules on purpose and the tests caught it" check; (b) 6 scripted persona scenarios with steps and expected results, marked pass/fail; (c) known limitations (fixed places and routes, no notifications, mocked login, demo data only, no payments, no map).
> 2. Prepare for Vercel: production build works, vercel.json SPA rewrite, works in a fresh browser with no saved data.
> 3. Give me the exact commands to deploy with the Vercel CLI. I'll run them myself in a separate terminal.
> Short summary, commit, log this prompt.

**Outcome:** Meeting times are now 15+ minutes ahead and on 5-minute marks (matching, requests and the request sheet); match cards lead with a bold meeting time and compromise, with the leave window in small grey text and a "Leaving soon" label; incoming requests show the compromise plus people, vehicle and seats; flexibility chips are compact in a single scrollable row. EVALS.md written (rules to tests table, 12/12 deliberate mistakes caught, 6/6 scripted scenarios pass, limitations). Vercel prep done (vercel.json, .vercelignore, Node 22, deep links verified on the built site). 202 tests pass; build passes. Committed, not deployed.

---

## 7. Add the live link

> The app is live at https://saathi-one-silk.vercel.app. Add the link to README.md and EVALS.md, add a line for reviewers ("Use 'Try demo as…' to switch between students and see both sides of a request"), commit, and log this prompt.

**Outcome:** Live link and the reviewer line added to the top of README.md and EVALS.md. Checked that the live site and a deep link (/trips) both return 200. Committed.

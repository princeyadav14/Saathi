# Saathi: evals

**Live app: https://saathi-one-silk.vercel.app** (no login needed)

**For reviewers:** Use "Try demo as…" to switch between students and see both sides of a request.

How I checked that the matching rules and the screens do what the brief ([CLAUDE.md](CLAUDE.md) §6 and §7) says.

- **Run everything:** `npm test` (202 tests, about 10 seconds).
- **Read every test as a sentence:** `npx vitest run --reporter=verbose`. Test names are written as plain-English scenarios with named people (Aman, Rohan, Priya, Sneha, Kabir, Meera, Ishaan, Arjun, Dev), so they can be read without knowing the code.
- **Result at the time of writing:** 202 passed, 0 failed, 15 test files.

Three kinds of evidence, from cheapest to most realistic:

| Kind | What it checks | Where |
|---|---|---|
| Rule tests | One matching rule at a time, including the exact boundaries | `src/lib/*.test.ts` |
| "Break it on purpose" check | That the rule tests would notice if a rule were wrong | `evals/mutation_check.py` |
| Scripted persona scenarios | Whole journeys through the real screens, driven like a person would | `src/ui/*.test.tsx` |

---

## A. Rules and the tests that cover them

**202 tests in total.** The rows below add up to 202.

| # | Rule (brief section) | Tests | Count | Examples of what is checked |
|---|---|---|---|---|
| 1 | Widened span, adjustment, and which meeting time is chosen (§6 Time) | `time.test.ts` | 10 | "Aman's 5–6 PM span, with 30 min earlier and 1 h later flex, widens to 4:30–7:00 PM". "Aman (5–6 PM, can go 1 h later) and Rohan (7–8 PM, can go 1 h earlier) split the gap fairly: 6:30 PM, 30 min each". |
| 2 | Perfect vs Flexible, and the compromise shown (§6) | `matching.test.ts` | 5 | "Aman (5–6 PM, can leave 30 min early) matches Rohan leaving 4:30–4:45 PM as Flexible: You'd leave 15 min earlier". "Without that flex, they do not match at all". |
| 3 | Time edge cases: one minute short, midnight, a whole day, expired | `time.test.ts` | 8 | "Rohan from 6:31 PM with 30 min flex misses Aman by one minute; with 31 min he just touches and it counts". "11 PM to 1 AM ends on the next day". "Meera leaves exactly 1 day earlier". |
| 4 | Meeting times are at least 15 minutes away and on a 5-minute mark | `meetingTime.test.ts`, `requestImpact.test.ts` | 13 | "At 9:23 PM the earliest meeting time offered is 9:40 PM (never 9:24 PM)". "Asking for 9:10 AM at 9:00 AM is refused; 9:15 AM is fine". "Two trips that both leave by 9:33 PM cannot be met at 9:23 PM". |
| 5 | "Leaving soon" when the leave window ends within the next hour | `meetingTime.test.ts` | 6 | "A window ending in exactly 60 minutes is leaving soon; in 61 minutes is not". "Expired with no flex is not leaving soon; with 30 min later flex it is". |
| 6 | Fixed routes: same pickup, same destination, same route in the same direction, return trips (§6 Route) | `route.test.ts`, `matching.test.ts` | 14 | "Z Square and Kanpur Central are on the city route: Z Square is dropped first". "Kanpur Central and Lucknow Airport are not on one route". "From Kanpur Central, Rawatpur and campus share: Rawatpur first on the way back". "Kalyanpur and campus-gate pickups never share". |
| 7 | Group size, capacity and vehicle (§6 Group size) | `capacity.test.ts`, `matching.test.ts` | 18 | "2 + 2 in a cab fill it exactly, 0 seats left". "2 + 3 who only accept cabs cannot share (5 > 4)". "A group of 7 who only allow autos and cabs is told it needs a big auto". "An auto-only and a cab-only group never share". |
| 8 | Joining an existing ride (§6) | `matching.test.ts` | 10 | "Aman can join as a Perfect match and the cab becomes full". "With only 15 min of flex he cannot make the 5:30 PM ride, and the ride does not move for him". "Aman with a friend cannot join: the cab has 1 seat and the vehicle never changes". |
| 9 | Hard filters: never yourself, no cancelled/full/expired trips, same-gender from either side | `matching.test.ts` | 8 | "Aman never matches his own other trip". "Priya (same-gender only) does not see Aman, and Aman does not see Priya's trip". "Kabir, who has not set a gender, never matches a same-gender-only trip". |
| 10 | Ranking: perfect, then less total change, then same destination, then fewer stops, then earlier | `matching.test.ts` | 2 | "Orders four candidates for Aman correctly". "Two otherwise equal matches are ordered by the earlier time". |
| 11 | Search without posting (§3.1) | `matching.test.ts` | 4 | "Searching Kanpur Central on 12 Dec shows every trip that day as Perfect". "Meera on 13 Dec, who can leave a day early, shows as Flexible". |
| 12 | Post-a-trip form rules and the train/flight default (§5, §7) | `validation.test.ts` | 10 | "Train or flight: can leave later defaults to 0". "Flexibility of exactly 1 day is allowed, 1 day and 1 minute is not". "Kabir, who has no gender set, cannot ask for same-gender-only". |
| 13 | Requests and rides: send, accept (forms or joins), decline, cancel, post (§4, §5) | `rides.test.ts` | 22 | "Arjun (Lucknow Airport) cannot ask Aman (Central)". "When Aman accepts, a cab ride forms at 5:30 PM with 3 people and 1 seat left". "When the host cancels, the ride ends". "When a ride shrinks to one trip, that trip is open again and shows up in search". |
| 14 | Incoming requests show what accepting means for me | `requestImpact.test.ts` | 4 | "You'd leave 10 min earlier · They'd leave 5 min later". "3 people · Fits in a cab · 1 seat left". |
| 15 | Display text: durations, compromise copy, vehicle, seats, route, times (§6 copy) | `format.test.ts`, `meetingTime.test.ts` | 28 | "1 day", "1 h 20 min". "Drops you at Z Square first, then goes on to Central". "Tomorrow, 9:40 AM". |
| 16 | Demo data and saving (§9) | `seed.test.ts`, `localRepository.test.ts` | 14 | "12 personas, every one with an obviously fake +91 90000 000xx number". "Every seeded trip is valid by the form's own rules". "Demo regenerates after 3 days so trips are never all in the past". "Corrupt saved data does not crash the app". |
| 17 | Colour contrast (§8 accessibility) | `tokens.test.ts` | 11 | "Every text colour pair passes WCAG AA (4.5:1)". Plain `#16A34A` green is too light for text, so darker green is used for text. |
| 18 | Screens: card layout, incoming requests, chips, and the scripted scenarios in section B | `cards.test.tsx`, `demoFlow.test.tsx`, `scenarios.test.tsx` | 15 | See sections B and the list below. |
| | **Total** | 15 files | **202** | |

Screen checks outside the six scenarios (in `cards.test.tsx` and `demoFlow.test.tsx`):
- A trip leaving within the hour shows "Leaving soon"; one leaving days from now does not.
- The card opens with a bold meeting time on a 5-minute mark, at least 15 minutes away, with the compromise on the same line; their leave window is small grey text.
- Aman's incoming request from Ishaan shows the compromise and "3 people · Fits in a cab · 1 seat left".
- Both flexibility rows show None, 15m, 30m, 1h, 3h and 1 day in a single non-wrapping row.
- Declining a request; the sign-in domain check; a new student signing up and seeing empty states; "Reset demo data" bringing the seed back.

### "We broke the rules on purpose and the tests caught it"

A test suite that passes proves little unless it would fail when the code is wrong. So `evals/mutation_check.py` makes one deliberate mistake at a time, runs all 202 tests, and puts the code back. A rule counts as covered if at least one test fails. Results are saved in `evals/mutation-results.json`.

**12 of 12 deliberate mistakes were caught.**

| Mistake introduced | Tests that failed | One of them |
|---|---|---|
| Different pickup places may share a ride | 3 | "Arjun picking up from Kalyanpur cannot share with Aman picking up at the campus gate" |
| Opposite directions on the route may share | 1 | "From Rawatpur, Kanpur Central (ahead) and campus (behind) go opposite ways" |
| Spans that only touch stop counting as overlapping | 3 | "With 31 min of flex Rohan just touches 6:00 PM, and touching counts as a match" |
| No 15-minute lead time | 9 | "At 9:23 PM the earliest meeting time offered is 9:40 PM" |
| No 5-minute rounding | 9 | "Every time offered is a multiple of 5 minutes" |
| A vehicle may be one seat over capacity | 8 | "A group of 2 and a group of 3 who only accept cabs cannot share (5 > 4)" |
| Same-gender-only is ignored | 5 | "Priya (same-gender only) does not see Aman" |
| A user can match with their own trip | 6 | "Aman never matches his own other trip" |
| Perfect matches ranked after flexible ones | 1 | "Orders four candidates for Aman correctly" |
| A host cancelling does not end a ride of three or more | 1 | "When Aman (the host) cancels, the ride ends and Rohan and Ishaan are open to match again" |
| A full ride is not marked full | 2 | "Ishaan asks to join … the cab is now full" |
| "Leaving soon" window changed from 60 to 30 minutes | 3 | "A window ending in 40 minutes is leaving soon" |

To repeat it: `python evals/mutation_check.py` (commit your work first; it restores every file it touches).

---

## B. Six scripted persona scenarios

These run against the seeded demo data through the real screens (sign-in, Find, Post trip, request sheet, My trips, Settings), driven by clicks and typing, in a simulated browser. Dates are relative to today, so they never go stale. "Result" is from the latest run.

### Scenario 1: A posts, B finds and requests, A accepts, B sees the contact, C joins until full
*Test: `demoFlow.test.tsx` — "works end to end across three personas"*

| Step | Who | Action | Expected |
|---|---|---|---|
| 1 | Aman | Posts IITK gate to Rawatpur, 5–6 PM, 5 days from now | Summary reads "You'll see people leaving between 4:30 PM and 6:30 PM". "Your trip is posted" appears. |
| 2 | Kabir | Searches Rawatpur on that day | Aman's card is a "Perfect match" with "No change for either of you". |
| 3 | Kabir | Taps Request to share, posts the pre-filled trip, then sends the request | Request sheet preview says "No change for either of you". Toast "Request sent". |
| 4 | Kabir | Opens My trips | Request shows "Waiting". No WhatsApp link yet. |
| 5 | Aman | Sees the pending-request badge, opens My trips, taps Accept | A ride forms: auto, 2 of 3 seats taken, with a WhatsApp link to Kabir. |
| 6 | Kabir | Opens My trips | Ride shows a WhatsApp link to Aman (`wa.me/919000000001`). |
| 7 | Dev | Searches Rawatpur | Sees "Ride with Aman + Kabir" with "Join ride (1 seat left)"; requests and sends. |
| 8 | Aman (host) | Accepts Dev | "3 of 3 seats taken", "Full", trip status "Ride full". |
| 9 | Tanvi | Searches Rawatpur | The full ride is not offered; "No one going to Rawatpur". |

**Result: Pass**

### Scenario 2: Different destinations on the same route share; other routes do not
*Test: `scenarios.test.tsx` — Scenario 2*

| Step | Who | Action | Expected |
|---|---|---|---|
| 1 | Kabir | Searches Kanpur Central, 2 days from now | Meera (to Z Square): "Drops at Z Square first, then goes on to Central". Dev (to Rawatpur): "Drops at Rawatpur first, then goes on to Central". Ananya (to Anwarganj): "Drops you at Central first, then goes on to Anwarganj". Aman: "Same destination". |
| 2 | Kabir | Changes destination to Lucknow Airport | "No one going to LKO Airport" and no cards. |

**Result: Pass**

### Scenario 3: A flexible match from another day, with the compromise shown
*Test: `scenarios.test.tsx` — Scenario 3*

| Step | Who | Action | Expected |
|---|---|---|---|
| 1 | Kabir | Searches Lucknow Airport, 8 days from now | Aman (leaving 10 AM–1 PM that day) is a Perfect match: "No change for either of you". |
| 2 | Kabir | Looks at the next card | Arjun (leaving the next morning, can go 1 day earlier) is Flexible: "They'd leave 8 h earlier". |
| 3 | Kabir | Looks at section order | "Perfect matches" is listed before "Flexible matches". |

**Result: Pass**

### Scenario 4: Same-gender-only trips are visible only to the same gender
*Test: `scenarios.test.tsx` — Scenario 4*

| Step | Who | Action | Expected |
|---|---|---|---|
| 1 | Aman (male) | Searches Kanpur Central, tomorrow | Other trips show; Priya's same-gender-only trip does not. |
| 2 | Kabir (no gender set) | Same search | Priya's trip does not show. |
| 3 | Sneha (female) | Same search | Priya's trip shows. |

**Result: Pass**

### Scenario 5: A group too big for the vehicles it allows is stopped
*Test: `scenarios.test.tsx` — Scenario 5*

| Step | Who | Action | Expected |
|---|---|---|---|
| 1 | Ishaan | On Post trip, sets 7 people and removes big cab and big auto | Message: "7 people need a big auto. Add it to the vehicles you're okay with." |
| 2 | Ishaan | Taps Post trip | Nothing is posted. |
| 3 | Ishaan | Adds big auto back, taps Post trip | Message disappears; "Your trip is posted". |

**Result: Pass**

### Scenario 6: When the host cancels, the ride ends and the other trip is open and searchable again
*Test: `scenarios.test.tsx` — Scenario 6*

| Step | Who | Action | Expected |
|---|---|---|---|
| 1 | Rohan (host of the seeded ride with Sneha) | Cancels his Kanpur Central trip | Warning "cancelling ends the ride for everyone". After confirming: "Trip cancelled", ride panel gone. |
| 2 | Sneha | Opens My trips | Her trip is "Open", with no ride. |
| 3 | Kabir | Searches Kanpur Central, tomorrow | Sneha's trip appears on its own; no "Ride with Rohan" card. |

**Result: Pass**

**Scenarios: 6 of 6 pass.**

---

## C. Known limitations

These are choices for the prototype, not bugs.

- **Fixed places and routes.** Only 12 places and one route (campus gate → Kalyanpur → Rawatpur → Swaroop Nagar → Moti Jheel → Z Square → Kanpur Central → Anwarganj, and the reverse). Airports, Lucknow and Rave Moti match only the exact same destination. More routes go in `src/config/routes.ts`. Place coordinates are approximate.
- **No notifications.** Nobody is told about a request, an accept or a decline. The only signal is the badge on My trips, which needs them to open the app.
- **Mocked login.** Only the @iitk.ac.in domain is checked. There is no password or verification, and an existing student's email signs you in as them.
- **Demo data only.** Everything lives in the browser's localStorage. There is no backend, so trips are not shared between devices or people. The seed regenerates after 3 days.
- **No payments or fare estimates.** No money, savings numbers or split-the-fare.
- **No map.** No background map and no route lines. The route is described in words ("Drops at Z Square first, then goes on to Central").
- **Rides are simple.** The vehicle is fixed when a ride forms (no upgrades). If the host cancels, the ride ends. There is no handing over to a new host and no merging of two rides. A ride with one trip left ends.
- **Everyone in a ride can see everyone's WhatsApp number** once they are in the ride together.
- **Times assume India Standard Time.** Times show in the device's time zone.
- **No in-app chat, live tracking, staff accounts, or driver features.**

What the automated tests cannot see:
- **How it looks.** The tests run in a simulated browser with no layout, so things like the flexibility chips fitting on one line at 390px width, spacing and colours must be checked by eye. The tests only confirm the chips are in one non-wrapping, sideways-scrollable row.
- **Real date and time pickers.** The tests set values directly; a phone's own picker is not exercised.
- **Real-world accuracy.** The matching logic is tested against rules, not against whether students actually find it useful. Talking to the 5–6 friends again with the prototype is the real test.

# Saathi: campus ride-sharing app for IIT Kanpur

This is my brief for the app. Read it before every phase. If something here is unclear or seems wrong, ask me
instead of guessing. I drafted this spec with Claude's help; the product decisions are mine.

## 1. The problem
Right now at IITK, if you want to share a cab or auto out of campus, the only option is the ride-share WhatsApp group.
Messages only show up when someone is leaving right now, they get lost in the chaos, and most people keep the group
on mute anyway, so nobody scrolls back looking for a ride. The group also can't hold everyone. The campus is about
10x bigger than a WhatsApp group's member limit, and that's before counting staff. People even ask "anyone on the
same train?" there and rarely get an answer. So most of us end up paying for the whole cab alone, even when someone
else was going the same way around the same time.

## 2. Who it's for
Students who go off campus regularly: to the station or airport before breaks, to the city for outings. They care
about the cost, they're okay adjusting their time a bit if it means sharing, and they're already in the WhatsApp
group but almost never find a match through it. Often it's not one person but a small group (2, 3, sometimes more)
looking for others to fill the vehicle. I've talked to 5–6 friends about this and all of them want a better way to
find someone to share with.

## 3. What makes this different (don't lose this)
1. **Search instead of scrolling.** I should be able to put in where I'm going and when, and straight away see who
   else is going. No posting and waiting for replies.
2. **A time span, not a fixed time.** People fill a form saying "I need to leave between 5 and 6", plus how much
   they're willing to bend: separately for earlier and later. If I'm okay going 30 min early, I should see someone
   leaving at 5:30. Sometimes I'd even leave a whole day early if it means not going alone.
3. **Different destination, same way.** Two people going to different places can still share the same cab if one
   drop is on the way to the other. WhatsApp can never show you that.
4. **Groups, not just individuals.** Every trip says how many people are already together (1, 2, 3 … 8). A ride can
   keep filling up with more people/groups until the vehicle is full.
5. **A form, not free text.** I decided against parsing WhatsApp-style messages. Filled fields are accurate and
   easy to match; parsing text adds mistakes.

## 4. Prototype scope
IN scope:
- Sign in with an @iitk.ac.in email (mocked: validate the domain; no real auth). Name, hall, gender (optional).
- Post a trip through a structured form.
- Search/browse trips by destination + date without posting.
- Matching: perfect matches and flexible matches, with the compromise shown clearly.
- Group rides: a ride keeps accepting more people/groups until the vehicle's capacity is reached.
- Send a request to join/share, accept/decline; WhatsApp contact revealed only after acceptance.
- "My trips": posted trips, incoming and outgoing requests, who's in the ride, seats left.
- Demo mode: switch between seeded personas so a reviewer can see both sides of a request.

OUT of scope / future (mention in the UI where relevant, do not half-build):
- Maps of any kind (home background map, route lines). Future scope.
- Picking any address on a map (prototype uses a fixed list of ~12 common places; open map search is next).
- Staff accounts (students only for now).
- Fare estimates or savings numbers, payments, live GPS tracking, in-app chat, push notifications,
  real authentication, driver-side features, real road-routing APIs.

## 5. Data model
Place: { id, name, shortName, lat, lng, type: campus|station|airport|city }
  Seed ~12 places used by IITK students: IITK campus main gate, Kalyanpur, Rawatpur, Z Square Mall, Kanpur Central,
  Kanpur Anwarganj, Kanpur Airport (Chakeri), Lucknow Airport, Lucknow Charbagh, Swaroop Nagar, Moti Jheel, Rave Moti.
  Coordinates are approximate. Mark with a comment `// approx, verify on maps`. Keep the list in one file so I can edit it.

Vehicle types and capacity (defaults in one config file, editable):
  auto = 3, cab = 4, big cab (SUV) = 6, big auto = 8.

Trip: {
  id, userId, fromPlaceId, toPlaceId,
  windowStart: ISO datetime, windowEnd: ISO datetime,      // preferred span, may cross midnight
  flexEarlierMin: 0..1440, flexLaterMin: 0..1440,          // TWO separate numbers
  groupSize: 1..8,                                          // how many people are already together
  vehiclePrefs: one or more of [auto, cab, bigCab, bigAuto] // what this group is okay riding in
  purpose?: "train" | "flight" | "outing" | "other", trainOrFlightNo?: string,
  sameGenderOnly: boolean, status: "open" | "full" | "cancelled", createdAt
}
Defaults: when purpose is train or flight, flexLaterMin defaults to 0 (leaving late can mean missing it).

Ride (formed once a request is accepted): { id, tripIds[], vehicle, meetingTime, totalPeople }
  A ride stays open for more people until totalPeople reaches the vehicle's capacity.
  The vehicle is fixed when the ride forms (no upgrades). The first trip is host; if the host cancels, the ride ends.

Request: { id, fromTripId, toTripId or rideId, proposedTime, status: pending|accepted|declined|withdrawn, createdAt }

## 6. Matching rules (pure functions in src/lib/matching.ts, fully unit-tested)
Time:
- Widened span of a trip = [windowStart − flexEarlier, windowEnd + flexLater].
- Two trips are time-compatible if their widened spans overlap.
- Adjustment for a trip at time t = max(0, windowStart − t, t − windowEnd) (minutes outside its preferred span).
- Choose the meeting time t inside both widened spans that minimises max(adjA, adjB), then adjA + adjB.
- If the preferred spans overlap → adjustments are 0 → **Perfect match**. Otherwise → **Flexible match**.
- For joining an existing ride, the new trip must be compatible with the ride's meeting time.
- Meeting times are at least 15 minutes from now and always on a 5-minute mark. A trip (or ride) that can't be
  met 15+ minutes from now doesn't match. Requests enforce the same.
- "Leaving soon": shown when a trip's leave window ends within the next hour (and it hasn't expired).

Route (fixed routes in src/config/routes.ts, ordered place IDs; no distance maths):
- city: iitk-gate → kalyanpur → rawatpur → swaroop-nagar → moti-jheel → z-square → kanpur-central → anwarganj.
  Places on no route (airports, Lucknow, Rave Moti) match only the exact same destination.
- Everyone must have the same "from" place.
- Same destination = match. Different destinations match only if all are on the same route after the pickup,
  in the same direction; the earlier stop is dropped first. Return trips read the route in reverse.
- Copy: "Drops you at Z Square first, then goes on to Central".

Group size and vehicle:
- Combined people (all groups together) must fit at least one vehicle type that every group accepts.
- Show which vehicle the match would need ("Fits in a cab", "Needs a big auto") and seats left after joining.

Hard filters: never match a user with themselves; exclude cancelled/full/expired trips; respect sameGenderOnly
from either side; no shared vehicle type with enough capacity = no match.

Ranking: perfect before flexible → lower total adjustment → same destination → fewer stops → earlier time.

Each match returns: { trip or ride, kind, meetingTime, myAdjustmentMin, theirAdjustmentMin, adjustmentDirection,
  dropOrder, sameDestination, vehicleNeeded, seatsLeftAfter }.

Human-readable compromise copy (important): "You'd leave 40 min earlier", "They'd leave 1 day earlier",
"No change for either of you". Durations ≥ 24h shown in days, ≥ 60 min in hours + min.

## 7. Screens (mobile-first)
1. Welcome / sign-in (IITK email, name, hall, gender optional) + "Try demo as…" persona picker.
2. Home (no map; future scope):  a large "Where to?" search field,
   date chips (Today, Tomorrow, pick date), "How many of you?" stepper, and a demand line like
   "14 trips to Kanpur Central this week".
3. Post a trip: from/to pickers, date, leave-between start/end, two flexibility controls ("Can leave earlier by",
   "Can leave later by") with presets 0 · 15m · 30m · 1h · 3h · 1 day, group size (1–8), vehicle types okay,
   purpose, same-gender toggle. Live summary: "You'll see people leaving between 4:30 PM and 6:00 PM, 12 Dec".
4. Matches: "Perfect matches" then "Flexible matches". Card = initials avatar, name, hall, group size,
   from → to, their span, compromise badge, drop order, vehicle needed + seats left, "Request to share" button.
   Existing rides with free seats show as "Join ride (2 seats left)".
   Card hierarchy: meeting time first and bold, compromise on the same line ("9:40 PM · No change for either of you");
   their leave window in small grey text; a small "Leaving soon" label when it applies.
   Search-only users get a nudge: "Post your trip so people going your way can find you."
5. Request sheet: proposed time pre-filled with the best meeting time; editable within both widened spans.
6. My trips: posted trips, the ride and everyone in it, seats left, incoming/outgoing requests (incoming ones show what accepting means for me: the compromise copy plus
   "3 people · Fits in a cab · 1 seat left"), accept/decline,
   contact revealed after accept.
Empty states, loading states and error states are required on every screen.

## 8. Design system (inspired by Uber/Ola clarity; do NOT copy their logos, names or brand assets)
- Monochrome base: black #0A0A0A primary, white surfaces, greys #F3F3F3 / #E2E2E2 / #6B6B6B.
- One accent, green (#16A34A range), used ONLY for match/success states. Amber for "flexible" compromise badges.
- Font: Inter (Google Fonts), tabular numbers for times. Headings 700–800, tight letter-spacing (−0.02em).
  Body 15–16px. Never below 13px.
- Shapes: 12–16px radius cards, pill chips, full-width black primary buttons (52px tall), bottom sheets with a grab handle.
- Icons: lucide-react only. No emoji in UI.
- Layout: mobile frame max-width 430px, centred on desktop with a soft background. Tap targets ≥ 44px.
- Motion: subtle (150–250ms) sheet slide and card fade. No bouncy animations.
- Accessibility: WCAG AA contrast, visible focus rings, labels on every input.

## 9. Tech
- Vite + React + TypeScript + Tailwind CSS + react-router-dom. lucide-react icons. date-fns. No map library.
- State in localStorage with seeded data (30–40 realistic trips over the next 10 days, ~15 personas with Indian
  names and IITK halls, a mix of group sizes, and 2–3 rides that already have people and free seats).
  A "Reset demo data" control in settings.
- No backend for the prototype (stated assumption). Keep data access behind a small repository module so a real
  backend (e.g. Supabase) could replace it later.
- Tests: Vitest for src/lib (matching, time maths, capacity, formatting). Tests are part of the evals deliverable.
- Deploy: Vercel (public link, no login required to view).

## 10. Working rules for Claude Code
- Plan before coding a phase; keep changes scoped to the phase asked for.
- Run `npm run build` and `npm test` after each phase and fix failures before stopping.
- Do not add features listed as out of scope.
- Record every prompt I give you and a one-line outcome in PROMPT_LOG.md (newest at the bottom).

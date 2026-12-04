# Points & Paradise

A private, mobile-first web app that finds, values, ranks and tracks Chase
Ultimate Rewards travel redemptions for one owner.

It calculates cents per point (CPP), transfer math, deadlines and positioning
costs with deterministic code. It shows where every number came from and how
old it is. When it can't calculate a value, it says so instead of guessing.

It **never** books travel, transfers points, takes payments, stores loyalty or
Chase passwords, stores card numbers, scrapes websites, or makes up prices,
availability or booking links. Demo data is fictional and is labelled
**DEMO** everywhere it appears.

- Architecture, costs, schema, page map, phases and risks:
  [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
- What works today and what doesn't: see
  [Implemented vs incomplete](#implemented-vs-incomplete) below.

---

## Quick start (local)

Requirements: Node.js 20.9 or newer (22 recommended). Docker and a Postgres
server are not needed. Local development uses PGlite, an embedded Postgres
stored in `.data/pglite`.

```bash
cd points-paradise
npm install
cp .env.example .env.local

# 1. Create your password hash. Use a long passphrase of at least 12 characters.
npm run hash-password -- 'correct horse battery staple paradise'
#    Paste the output into OWNER_PASSWORD_HASH and set OWNER_EMAIL in .env.local.

# 2. Create a session secret, then paste it into SESSION_SECRET.
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"

# 3. Run the app.
npm run dev
```

Open http://localhost:3000 and sign in. Onboarding asks for your:

- card
- points balance (default 150,000)
- home airports (default SAN, LAX, SNA, ONT, BUR)
- cash budget (default $1,000)
- travel style
- flexibility
- deal types

The schema is migrated and reference data (transfer partners and data
sources) is seeded automatically the first time the app opens the database.

### Demo data

To try the app before you have real deals, use either of these:

- **Settings → Data sources →** tick **Show demo data**, then **Apply demo setting**, or
- `npm run db:seed -- --demo`

Either one adds 32 fictional deals. Among them is the Tokyo example: $5,200
cash, 75,000 miles, an illustrative 25% bonus, 60,000 Chase points, $180
taxes, about 8.37¢ per point.

Demo deals:

- are labelled "Demo only — not live"
- are never ranked as bookable
- never trigger alerts
- are removed when you turn the setting off

## Environment variables

Copy `.env.example` and fill in what you need. Every provider is optional.
The app keeps working without it and shows what is not configured.

| Variable | Required | Purpose |
|---|---|---|
| `OWNER_EMAIL` | yes | The only email that can sign in. |
| `OWNER_PASSWORD_HASH` | yes | Output of `npm run hash-password`. It is a scrypt hash, so the password itself is never stored. |
| `SESSION_SECRET` | yes in production | 32+ random characters. Used to sign the session cookie. |
| `APP_URL` | production | Public URL, used in email links. |
| `DATABASE_URL` | production | Postgres connection string (Supabase pooler). If unset, PGlite is used locally. |
| `DATABASE_POOL_MAX` | no | Postgres pool size (default 3). |
| `PGLITE_DIR` | no | Where local PGlite data lives (default `.data/pglite`). |
| `ALLOW_PGLITE` | no | Set to `true` only to run a production build on PGlite (for example a local `next start`). |
| `CRON_SECRET` | for scheduled jobs | Bearer token required by `/api/cron/*`. |
| `SEATS_AERO_API_KEY` | no | seats.aero Pro key for cached award availability. |
| `SERPAPI_API_KEY` | no | SerpApi key for comparable cash fares and hotel rates. |
| `RESEND_API_KEY`, `EMAIL_FROM` | no | Email alerts and the daily digest. |
| `ANTHROPIC_API_KEY` | no | AI-written explanations, destination ideas and trip narratives. AI is used for prose only. |
| `ANTHROPIC_MODEL` | no | Overrides the default low-cost model. |
| `UNSPLASH_ACCESS_KEY` | no | Destination photos, credited to the photographer. |
| `RSS_FEEDS` | no | Comma- or space-separated `https://` feed URLs to watch for transfer-bonus and deal announcements. |

Secrets are read only in server code (`src/lib/server/config.ts`, which
imports `server-only`). Pages receive yes/no flags, never keys.

## Database and migrations

| Command | What it does |
|---|---|
| `npm run db:migrate` | Applies `drizzle/*.sql` to `DATABASE_URL`, or to local PGlite if that is unset. |
| `npm run db:seed` | Ensures reference data exists. Add `-- --demo` to also insert demo deals. Safe to repeat. |
| `npm run db:generate` | Generates a new migration after you change `src/lib/db/schema.ts`. |

Migration `0001_security_and_checks.sql` turns on row-level security for
every table, with no policies. This means Supabase's public API keys can't
read or write anything. The app connects as the database owner, which
bypasses RLS. The same migration adds check constraints for points, cash,
dates and ratios.

## Deploying (Vercel + Supabase, free tiers)

### 1. Create the database (Supabase)

1. Create a free project at supabase.com.
2. Open **Connect** and copy the **Transaction pooler** connection string (port 6543).
3. Use that string as `DATABASE_URL`. The app already sets `prepare: false`,
   which the pooler needs.
4. Free projects pause after about a week with no activity. The daily job
   normally counts as activity. If the project does pause, resume it from the
   Supabase dashboard; no data is lost.

### 2. Deploy the app (Vercel)

1. Import this GitHub repository into Vercel.
2. Set **Root Directory** to `points-paradise`.
3. `vercel.json` already sets the build command to
   `npm run db:migrate && npm run build`, so migrations run on every deploy.
4. Add the environment variables from the table above for Production:
   - at minimum `OWNER_EMAIL`, `OWNER_PASSWORD_HASH`, `SESSION_SECRET`,
     `DATABASE_URL`, `APP_URL` and `CRON_SECRET`
   - any provider keys you want to use
5. Deploy, open the site, and sign in.

If a migration fails through the pooler, run it once from your computer
against the session pooler or direct connection string:

```bash
DATABASE_URL='postgres://…' npm run db:migrate
```

### 3. Scheduled jobs

There are three jobs, all at `/api/cron/<job>`:

| Job | What it does |
|---|---|
| `discover` | Automatic discovery: the next batch of seats.aero searches from your home airports (see [Automatic discovery](#automatic-discovery)). |
| `frequent` | Deadline reminders, due watch checks and a small discovery batch. |
| `daily` | Watch checks, deadline reminders, archiving expired deals, recomputing values, comparable-cash enrichment, photos, RSS ingest, alerts and the daily digest. |

All jobs require the header `Authorization: Bearer $CRON_SECRET`.

- **Vercel Cron.** `vercel.json` runs `discover` at 13:05 UTC and `daily`
  at 14:17 UTC (6:05 and 7:17 AM Pacific in summer), so the morning alerts
  see the newest finds. Vercel adds the bearer header automatically when
  `CRON_SECRET` is set. The Hobby plan runs each job once a day.
- **GitHub Actions (optional, also free).** `.github/workflows/points-paradise-cron.yml`
  runs `frequent` every hour and `daily` once a day. To turn it on:
  1. Add the repository **variable** `PP_CRON_ENABLED=true`.
  2. Add the repository **secrets** `PP_APP_URL` (for example
     `https://your-app.vercel.app`) and `PP_CRON_SECRET` (the same value as
     `CRON_SECRET`).
- **Run on demand.** **Alerts → Run checks now** runs the same checks for
  you immediately.

To call a job by hand:

```bash
curl -H "Authorization: Bearer $CRON_SECRET" https://your-app.vercel.app/api/cron/daily
```

### Automatic discovery

With `SEATS_AERO_API_KEY` set, the `discover` job searches seats.aero's
cached award availability from your home airports to:

- 58 popular award destinations in 10 regions: Japan and Korea, Southeast
  Asia, Hawaii and the South Pacific, Australia and New Zealand, Europe, the
  Middle East and Africa, Mexico and Costa Rica, and South America
- up to 6 dream destinations from your profile that match an airport code
  or exact city name

Each search covers the cabins you pick in **Settings → Data sources →
Automatic discovery** (business and first by default). It looks about 11
months ahead, in three windows. For each destination city, cabin and month
it keeps the cheapest date and refreshes dates it already showed. Seats that
disappear move to **History** as "Award space disappeared".

Cost stays at the seats.aero subscription:

- Discovery uses at most 100 of the 1,000 daily calls included in Pro.
- It always leaves 200 calls for watches and Award Calendar searches.
- It stops at the daily limit instead of going over it.

Calls are logged at **Settings → Usage** as `discovery`.

A full cycle takes a few days with only the daily Vercel job. Enabling the
optional hourly GitHub Actions job, or tapping **Alerts → Run checks now**,
speeds it up.

**Hotels.** The same key works for rooms.aero, seats.aero's hotel search, which
has its own 1,000 daily calls. The `discover` job (and **Run checks now**)
also searches 37 popular places plus your dream destinations for award nights
at Hyatt, Marriott, IHG and Wyndham. Stays are the length of your shortest
trip in your profile, kept between 1 and 5 nights.

- It keeps the six best-value hotels per place.
- rooms.aero gives the hotel's cash rate for the same stay, so hotel finds
  get a cents-per-point value straight away and can appear in Top 100.
- A hotel that stops appearing for 10 days moves to History.
- Hotel discovery uses at most 60 calls a day. Switch it off in **Settings →
  Data sources → Automatic discovery**.
- The rooms.aero client follows public example code, because the official
  reference wasn't reachable when it was written. Every search records what
  came back at **Settings → Usage**.

Discovered flights don't have a cash price at first. Discover lists them by
fewest points until a comparable cash price is added. There are three ways
to add one:

- Tap **Get cash price** on a flight in the Award Calendar results or on its
  deal page. This uses one SerpApi search.
- Let SerpApi add up to five a run on its own. It prices saved deals first,
  then first and business class, and waits 7 days before retrying a flight
  it couldn't match.
- Type in the cash price yourself.

SerpApi's free plan has 250 searches a month, and the app stops at 200.
Once a flight has a cash price, it shows a cents-per-point value and can
appear in Top 100. Later seats.aero refreshes don't remove the cash price. seats.aero covers only some Chase
partners (United, Air Canada Aeroplan, Air France/KLM Flying Blue and Virgin
Atlantic in this app), and hotel awards come from rooms.aero (see Hotels above).

### GitHub Pages note

This repository also hosts a GitHub Pages site. The root `_config.yml`
excludes `points-paradise/` from the Jekyll build, so the app's source and
docs are not published as Pages content. The app itself runs on Vercel.

## Enabling providers

Every provider is off until its key is set. Each one is cached,
quota-limited and logged at **Settings → Usage**. Paid calls pause before
your monthly cap is reached (defaults: $5 for APIs, $2 for AI, both editable
in Settings). Read each provider's terms before enabling it. The
restrictions are summarized at **Settings → Data sources** and in
`docs/ARCHITECTURE.md`.

| Provider | How to enable | What you get |
|---|---|---|
| **seats.aero** | Subscribe to Pro ($9.99/month or $99.99/year in the US, as reported in October 2026) and create an API key. Set `SEATS_AERO_API_KEY`. | Automatic discovery for Discover and Top 100, cached award availability on your route watches, and award search on the Award Calendar. API calls are included in Pro (1,000 per day). Personal, non-commercial use only. |
| **SerpApi** | Create an account and set `SERPAPI_API_KEY`. | Comparable cash fares (Google Flights) and hotel rates (Google Hotels), used to value deals that have no cash price yet. Free plan: 250 searches a month; the app uses at most 200. |
| **Resend** | Verify a sending domain or address. Set `RESEND_API_KEY` and `EMAIL_FROM`, then turn on email in Settings. | Instant alerts and the daily digest by email. |
| **Anthropic** | Create an API key and set `ANTHROPIC_API_KEY`. | AI-written deal explanations, destination ideas and trip narratives. The AI receives computed facts only and never generates prices or availability. |
| **Unsplash** | Register an app and set `UNSPLASH_ACCESS_KEY`. | Destination photos with credit to the photographer. Without a key, the app draws its own illustrations. |
| **RSS** | Set `RSS_FEEDS`. | Matching announcements appear in **Alerts** as unverified leads for you to review. |

Chase has no public API. You enter these yourself; the app gives
step-by-step instructions:

- Chase balances
- card type
- Chase Travel portal prices
- confirmed transfer bonuses

## Testing

```bash
npm run typecheck   # tsc --noEmit
npm run lint        # eslint
npm test            # vitest: 119 tests
npm run check       # all three
SESSION_SECRET=any-32-character-placeholder-value npm run build
```

### Test coverage

| Test file | What it covers |
|---|---|
| `tests/engine/*` | CPP and practical value, comparability refusals, transfer math (ratios, card overrides, bonuses, increments, minimums, rounding), ranking and evidence tiers, deadlines and reminders (including DST), staleness, personalization, positioning, budgets, priority queue, alert decisions, trip building, trip-request parsing, cabin comparison notes, seat labels, bonus notes and calendar cabin links. |
| `tests/db/*` | Award search (Anywhere and single route, all-cabin comparison with per-cabin fallback, round trips, seat counts, transfer bonus flags, partial failures, quota, validation). Runs against in-memory PGlite. Reference seeds, account bootstrap, manual-deal validation and dedupe, price history, archiving, saved snapshots, collection ownership, undo, notification dedupe, demo labelling and removal. |
| `tests/jobs/*` | Reminders sent once, seats.aero watch checks, quota exhaustion, a missing key reported rather than crashing, RSS ingest, automatic discovery (search parameters, cheapest-date selection, vanished seats moved to History, daily cap and quota reserve, on/off switch, one dream alert per city). |
| `tests/providers/*` | Adapters run against recorded response fixtures. |

Database and job tests use in-memory PGlite by default. To run them against a
real Postgres server through the same driver production uses, point
`TEST_DATABASE_URL` at a server where you can create databases (each test
file gets its own new database). CI does this on every change:

```bash
TEST_DATABASE_URL=postgres://postgres@127.0.0.1:5432/postgres npx vitest run tests/db tests/jobs
```

`tests/fixtures.ts` holds the test fixtures. They are separate from the
demo seed and from production data.

GitHub Actions runs typecheck, lint, tests and build on every push that
touches `points-paradise/` (`.github/workflows/points-paradise-ci.yml`).

## Your data

- **Settings → Privacy & data → Download my data (JSON)** exports everything.
- **Settings → Privacy & data → Permanently delete my data** removes your
  account data. Transfer-partner reference data is kept.
- No loyalty passwords or card numbers are ever requested or stored.

## Implemented vs incomplete

### Implemented and tested

- **Sign-in and onboarding.** Owner-only sign-in, rate-limited, with a
  signed session cookie. First-run onboarding, a points wallet with card
  type, and multiple travel profiles.
- **Discover.** Swipe and list modes with Save, Pass, Details and Undo, and
  ten feed modes.
- **Rankings.** Top 100 and 13 category leaderboards with filters and
  sorts. Every rank explains itself. Unverified, stale, expired and demo
  deals are never ranked as bookable.
- **Value engine.** Headline and practical CPP. It flags inflated cash
  prices and shows "Value cannot be reliably calculated" when cash and award
  products don't match.
- **Transfer Center.** Partner directory with card-specific ratios
  (including the reported Hyatt 4:3 change for some cards) and promotions
  with time-zone-aware windows. The calculator rates whether a transfer is
  advisable and warns against speculative transfers. You can edit partners.
- **Deal detail.** Value breakdown, transfer plan, booking checklist,
  aircraft and room verification checklist, countdown for confirmed
  deadlines only, and price history.
- **Deal entry.** Manual entry and JSON/CSV import, both validated, with
  dedupe.
- **Saved.** Nine default collections plus your own, notes, ratings,
  save-time snapshots compared with current values, side-by-side compare,
  and watches.
- **Alerts.** Alert preferences, dedupe, quiet hours, the daily digest, and
  reminders at 7 days, 3 days, 24 hours, 6 hours and 1 hour. Delivered in
  the app, by browser notification while the app is open, and by email.
- **Automatic discovery.** With a seats.aero key, a daily search from your
  home airports to 58 popular destinations plus your dream destinations
  fills Discover and Top 100 on its own, along with award nights at Hyatt,
  Marriott, IHG and Wyndham hotels in 37 popular places through rooms.aero
  (same key). It can be switched off, limited to certain cabins, or set to
  skip hotels in Settings.
- **History.** Archive of missed and expired deals, with "watch for similar".
- **Award search, including "Anywhere".** On the Award Calendar page (or
  **Discover → Search anywhere**), leave "To" empty to check all discovery
  destinations from an airport, optionally with your other home airports,
  for chosen dates and cabin. You get the cheapest date per city and month,
  listed cheapest first. That's about 10 seats.aero lookups per search, so
  no extra cost. Each result shows its Chase points and a **Get cash price**
  button that adds its value (¢/pt). Optional filters narrow results to one
  **airline** (who flies you, including connections that use it) and one
  **program** to book with (United MileagePlus, Aeroplan, Flying Blue or
  Virgin Atlantic Flying Club). Results show airline names and which
  program's miles the price is in. Filtering happens after the search, so it
  uses no extra lookups.
- **Compare cabins side by side.** Choose **Cabin: All cabins** (the
  default) to see Economy, Premium economy, Business and First next to each
  other for every date, or for every city and month when searching
  "Anywhere". Each cabin shows its cheapest program on that date. The lowest
  price in each cabin is shaded green. A note under each date says how much
  more a better cabin costs, such as "Business is only 7,500 more points
  than Economy". Comparisons use Chase points. All cabins come back in the
  same seats.aero lookup. If seats.aero ever insists on one cabin per
  request, the app asks once per cabin and merges the answers (5 lookups).
- **Round trips.** Pick **Round trip**, enter a "To" airport and the dates
  you could fly back. The app searches the way there and the way back (2
  lookups). It shows the cheapest round trip in each cabin, with the return
  on or after the way out. Each round trip is booked as two one-way awards,
  which can use different programs. Both directions are listed underneath.
- **Seats for more than one person.** Choose **Seats: 2 people** (up to 4).
  Flights that seats.aero says have fewer seats left at that price are left
  out, and the message says how many were left out. Some programs don't
  report seat counts. Those flights stay, labelled "seats not reported —
  check before transferring". Points are per person.
- **Transfer bonus flags.** When a Chase transfer bonus you've entered
  under **Transfers → Add a transfer bonus you found** is running, results
  for that program show a **+30% bonus** tag. Its Chase points include the
  bonus, with the number without it. A note says when the bonus ends and
  whether you confirmed it in your Chase account. The app does not read
  chase.com, so bonuses appear only once you add them. Targeted offers are
  never applied automatically.
- **Hotel search.** The Award Calendar's **Hotels** tab searches one place
  (such as "Maui, Hawaii") through rooms.aero. You choose check-in dates,
  1–5 nights and the programs (Hyatt, Marriott, IHG, Wyndham). Each search
  is one lookup. Results show Chase points, the hotel's cash rate and the
  value, best value first.
- **Your card's benefits (Profile; also linked from Settings).** This
  shows what your Chase card earns by category, its credits and perks
  (marked **New** when recently added), and how its transfers differ (such
  as Hyatt at 4:3 on Sapphire Preferred). It also shows the annual fee, the
  date it was last checked, and its sources.
- **Kept up to date every week.** A scheduled Claude Code task checks
  public reporting each week: Chase's newsroom, card reviews and points
  blogs. It looks for changes to card benefits, earning rates, transfer
  partners and ratios, and current transfer bonuses. It updates three
  files:
  - `src/lib/domain/card-benefits.ts` (benefits and the "checked" date)
  - `src/lib/domain/earning.ts` (cash-fare earning rates; a test keeps
    them in step with the benefits)
  - `src/lib/db/seed-reference.ts` (partners, ratios and bonuses, each
    with its source)

  It then runs the checks and ships the update like any other change.
  - When the site starts after a deploy, new bonuses are added and
    partners and bonuses that came from research are brought up to date.
  - Anything you edited or verified yourself on the Transfer Center is
    never overwritten.
  - Edited-but-unverified partners are marked **Edited by you — verify**.
  - Bonuses from news reports are marked **Reported — verify on
    chase.com**. The app never reads chase.com itself.
- **Weekend getaways (Discover → Weekend getaways).** Shows where points
  can take you over the next 4, 8 or 12 weekends from your home airports.
  - Choose a long weekend (out Thursday or Friday, back Sunday or Monday)
    or a plain weekend (Friday to Sunday).
  - Choose a flight length: up to about 3 hours, about 5 hours, or any
    distance. It uses seats.aero's route distance.
  - Also choose the cabin and how many seats you need.
  - For each weekend, the site finds the cheapest way out and the cheapest
    way back to each city. It lists the six cheapest, in Chase points,
    including any Chase transfer bonus.
  - When both legs use the same program, one transfer covers both, so the
    total is rounded only once.
  - Each search checks every popular destination plus your dream
    destinations, both ways. That's about 20 of your 1,000 daily seats.aero
    lookups.
  - Cached award space has no flight times, so check times with the airline
    before transferring.
- **Cash fares (Award Calendar → Cash fares).** Search Google Flights for
  cash prices, one way or round trip, by cabin, number of travelers and
  nonstop only. Each search uses one SerpApi search from the same monthly
  allowance as cash prices.
  - Results show times, flying time, stops (and overnight layovers), flight
    numbers and aircraft.
  - Google's view of today's prices appears at the top ("typical, usually
    $280–$520").
  - Each fare shows the Chase points it earns with your card, booked with
    the airline and through Chase Travel. For example, Sapphire Reserve
    earns 4× with the airline and 8× through Chase Travel, and Sapphire
    Preferred earns 2× and 5×.
  - It also shows the Chase Travel price at which the extra points stop
    being worth it, valuing points at your point value in Settings.
  - Type the price Chase Travel shows to see which way comes out ahead.
    The app can't read Chase Travel's prices.
  - Earning rates are Chase's published rates. Cards whose flight rates
    couldn't be confirmed are labelled and assume 1×.
  - **Open this search in Google Flights** goes to Google's own link for
    the search.
  - **Anywhere:** leave "To" empty. One search, using SerpApi's Google
    Travel Explore, lists the cheapest places to fly from your airport on
    those dates, cheapest first.
    - These are Google's Explore prices: per person, in economy.
    - Each place shows its dates, airline, stops, flying time and hotel
      prices when Google gives them, plus the Chase points it would earn.
    - **Show flights** searches that airport's exact flights (1 more
      search). **← Back to all destinations** shows the list again without
      a new search.
- **Award Calendar.** Heatmap, price-history chart, seasonal table and
  predictions marked with their evidence tier. Predictions are withheld when
  there is too little data. Pick a route, then a **cabin tab** (Economy,
  Premium economy, Business or First). Each tab shows how many dates it has
  and its lowest price. The heatmap, history and seasons follow the tab you
  choose.
- **My Trips (itinerary builder).** Under **Plan → My Trips**:
  - **Trips.** A trip has dates, or is a "someday" trip with just a number
    of days.
  - **Days and ideas.** Each day lists its plans: activities, food, flights,
    stays, getting around and notes. A time, place (with a Google Maps
    link), link, cost, Chase points and notes are all optional. An **Ideas**
    list holds things not yet on a day.
  - **Rearranging.** Grab the dotted handle to drag an item within a day,
    to another day or to Ideas. On a phone, press and hold. Editing an item
    and picking another day also moves it.
  - **Checking off.** Tick items off as you go. Totals show the trip's Chase
    points (against your balance) and cash.
  - **Adding deals.** Add a saved deal, or an award flight already found for
    the trip. It lands on its travel day when that's during the trip.
  - **Watch for deals.** Needs the airport you'd fly into. It creates one
    seats.aero route watch from your home airports, covering 3 days either
    side of the start date (or the coming year for a someday trip). It's
    removed with the trip.
  - **Share with a partner.** Turns on a read-only link (`/share/<token>`)
    that shows only that trip and isn't indexed by search engines. Stopping
    sharing turns the link off. The shared page and its PDF leave out
    confirmation numbers.
  - **Urgent.** Tap the flag on any plan to mark it urgent. The trip, the
    shared page and the PDF show it as "Urgent · staying on the trip".
    Tap again to clear it.
  - **Booking details.** Open **Booking details** when adding or editing an
    item.
    - Every item except notes can hold a confirmation number.
    - Flights also take a flight number, airports, arrival time, seat and
      aircraft. The item's time is the departure.
    - Stays also take nights, check-out time and the hotel's phone. The
      item's time is check-in, and the check-out day is worked out from the
      nights.
    - On the trip, each flight or stay has a **Flight details** or **Stay
      details** dropdown.
    - **Find times & aircraft** looks a flight up in Google Flights. It uses
      one SerpApi search from the same monthly allowance as cash prices, and
      works only for upcoming flights on a trip with dates. It fills in the
      departure time when that is empty and shows the scheduled arrival,
      flying time and aircraft, marked with the day it was checked. Your own
      entries are never overwritten; where they differ, Google's value is
      shown next to yours.
    - Changing the flight number, airports or day drops the old lookup.
    - No passwords or card numbers are stored.
  - **Map by city.** Every place with a pin also gets the town or city it's
    in, from OpenStreetMap's free reverse lookup. The lookup is cached by
    position for 90 days and counts against the same daily cap.
    - The trip page shows one map per city, as tabs (for example "Lisbon ·
      Days 1–5" and "Porto · Days 6–11").
    - Pins are numbered by trip day, and ★ marks ideas.
    - Under the map, the places are listed in order, with Google Maps
      directions from the stop before on the same day.
    - Map tiles are OpenStreetMap's.
    - **Find maps & photos** also fills in cities for places added before
      this.
  - **Which city each day is in.**
    - A stay covers its nights.
    - Otherwise it's the city with most of the day's plans.
    - Otherwise it's where that day's flight lands (counted as a city
      already on the trip when it's within 60 km).
    - Otherwise it's the city of the day before.
  - **Weather.** Each upcoming day shows the weather in that day's city,
    from Open-Meteo (free, no key).
    - Days within 16 days get the real forecast: high and low in °F, and the
      chance of rain.
    - Later days show what the weather was on the same dates over the last
      3 years, marked **Typical**. Their rain figure is how often it rained
      on that date.
    - Forecasts are cached for 3 hours and past years for 30 days.
    - If a city's weather can't be loaded, the page says so. It never shows
      a guess.
  - **Packing list.** **Suggest a packing list** builds one from the trip,
    and each item says why it's there.
    - The trip's length sets how many clothes, with a laundry stop for
      trips over 7 days.
    - The weather adds items, such as "Lows around 44°F in Porto" or "65%
      chance of rain in Lisbon on Day 2".
    - Your plans add items: beach and snorkeling, hikes, temples and
      churches, and nice dinners.
    - Flights add boarding passes, the liquids rule and headphones.
    - Trips abroad add a passport, power adapter and eSIM.
    - A trip with a local currency adds some local cash.
    - You can tick things off, add your own items, or remove suggestions.
      Removed suggestions aren't suggested again.
- **Ideas (Plan → Ideas).** Things to do for the places your trips go.
  Pick a trip at the top; each trip opens its own page of ideas.
  - **Save from TikTok.** In TikTok, tap Share → Copy link and paste it.
    - On Android, with the site installed to the home screen, it also
      appears in TikTok's share menu.
    - The site reads the video's caption and creator from TikTok's public
      embed info (oEmbed). It doesn't search or scrape TikTok.
    - It finds the place the caption names (a 📍 pin, "Location:", or "at
      <Place>") near the trip's destination.
    - It shows the video in TikTok's own player when you tap ▶ Watch.
    - Nothing is added until you confirm or fix the place and tap **Add to
      Ideas**. The idea gets the map, photo and city like any other place,
      and its notes keep the caption and the creator's name.
    - If the caption doesn't say where, you type the place yourself; the
      site never guesses.
  - **Things to do in each city.** One card at a time, from Wikivoyage's
    free travel guide for each city on the trip. If no places are pinned
    yet, it uses the trip's destination. Big cities include their district
    pages.
    - Each card has a photo from Wikimedia Commons (credited), what it is,
      the address, hours, price and the official site.
    - Swipe right or tap ♥ to add it to the trip's Ideas, with its pin and
      photo. Swipe left or tap ✕ to skip it.
    - Liked and skipped cards don't come back; **Show the ones I skipped**
      brings skipped ones back.
    - Guides are cached for 30 days. Their text is CC BY-SA 4.0 and is
      credited on the page and in each added idea.
    - Daily caps keep usage light: 300 Wikivoyage requests and 200 TikTok
      lookups a day.
  - **Maps and photos.** Paste a Google link (Google Maps links, short
    `maps.app.goo.gl` links, and `share.google` / `g.co` links shared from
    Google Search or the Google app), or fill in a place, and the item shows a map
    with a pin and, for well-known places, a real photo. The place is read
    straight from the link, or found with OpenStreetMap's free place
    search near the trip's destination. Photos come from Wikipedia and
    Wikimedia Commons, freely licensed and shown with the photographer and
    licence. A photo is used only when the article's name matches the place
    and it is close to the pin, so most restaurants and shops get a map but
    no photo. Each place is looked up once and the result is kept for 90
    days. Daily caps keep usage light (300 OpenStreetMap searches, 1,500
    Wikimedia requests). **Find maps & photos** fills in items added before
    this existed, or that found nothing before. With no place and no
    readable link, the item's title is searched near the destination, and
    the name of what was found is shown as the place, so a wrong pin is easy
    to spot. Links the app can't read are listed in Settings → Usage. No
    keys, no cost.
  - **Local currency.** Pick a trip's local currency in its details, then
    enter costs in that currency (or any other on the list). Each shows its
    dollar value too, such as "¥12,000 · about $80", and totals are in
    dollars.
    - **Where rates come from.** The European Central Bank's daily reference
      rate, via Frankfurter. Currencies the ECB doesn't publish (such as
      the Costa Rican colón) use the community currency-api instead. Both
      are free, with no key.
    - **Locking.** A currency's rate is locked to the trip the first time
      it's needed, so totals don't drift. **Update to today's rate** replaces
      it.
    - **Your own rate.** You can type your own rate (for example, your
      card's). Currencies with no rate yet are listed apart from the
      dollar total.
    - **Existing trips.** Dollar costs entered before this keep working
      unchanged.
  - **Download PDF.** Downloads the itinerary with tick boxes, from your
    page or the share link. The PDF uses the standard built-in fonts, so
    letters outside Western European alphabets print as "?" and emoji are
    left out.
    - **Fill-in boxes.** Each day and the Ideas list end with three blank
      lines, and there's a Notes box at the end. They're PDF form fields:
      in Adobe Acrobat Reader (free), Apple Preview or a browser, anyone can
      type in them, save, and send the file back. Fields are named like
      `day-2-add-1`, `ideas-add-3` and `notes`.
- **Positioning optimizer.** Full cost breakdown and separate-ticket
  warnings.
- **Trip Architect.** Turns a plain-English request into plans that fit
  your points and cash. Incomplete plans are labelled.
- **Personality engine.** Learns from your choices and can be reset.
  Personal match is kept separate from value.
- **Scheduling and limits.** Scheduled jobs, the usage dashboard, spend
  caps and the data-source registry.
- **App shell.** PWA install with an offline page, and light and dark
  themes.

### Built but not exercised against live services

This environment had no provider keys, so these paths are tested only with
recorded fixtures, mocks, or type-checking:

- **seats.aero, SerpApi, Unsplash and RSS adapters.** Tested with recorded
  response shapes, not live calls. Run one check after adding each key and
  look at **Settings → Usage**.
- **Resend email.** The delivery logic is tested with a mocked sender. No
  real email was sent.
- **Anthropic AI features.** Explanations, ideas and narratives are
  type-checked and budget-gated but were not called live. Every feature
  works with AI turned off.
- **Supabase/Postgres.** Migrations and queries were run on PGlite
  (Postgres-compatible), not on a hosted Supabase database.

### Not implemented

- **Background push notifications** (Web Push) while the app is closed.
  Browser notifications appear only while a tab is open; use email for
  everything else.
- **Automatic Chase data**: balances, Chase Travel portal prices and
  transfer bonuses. There is no permitted API, so these are entered
  manually.
- **Hotel award availability beyond Hyatt, Marriott, IHG and Wyndham.**
  rooms.aero covers these Chase partners; other hotels are entered manually
  or imported.
- **Automatic seat maps, aircraft swaps and room-type verification.** The
  app gives a checklist and fields to record what you confirmed.
- **A committed end-to-end browser test suite.** The UI was smoke-tested in
  a headless browser during development; there is no committed Playwright
  suite.
- **Multi-user accounts** (Phase 5). Not built, by design.

## Project layout

```
points-paradise/
  src/app/            pages, server actions, API routes (cron, export)
  src/components/     UI components (cards, charts, map, forms)
  src/lib/engine/     pure, tested calculation engine
  src/lib/data/       database queries and business operations
  src/lib/providers/  external API adapters (server-only)
  src/lib/db/         schema, client, reference and demo seeds
  drizzle/            SQL migrations
  scripts/            migrate, seed, hash-password, airport data build
  tests/              vitest suites and fixtures
  docs/               architecture and planning
```

# The Sculpt Project

A private body-recomposition planner that works offline. It covers macros, a recipe vault, weekly menus, meal prep, groceries, training, physique progress, recovery, and a rule-based coach.

It is plain HTML, CSS and JavaScript. There is no backend, account, build step, paid API or AI service. All data stays in your browser.

## Run it

- **Hosted:** open `https://<your-pages-domain>/sculpt-project/`. GitHub Pages serves it as static files.
- **Locally:** run any static server from this folder, for example `python3 -m http.server 8000`, then open `http://localhost:8000/`.
  - Opening `index.html` directly from disk also works. In that mode the service worker (offline cache) is disabled, and some browsers block IndexedDB, which stores recipes and photos.
- **Offline:** after the first online visit, the service worker (`sw.js`) caches the app shell. Your data is in localStorage and IndexedDB, not in the cache.
- **Tests:** `node sculpt-project/tests/run-tests.js` runs 38 unit tests for the calculation modules (Node 18+).

### Your cookbook recipes

The vault starts empty. Your cookbook recipes come from a **private recipe pack** (`sculpt-recipe-pack.json`) built from your own PDFs.

To import it, go to **Recipe Vault → Import → Upload a file**. You can choose which books to include. The recipes are saved to this browser's IndexedDB.

Never commit the pack to this repository: it is a personal copy of copyrighted books. `.gitignore` blocks `*pack*.json` files under `sculpt-project/`.

You can import the pack again later. Existing recipes are updated, and your ratings, feedback, photos and rotation settings are kept.

## Files

| Path | Purpose |
|---|---|
| `index.html` | App shell (sidebar, top bar with global search, mobile bottom nav) |
| `css/styles.css` | Powder-pink theme, dark rose mode, responsive layout, print styles, reduced-motion support |
| `js/util.js` | Dates, numbers, quantity parsing, escaping, files, images |
| `js/data.js` | Starter data you can edit or delete: ~105 generic ingredients, 23 convenience foods, 27 exercises, 5 templates, schedule, constants |
| `js/store.js` | Versioned state in localStorage, recipes/images/photos in IndexedDB, migrations, undo, export/validate/restore |
| `js/nutrition.js` | Energy math, targets, log totals, unit conversion, recipe nutrition, scaling, allergens, categories, grocery aggregation, recipe text/CSV/schema.org parsers |
| `js/engine.js` | Ratings, preference learning, eligibility rules, scoring, rotation, weekly generator, portion fitting, alternatives, macro rescue |
| `js/analytics.js` | Training analytics (`SP.T`) and the rule-based coach and reports (`SP.C`) |
| `js/charts.js` | Small SVG chart library: lines with gaps and dual axes, bars, rings |
| `js/ui.js`, `js/app.js` | Modals, toasts with undo, forms, routing, event delegation, global search |
| `js/views/*.js` | One file per section |
| `tests/run-tests.js` | Unit tests |

## Algorithms

### Energy and targets
- **Calories** = 4 × protein + 4 × carbs + 9 × fat.
- **Default targets:**

  | Day | Protein | Carbs | Fat | Calories |
  |---|---|---|---|---|
  | Lower body | 145 g | 190 g | 50 g | 1,790 |
  | Upper body | 145 g | 140 g | 50 g | 1,590 |
  | Recovery | 145 g | 110 g | 50 g | 1,470 |

- **Target versions:** targets are stored as versions with an effective date. Past days keep the targets that applied to them.
- **BMR:** Mifflin-St Jeor. **TDEE** = BMR × activity factor. Exercise calories are not added again, so nothing is counted twice.
- **Averages:** 7- and 28-day averages use only "sufficiently logged" days. A day qualifies if you marked it complete, or if it has at least 2 entries reaching at least 50% of the calorie target.
- **Meal status:** partly eaten entries count by their fraction. Skipped and replaced entries count as zero.

### Recipe nutrition and scaling
- **Source:** each recipe shows where its nutrition comes from: the book, a label, manual entry, or calculated from linked ingredients. Calculations list any lines they could not include.
- **Units:** volume is converted to weight only when an ingredient has a density. "oz" means weight and "fl oz" means volume.
- **Scaling options:**
  - by batch servings;
  - by one ingredient amount;
  - by a protein target per portion;
  - by a calorie allowance per portion.

  Batch scaling changes ingredient amounts. Protein and calorie targets change the portion you eat.

### Ratings and rotation
- **Rating meanings:** 5★ is a favorite, 3★ is fine, and 1–2★ recipes are never auto-planned. Allergies and exclusions always override ratings.
- **Rotation mix:** the default is 60% favorites (4–5★), 20% moderate (3★) and 20% new or unrated. Comfort, Foodie and Surprise modes use their own mixes.
  - If a group has no eligible recipes, its slots go to the other groups, and the menu note explains this.
- **Eligibility rules:**
  - allergies and exclusions;
  - rating;
  - pauses, cooldowns and frequency limits (weekly, biweekly, monthly, or a default cooldown);
  - day-type, season and commute restrictions;
  - storage needs on commute days;
  - time limits on busy days.
- **Scoring:** each eligible recipe gets a transparent weighted score from 12 parts:
  1. rating
  2. macro fit
  3. recency
  4. recent frequency
  5. learned preferences
  6. cost (only from your own prices)
  7. time
  8. training-day fit
  9. pantry use
  10. past satisfaction
  11. ingredient overlap within a prep block
  12. novelty

  The 8 planning modes reweight these parts. A seeded random pick among the top candidates keeps menus varied and reproducible.
- **Portions:** a coordinate-descent fit adjusts unlocked portions in ¼-serving steps toward the day's targets, and penalises low protein most. Days that still miss by more than your tolerance (default ±10%) get a planning note explaining why.
- **Preference learning:** patterns need at least 3 rated recipes sharing a feature, and a difference of at least 0.5★ from your average.
  - Suggested patterns count at half strength until you approve them. You can approve, edit the weight, reject or reset any pattern.
- **Low ratings:** rating a recipe 1–2★ offers a new version that keeps the original, a similar recipe, a pause, or exclusion.

### Training
- **Estimated 1RM:** Epley formula, w × (1 + reps/30), used only for sets of 1–12 reps.
- **Hard sets:** sets at 3 or fewer reps in reserve. Secondary muscles count as half a set.
- **Double progression:** add reps at the same load until every set reaches the top of the rep range, then add the exercise's load step. Holds are suggested for reported discomfort, flagged technique, low recent recovery, or 0 RIR at the top of the range.

### Coach
The coach uses fixed rules. Each insight shows:
- what was observed and the supporting data;
- how much data it is based on, and its limitations;
- a suggested action;
- a confidence level and a date to reassess.

Rules for nutrition changes:
- Recommendations need at least 14 days with 10 or more sufficiently logged days.
- Changes are never applied automatically. An approved change becomes a new target version starting today.
- Calorie reductions are never proposed.

Safety flags are raised for dizziness, persistent fatigue, rapid weight loss (more than 1% per week over 14 and 28 days), declining lower-body performance, cycle irregularity, and intake below BMR.

## Limitations
- This is not medical or dietetic advice.
- Body-composition interpretations are possibilities based on scale weight, tape measurements and strength. They are not measurements of fat or muscle.
- The app never estimates body fat, including from photos.
- Ingredient nutrition values are generic per-100 g estimates. Packaged foods vary.
- Allergen detection matches keywords in ingredient names and can miss things. Always read labels.
- Recipes in the pack were parsed automatically from PDF layouts. Flagged recipes (missing servings, several nutrition panels on one page, macro mismatches, missing steps) show a "Review import" badge and the book page number.
- URL import works only when a site allows cross-origin requests. When a site blocks it, the app says so and imports nothing.
- Costs use only prices you enter. The app never guesses store prices.

## Privacy
- **No server, account, analytics or tracking.**
- **Network requests:** the only ones are Google Fonts (optional; the app falls back to system fonts) and a recipe URL when you choose "Import from URL".
- **Photos:** progress photos stay in IndexedDB. They are backed up separately, through Physique → Photos → Export photo backup.
- **Backups:** full backups are plain JSON files, so keep them private.
- **Deleting data:** Settings → Backup & data can delete logs, recipes, or everything. Deleting recipes or everything requires typing `DELETE`.

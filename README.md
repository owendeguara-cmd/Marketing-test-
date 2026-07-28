# GTA VI Campaign Tracker

An unofficial, fan-made web app that estimates when Rockstar's remaining **Grand Theft
Auto VI** marketing beats are likely to land, by fitting the timing of past Rockstar
campaigns (GTA IV, GTA V, Red Dead Redemption, RDR2) against GTA VI's own evidence.

Forecasts are **date ranges with probabilities attached** — never single dates presented
as certainties.

> **Not affiliated with Rockstar Games or Take-Two Interactive.** No Rockstar artwork,
> logos or trademarked lettering appears anywhere in this project; all visual design is
> original. Seed data is clearly labelled sample data, and much of it still needs
> verification — see [`docs/DATA_SOURCES.md`](docs/DATA_SOURCES.md).

---

## Setup

Requires **Node.js 20+**.

```bash
npm install
npm run dev        # http://localhost:5173
```

| Script | Does |
|---|---|
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Typecheck, then production build to `dist/` |
| `npm run preview` | Serve the production build |
| `npm test` | Run the full test suite once |
| `npm run test:watch` | Tests in watch mode |
| `npm run typecheck` | `tsc --noEmit` |

There is no backend and no network dependency. Everything runs in the browser against a
local IndexedDB database, and `dist/` deploys as static files anywhere.

---

## What it does

**Predictions** — one card per GTA VI milestone that hasn't happened yet, each showing
50 / 80 / 95% probability ranges from the selected model, plus a comparison of all three
models side by side.

**Timeline** — all five campaigns overlaid on a shared *days-before-release* axis, so
Rockstar's rhythm is visible at a glance, plus GTA VI alone on a real calendar.

**Comparison** — how consistent each beat's timing is across campaigns, and the full
delay chain showing where every release date moved.

**Events** — the underlying data: filter, sort, edit, add. Live validation.

**History** — every forecast you've saved, immutably (see below).

### The three models

| Model | Basis |
|---|---|
| **Historical Rockstar** | Weighted kernel fit to the same beat across the four earlier campaigns |
| **GTA VI-only evidence** | Uses no other game — positions beats structurally from GTA VI's own pace and anchors |
| **Blended** | Weighted mixture of the two densities |

All weights are adjustable, and every prediction shows exactly which events drove it and
with what weight. Full method in [`docs/MODELS.md`](docs/MODELS.md).

---

## Data honesty

This is the part worth reading before trusting a number.

**The seed contains 46 events; 21 still need verification.** The data was compiled in a
sandbox whose proxy blocked direct access to source pages, so dates and URLs come from
web-search summaries rather than from opening each page. Every URL is topically matched
to its claim, but none has been confirmed to contain that claim.

Nothing is invented. Where a date could not be sourced, the row carries `sourceUrl:
null`, `unverified` confidence and a note saying what to check — or the event is left
out entirely. Investor commentary is paraphrased, never quoted verbatim, because the
transcripts were unreachable.

Validation enforces this structurally: **an event cannot be stored as `verified` without
a source URL**, and `unverified` source confidence forces `needs_verification` status.

### Verifying a row

1. **Events** tab → filter *Needs verification only*.
2. Open the source link, confirm the date.
3. **Edit** — fix the date if needed, add the source URL, raise the confidence, set
   status to `verified`.
4. Every affected forecast and the header count update immediately.

To see what the forecasts look like using only confirmed evidence, set **Weight kept
when unverified** to 0%.

---

## Prediction history is append-only

Saved forecasts cannot be edited or deleted. The repository exposes no update or delete
path for snapshots — the guarantee is structural, not a convention.

Saving a forecast for a milestone you've already saved creates a **new** snapshot linked
to the one it replaces, and the history view shows both, with how far the bands moved.
Each snapshot also stores a SHA-256 of its own forecast content, re-checked on load, so
a row altered outside the app is flagged rather than trusted.

This is deliberate: a prediction tool whose past predictions can be quietly edited is
worthless.

---

## Data management

- **Seeding** runs automatically on first load and is idempotent — seed rows have stable
  ids, so re-seeding replaces rather than duplicates, and never touches events you
  created.
- **Export** (footer) downloads all events, releases and snapshots as JSON.
- Data lives in your browser only. Clearing site data removes it.

---

## Architecture

```
src/
  domain/     types, Zod validation, derived-field computation
  db/         Dexie schema, repository, integrity hashing, seeding
  data/       the seeded campaign events, one file per game
  models/     kernel, weighting, and the three models — all pure functions
  components/ the five views
  hooks/      live database queries
```

Two design decisions carry most of the correctness weight:

**Derived fields are never hand-authored.** `daysBeforeRelease` and
`laterInvalidatedByDelay` are computed from the dates and the delay chain by
`domain/derive.ts`. Validation and tests both assert stored values match a fresh
recomputation, so the data files cannot drift out of step.

**Models are pure.** `(events, weights, asOf, targetReleaseDate) → Prediction[]`, with no
I/O, which is why the maths is directly testable and the sliders can re-run everything
on each frame.

### Tests

113 tests covering date arithmetic and derived fields, schema rules, kernel properties
(normalisation, interval nesting, delay-risk behaviour), model behaviour (weights do what
they claim; the blend reduces to its components at the extremes; the GTA VI-only model
provably ignores other games), snapshot immutability, seed integrity, and view rendering.

```bash
npm test
```

Three real bugs were found by these tests and fixed: a Zod refinement that threw instead
of returning a validation error on impossible dates, a cross-game data leak into the
"GTA VI-only" model, and a delay-risk spike that stretched nearly every band to release
day.

---

## Known limitations

- **Small samples.** Most beats have 1–3 historical observations. Bandwidth is
  deliberately inflated for small *n* so the ranges look as uncertain as they are, but
  the preview-event and online-reveal forecasts each rest on a single observation.
- **Red Dead Redemption is barely represented** — three events. Its April→May 2010 delay
  is knowingly omitted because its announcement date could not be sourced.
- **Bundle size.** The production JS bundle is ~800 kB (mostly Recharts). Fine for a
  local-first app; code-splitting would be the fix if it ever mattered.
- **Forecasts assume the announced date holds.** All ranges are measured against 19
  November 2026. If Rockstar moves it again, update the date and everything re-dates.

---

## Licence

Sample data is compiled from public reporting, cited in
[`docs/DATA_SOURCES.md`](docs/DATA_SOURCES.md). "Grand Theft Auto" and "Red Dead
Redemption" are trademarks of their respective owners, used here only to refer to the
games discussed.

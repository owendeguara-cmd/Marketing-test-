# How the models work

Three models, all pure functions of `(events, weights, asOf, targetReleaseDate)`. No
database, no React, no hidden state — which is why they are directly unit-testable and
why the UI can re-run them on every slider movement.

## The shared axis

Everything is computed in **days before release**, measured against whatever release
date was public *at the time of the event* — not against the date the game eventually
shipped on.

This is the single most important modelling decision in the project. It is the only way
a 2008 campaign and a 2026 one are comparable, and it means changing GTA VI's target
date re-dates every forecast without refitting anything.

Its consequence: an event announced against a *window* (`"Fall 2017"`) has no measurable
days-before-release value. Those events are stored with `daysBeforeRelease: null` and
are excluded from the fit rather than assigned an invented midpoint.

## Output shape

Every prediction returns three **highest-density intervals** — 50%, 80% and 95% — and
nothing else. The `Prediction` type has no `expectedDate` field, so rendering a forecast
as a single certain date is not merely discouraged but unrepresentable.

---

## Model A — Historical Rockstar

Fits a weighted kernel density to every historical occurrence of the same beat.

**Per-sample weight** = `recency × confidence × delayPenalty`

| Factor | Formula | Purpose |
|---|---|---|
| `recency` | `0.5 ^ (yearsAgo / halfLife)` | RDR2 (2018) should outweigh GTA IV (2008). Half-life is user-adjustable. |
| `confidence` | source factor × unverified penalty | An unsourced placeholder must not carry the same weight as a Newswire post. |
| `delayPenalty` | `1`, or the penalty if invalidated | An event aimed at a date that later moved still says something about campaign shape, but less. |

Source factors: `official` 1.00, `reported` 0.85, `community` 0.60, `unverified` 0.30.

### Bandwidth — where the honesty lives

```
h = max(5, 1.06 · σ · n^(-1/5)) · (1 + 4/n)
```

The Silverman term is standard. The `(1 + 4/n)` inflation is the important part: with
two observations it triples the width, with eight it adds only 50%.

Without it, GTA V's T-70 and RDR2's T-78 would produce a 50% band about ±5 days wide —
which would look authoritative and be indefensible on two data points. With it, the same
pair yields roughly ±25 days, which is what two observations actually support.

A single sample gets `max(10, 0.25 · |value|)` — uncertainty scaling with distance,
because a lone observation 200 days out says far less about timing than one 10 days out.

### Truncation

The density is built only over `[0, daysUntilRelease(asOf)]`. An event that has not
happened yet cannot be predicted into the past, and conditioning on that is what makes
an overdue milestone correctly collapse toward the near future rather than keeping mass
on dates that have already gone by.

---

## Model B — GTA VI-only evidence

Uses **nothing** from earlier campaigns. That constraint is the point: when the two
models disagree, the disagreement carries information, and it would not if Model B were
quietly reading GTA V's numbers.

It has no timing observations for the beats it forecasts, so it positions them
structurally, from three pieces of GTA VI evidence:

1. **Marketing is underway.** Pre-orders opened 25 June 2026 (T-147); editions and
   pricing landed the day before.
2. **There is a hard anchor near the end.** Digital preload is announced for 12 November
   2026 — T-7 — bracketing how late the final beats can run.
3. **The remaining beats have a natural order** (gameplay video → screenshots → previews
   → online reveal → launch trailer → reviews), which Rockstar has not historically
   scrambled.

The *i*-th of *m* remaining beats is centred at:

```
centre_i = T_now − (T_now − 7) · i/m
```

with bandwidth ≈ the spacing between consecutive beats. The bands are wide by design —
ordering plus two anchors is genuinely weak evidence, and the output should look like it.

Two guards keep this model honest:

- The remaining sequence is derived from **GTA VI's own record only** — the canonical
  order minus what GTA VI has already done. An earlier version derived it from the
  app-wide target list, which also depends on historical data; that leaked cross-game
  information into a model claiming to have none, and is now covered by a test.
- Its `sampleSize` is **0**, not the count of anchor events. The anchors justify the
  placement but are not observations of *this beat's* timing, and counting them would
  inflate the number and suppress the low-confidence badge.
- `modelConfidence` is capped at 0.5.

---

## Model C — Blended

A weighted mixture of the two **densities**, not an average of their band endpoints:

```
p_blend ∝ w · p_historical + (1 − w) · p_gtavi
```

Mixing distributions means the blend widens honestly when the models disagree and
tightens when they agree. Averaging endpoints would do neither. At `w = 1` or `w = 0`
the blend reduces exactly to Model A or Model B, which the tests assert.

Its `sampleSize` reports the **historical** count only, for the same reason Model B
reports zero: a forecast resting on one real observation must not look well-evidenced
because the other half of the blend contributed structure.

---

## Delay risk

The bands are always expressed against the *currently announced* release date. If that
date moves, every beat moves with it — so slip risk appears as probability mass
migrating toward **later calendar dates** (smaller days-before-release), not as uniform
widening:

```
p_final = (1 − r) · p + r · normalise(shift(p, 30 days later))
```

Mass pushed past the release date is **dropped and the result renormalised**, not piled
onto release day. An earlier version heaped it on the final grid point, which planted a
spike that every highest-density interval then swallowed — stretching almost every band
out to T-0. `kernel.test.ts` has a regression test asserting the mass at release day
stays below 5%.

The default risk is **0.1**. GTA VI has slipped twice, but no campaign in this dataset
has slipped *after* pre-orders opened, and GTA VI's are live with a dated preload.

---

## Interval extraction

Grid points are taken in descending density order until the target mass is reached; the
interval spans their extremes.

Because a larger probability always selects a superset of grid points, **intervals nest
by construction** — 50% ⊆ 80% ⊆ 95% — rather than by accident. On a multimodal density
(which delay risk can produce) taking the extremes yields a contiguous, conservatively
wide interval.

---

## Reading the output honestly

- `sampleSize` is the number of real timing observations. Below 3, the UI shows a
  low-confidence badge, and it means it.
- Every prediction carries `contributions[]` with the exact weights the model used —
  the evidence panel displays those, never a re-derivation that could drift.
- The preview-event and online-reveal forecasts rest on **one** observation each. They
  are the weakest numbers in the app.
- Set the unverified-weight slider to 0% to see what the forecasts look like using only
  confirmed evidence. For review embargo, that removes two of three samples.

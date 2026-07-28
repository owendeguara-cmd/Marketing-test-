/**
 * Adjustable model weights (requirement 6).
 *
 * Each slider states what it does to the forecast in plain language, because a number
 * called "recency half-life" tells a reader nothing on its own. Changes re-run the
 * models immediately, so the effect on both the bands and the evidence ranking is
 * visible while dragging.
 */

import type { ModelWeights } from '../domain/types.ts';

interface SliderSpec {
  key: keyof ModelWeights;
  label: string;
  min: number;
  max: number;
  step: number;
  hint: string;
  format: (value: number) => string;
}

const percent = (value: number) => `${Math.round(value * 100)}%`;

const SLIDERS: SliderSpec[] = [
  {
    key: 'historicalWeight',
    label: 'Historical vs GTA VI evidence',
    min: 0,
    max: 1,
    step: 0.05,
    format: (v) => `${Math.round(v * 100)}% historical`,
    hint: 'How much the blended model leans on earlier Rockstar campaigns rather than on GTA VI\'s own pace. At 100% or 0% the blend becomes exactly one of the other two models.',
  },
  {
    key: 'recencyHalfLifeYears',
    label: 'Recency half-life',
    min: 1,
    max: 25,
    step: 1,
    format: (v) => `${v} years`,
    hint: 'How fast older campaigns lose influence. Short values make the forecast essentially "what RDR2 did"; long values give GTA IV almost equal say.',
  },
  {
    key: 'delayInvalidationPenalty',
    label: 'Weight kept after a delay',
    min: 0,
    max: 1,
    step: 0.05,
    format: percent,
    hint: 'How much an event still counts when the release date it was aimed at later moved. At 0% those events are ignored entirely.',
  },
  {
    key: 'unverifiedPenalty',
    label: 'Weight kept when unverified',
    min: 0,
    max: 1,
    step: 0.05,
    format: percent,
    hint: 'How much an event counts while its source is still unverified. Set this to 0% to see the forecast built only on confirmed evidence.',
  },
  {
    key: 'delayRisk',
    label: 'Residual delay risk',
    min: 0,
    max: 0.6,
    step: 0.02,
    format: percent,
    hint: 'Chance the release date slips again, which shifts probability toward later dates. GTA VI has slipped twice, but never after pre-orders opened.',
  },
];

interface Props {
  weights: ModelWeights;
  onChange: (weights: ModelWeights) => void;
  onReset: () => void;
}

export function WeightControls({ weights, onChange, onReset }: Props) {
  return (
    <section className="panel" aria-labelledby="weights-heading">
      <div className="panel__head">
        <div>
          <p className="eyebrow">Model weights</p>
          <h2 id="weights-heading">Tune the forecast</h2>
        </div>
        <button type="button" className="button button--ghost" onClick={onReset}>
          Reset
        </button>
      </div>

      {SLIDERS.map((slider) => {
        const value = weights[slider.key];
        const id = `weight-${slider.key}`;
        return (
          <div className="field" key={slider.key}>
            <label className="field__label" htmlFor={id}>
              <span>{slider.label}</span>
              <span className="field__value">{slider.format(value)}</span>
            </label>
            <input
              id={id}
              type="range"
              min={slider.min}
              max={slider.max}
              step={slider.step}
              value={value}
              onChange={(event) =>
                onChange({ ...weights, [slider.key]: Number(event.target.value) })
              }
            />
            <p className="field__hint">{slider.hint}</p>
          </div>
        );
      })}
    </section>
  );
}

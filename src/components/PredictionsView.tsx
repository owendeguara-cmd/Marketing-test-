/**
 * The forecast dashboard: one card per unfired GTA VI milestone, a model switch, the
 * weight sliders, and the evidence panel for whichever card is selected.
 */

import { useMemo, useState } from 'react';
import type {
  CampaignEvent,
  EventType,
  IsoDate,
  ModelId,
  ModelWeights,
  Prediction,
} from '../domain/types.ts';
import { EVENT_TYPE_LABELS, MODEL_IDS, MODEL_LABELS } from '../domain/types.ts';
import { predict, predictAllMilestones, unfiredMilestones } from '../models/index.ts';
import { PredictionBandsChart } from './PredictionBandsChart.tsx';
import { EvidencePanel } from './EvidencePanel.tsx';
import { WeightControls } from './WeightControls.tsx';
import { repository } from '../db/repository.ts';
import { formatBandRange, formatProbability } from '../lib/format.ts';

interface Props {
  events: CampaignEvent[];
  weights: ModelWeights;
  onWeightsChange: (weights: ModelWeights) => void;
  onWeightsReset: () => void;
  asOf: IsoDate;
  targetReleaseDate: IsoDate;
  modelId: ModelId;
  onModelChange: (modelId: ModelId) => void;
}

export function PredictionsView({
  events,
  weights,
  onWeightsChange,
  onWeightsReset,
  asOf,
  targetReleaseDate,
  modelId,
  onModelChange,
}: Props) {
  const [selected, setSelected] = useState<EventType | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  const input = useMemo(
    () => ({ events, weights, asOf, targetReleaseDate }),
    [events, weights, asOf, targetReleaseDate],
  );

  const predictions = useMemo(() => predictAllMilestones(input, modelId), [input, modelId]);
  const milestones = useMemo(() => unfiredMilestones(events), [events]);
  const activeType = selected ?? milestones[0] ?? null;
  const activePrediction = predictions.find((p) => p.targetEventType === activeType) ?? null;

  const comparison = useMemo(
    () => (activeType ? MODEL_IDS.map((id) => predict(input, id, activeType)) : []),
    [input, activeType],
  );

  async function saveSnapshot(prediction: Prediction) {
    await repository.recordSnapshot(prediction, weights);
    setSavedMessage(
      `Saved ${MODEL_LABELS[prediction.modelId]} forecast for ${EVENT_TYPE_LABELS[prediction.targetEventType]}. Earlier versions are kept.`,
    );
    window.setTimeout(() => setSavedMessage(null), 6000);
  }

  if (milestones.length === 0) {
    return (
      <div className="panel">
        <h2>Nothing left to forecast</h2>
        <p className="panel__note">
          Every late-campaign milestone this app tracks has already been recorded for GTA VI.
          Add a new event type or clear one to resume forecasting.
        </p>
      </div>
    );
  }

  return (
    <div className="split split--sidebar">
      <div className="stack">
        <section className="panel">
          <div className="panel__head">
            <div>
              <p className="eyebrow">Prediction model</p>
              <h2>{MODEL_LABELS[modelId]}</h2>
            </div>
            <div className="button-row" role="group" aria-label="Prediction model">
              {MODEL_IDS.map((id) => (
                <button
                  key={id}
                  type="button"
                  className={`button ${id === modelId ? 'button--primary' : ''}`}
                  aria-pressed={id === modelId}
                  onClick={() => onModelChange(id)}
                >
                  {id === 'historical' ? 'Historical' : id === 'gtavi_evidence' ? 'GTA VI only' : 'Blended'}
                </button>
              ))}
            </div>
          </div>
          <p className="panel__note">
            Ranges are probabilities, not scheduled dates. Each row shows where the model puts
            50%, 80% and 95% of the probability — select a milestone to see exactly which
            evidence produced it.
          </p>

          {savedMessage && <div className="notice">{savedMessage}</div>}
        </section>

        {predictions.map((prediction) => {
          const isActive = prediction.targetEventType === activeType;
          const band50 = prediction.bands.find((b) => b.probability === 0.5) ?? prediction.bands[0]!;
          return (
            <article
              key={prediction.targetEventType}
              className={`panel prediction ${isActive ? 'prediction--active' : ''}`}
            >
              <div className="panel__head">
                <div>
                  <p className="eyebrow">Predicted milestone</p>
                  <h2>{EVENT_TYPE_LABELS[prediction.targetEventType]}</h2>
                </div>
                <div className="prediction__badges">
                  <span className="badge">
                    {prediction.sampleSize} timing sample
                    {prediction.sampleSize === 1 ? '' : 's'}
                  </span>
                  {prediction.sampleSize < 3 && (
                    <span className="badge badge--warn">Low confidence</span>
                  )}
                  <span className="badge badge--accent">
                    confidence {Math.round(prediction.modelConfidence * 100)}%
                  </span>
                </div>
              </div>

              <p className="prediction__headline">
                <strong>{formatProbability(band50.probability)} chance</strong> between{' '}
                <strong>{formatBandRange(band50)}</strong>
              </p>

              <PredictionBandsChart
                bands={prediction.bands}
                asOf={asOf}
                releaseDate={targetReleaseDate}
                label={EVENT_TYPE_LABELS[prediction.targetEventType].toLowerCase()}
              />

              <div className="button-row prediction__actions">
                <button
                  type="button"
                  className="button"
                  onClick={() => setSelected(prediction.targetEventType)}
                  aria-pressed={isActive}
                >
                  {isActive ? 'Showing evidence' : 'Show evidence'}
                </button>
                <button
                  type="button"
                  className="button button--primary"
                  onClick={() => void saveSnapshot(prediction)}
                >
                  Save to history
                </button>
              </div>
            </article>
          );
        })}

        {activeType && comparison.length > 0 && (
          <section className="panel">
            <div className="panel__head">
              <div>
                <p className="eyebrow">Model comparison</p>
                <h2>{EVENT_TYPE_LABELS[activeType]} across all three models</h2>
              </div>
            </div>
            <div className="scroll-x">
              <table className="table--compact">
                <thead>
                  <tr>
                    <th>Model</th>
                    <th>50% range</th>
                    <th>80% range</th>
                    <th>95% range</th>
                    <th>Samples</th>
                  </tr>
                </thead>
                <tbody>
                  {comparison.map((prediction) => (
                    <tr key={prediction.modelId}>
                      <td>{MODEL_LABELS[prediction.modelId]}</td>
                      {prediction.bands.map((band) => (
                        <td key={band.probability} className="num">
                          {formatBandRange(band)}
                        </td>
                      ))}
                      <td className="num">{prediction.sampleSize}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>

      <div className="stack">
        <WeightControls
          weights={weights}
          onChange={onWeightsChange}
          onReset={onWeightsReset}
        />
        {activePrediction && <EvidencePanel prediction={activePrediction} />}
      </div>
    </div>
  );
}

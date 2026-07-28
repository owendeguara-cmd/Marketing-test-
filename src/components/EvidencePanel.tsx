/**
 * Which evidence produced the selected forecast, and how much each piece counted
 * (requirement 6).
 *
 * The weights shown here are the ones the model actually used — they come back on the
 * `Prediction` rather than being recomputed — so this panel cannot drift out of step
 * with the numbers above it.
 */

import type { Prediction } from '../domain/types.ts';
import { GAME_LABELS, EVENT_TYPE_LABELS, SOURCE_CONFIDENCE_LABELS } from '../domain/types.ts';
import { formatDate, formatDaysBefore, GAME_SERIES_COLOR } from '../lib/format.ts';

export function EvidencePanel({ prediction }: { prediction: Prediction }) {
  const { contributions } = prediction;

  return (
    <section className="panel" aria-labelledby="evidence-heading">
      <div className="panel__head">
        <div>
          <p className="eyebrow">Evidence</p>
          <h2 id="evidence-heading">What drove this prediction</h2>
        </div>
      </div>

      <p className="panel__note">{prediction.explanation}</p>

      {contributions.length === 0 ? (
        <p className="muted small">
          No supporting events. This range is a uniform spread across the remaining window
          rather than a fitted estimate.
        </p>
      ) : (
        <ol className="evidence">
          {contributions.map((c) => (
            <li className="evidence__item" key={`${c.eventId}-${c.rationale.slice(0, 12)}`}>
              <div className="evidence__bar" aria-hidden="true">
                <span
                  style={{
                    width: `${Math.max(2, c.weight * 100)}%`,
                    background: GAME_SERIES_COLOR[c.game],
                  }}
                />
              </div>
              <div className="evidence__body">
                <div className="evidence__title">
                  <strong>{GAME_LABELS[c.game]}</strong>
                  <span className="muted"> · {EVENT_TYPE_LABELS[c.eventType]}</span>
                  <span className="num evidence__weight">{Math.round(c.weight * 100)}%</span>
                </div>
                <p className="evidence__meta">
                  {formatDate(c.announcementDate)} · {formatDaysBefore(c.daysBeforeRelease)} ·{' '}
                  {SOURCE_CONFIDENCE_LABELS[c.sourceConfidence]}
                  {c.verificationStatus === 'needs_verification' && (
                    <> · <span className="badge badge--warn">Needs verification</span></>
                  )}
                </p>
                <p className="evidence__rationale">{c.rationale}</p>
                <p className="evidence__breakdown num">
                  recency ×{c.weightBreakdown.recency.toFixed(2)} · source ×
                  {c.weightBreakdown.confidence.toFixed(2)} · delay ×
                  {c.weightBreakdown.delayPenalty.toFixed(2)}
                </p>
                {c.sourceUrl ? (
                  <a
                    className="small"
                    href={c.sourceUrl}
                    target="_blank"
                    rel="noreferrer noopener"
                  >
                    Source
                  </a>
                ) : (
                  <span className="small muted">No source recorded</span>
                )}
              </div>
            </li>
          ))}
        </ol>
      )}

      {prediction.caveats.length > 0 && (
        <div className="caveats">
          <p className="eyebrow">Caveats</p>
          <ul>
            {prediction.caveats.map((caveat) => (
              <li key={caveat}>{caveat}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

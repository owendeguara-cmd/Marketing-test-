/**
 * Prediction history (requirement 8).
 *
 * Snapshots are append-only in the repository, so this view is a record rather than an
 * editor. When a forecast for the same milestone and model is saved again, the new
 * snapshot links back to the one it replaces and this view shows the two side by side —
 * a revised forecast can never quietly overwrite what it used to say.
 *
 * Each row is also re-hashed on load. A mismatch means the stored content was altered
 * outside the app, and is reported rather than trusted.
 */

import { useEffect, useState } from 'react';
import type { PredictionSnapshot } from '../domain/types.ts';
import { EVENT_TYPE_LABELS, MODEL_LABELS } from '../domain/types.ts';
import { repository } from '../db/repository.ts';
import { formatBandRange, formatProbability } from '../lib/format.ts';

export function HistoryView({ snapshots }: { snapshots: PredictionSnapshot[] }) {
  const [tampered, setTampered] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;
    repository
      .findTamperedSnapshots()
      .then((ids) => !cancelled && setTampered(ids))
      .catch(() => !cancelled && setTampered([]));
    return () => {
      cancelled = true;
    };
  }, [snapshots]);

  if (snapshots.length === 0) {
    return (
      <section className="panel">
        <div className="panel__head">
          <div>
            <p className="eyebrow">Prediction history</p>
            <h2>No forecasts saved yet</h2>
          </div>
        </div>
        <p className="panel__note">
          Use <strong>Save to history</strong> on any prediction to record it. Saved forecasts
          are immutable: adjusting the weights or editing an event and saving again creates a
          new version that links back to this one, so an earlier forecast can never be
          rewritten to look correct after the fact.
        </p>
      </section>
    );
  }

  const byId = new Map(snapshots.map((snapshot) => [snapshot.id, snapshot]));

  return (
    <div className="stack">
      <section className="panel">
        <div className="panel__head">
          <div>
            <p className="eyebrow">Prediction history</p>
            <h2>{snapshots.length} recorded forecast{snapshots.length === 1 ? '' : 's'}</h2>
          </div>
        </div>
        <p className="panel__note">
          Newest first. Every entry stores the weights and the evidence it was built from, plus
          a SHA-256 of its own content — re-checked each time this page loads.
        </p>
        {tampered.length > 0 && (
          <div className="notice">
            <strong>{tampered.length} snapshot{tampered.length === 1 ? '' : 's'}</strong> no
            longer match their integrity hash and may have been altered outside the app.
          </div>
        )}
      </section>

      {snapshots.map((snapshot) => {
        const previous = snapshot.supersedesId ? byId.get(snapshot.supersedesId) : undefined;
        const isTampered = tampered.includes(snapshot.id);
        return (
          <article className="panel" key={snapshot.id}>
            <div className="panel__head">
              <div>
                <p className="eyebrow">
                  {new Date(snapshot.createdAt).toLocaleString('en-GB')} ·{' '}
                  {MODEL_LABELS[snapshot.modelId]}
                </p>
                <h2>{EVENT_TYPE_LABELS[snapshot.targetEventType]}</h2>
              </div>
              <div className="prediction__badges">
                <span className="badge">n={snapshot.sampleSize}</span>
                {previous ? (
                  <span className="badge badge--accent">Revised</span>
                ) : (
                  <span className="badge">First forecast</span>
                )}
                {isTampered && <span className="badge badge--bad">Hash mismatch</span>}
              </div>
            </div>

            <div className="split split--halves">
              <div>
                <p className="eyebrow">This version</p>
                <ul className="band-list">
                  {snapshot.bands.map((band) => (
                    <li key={band.probability}>
                      <strong>{formatProbability(band.probability)}</strong>{' '}
                      {formatBandRange(band)}
                    </li>
                  ))}
                </ul>
              </div>

              {previous && (
                <div>
                  <p className="eyebrow">Previous version — {new Date(previous.createdAt).toLocaleString('en-GB')}</p>
                  <ul className="band-list band-list--previous">
                    {previous.bands.map((band) => {
                      const current = snapshot.bands.find(
                        (b) => b.probability === band.probability,
                      );
                      const shift = current
                        ? current.startDaysBefore - band.startDaysBefore
                        : 0;
                      return (
                        <li key={band.probability}>
                          <strong>{formatProbability(band.probability)}</strong>{' '}
                          {formatBandRange(band)}
                          {shift !== 0 && (
                            <span className="muted small">
                              {' '}
                              ({shift > 0 ? 'moved earlier' : 'moved later'} by{' '}
                              {Math.abs(shift)} days)
                            </span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>

            <details className="details">
              <summary>Weights and evidence used</summary>
              <dl className="weights-list">
                {Object.entries(snapshot.weightsUsed).map(([key, value]) => (
                  <div key={key}>
                    <dt>{key}</dt>
                    <dd className="num">{String(value)}</dd>
                  </div>
                ))}
              </dl>
              <p className="eyebrow" style={{ marginTop: '0.8rem' }}>
                Top evidence
              </p>
              <ul className="small">
                {snapshot.contributions.slice(0, 5).map((c) => (
                  <li key={`${c.eventId}-${c.weight}`}>
                    {c.rationale} — {Math.round(c.weight * 100)}%
                  </li>
                ))}
              </ul>
              <p className="small muted" style={{ marginTop: '0.6rem', wordBreak: 'break-all' }}>
                Integrity hash: {snapshot.integrityHash}
              </p>
            </details>
          </article>
        );
      })}
    </div>
  );
}

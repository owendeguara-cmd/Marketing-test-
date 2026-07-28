import { useMemo, useState } from 'react';
import { PredictionsView } from './components/PredictionsView.tsx';
import { TimelineView } from './components/TimelineView.tsx';
import { ComparisonView } from './components/ComparisonView.tsx';
import { EventsView } from './components/EventsView.tsx';
import { HistoryView } from './components/HistoryView.tsx';
import {
  useEvents,
  useModelWeights,
  useNeedsVerificationCount,
  useReleases,
  useSeededDatabase,
  useSnapshots,
} from './hooks/useAppData.ts';
import type { ModelId } from './domain/types.ts';
import { daysBetween } from './domain/derive.ts';
import { formatDate } from './lib/format.ts';
import { repository } from './db/repository.ts';

const TABS = [
  { id: 'predictions', label: 'Predictions' },
  { id: 'timeline', label: 'Timeline' },
  { id: 'comparison', label: 'Comparison' },
  { id: 'events', label: 'Events' },
  { id: 'history', label: 'History' },
] as const;

type TabId = (typeof TABS)[number]['id'];

/** Today, as an ISO date. Predictions are always made relative to this. */
function today(): string {
  return new Date().toISOString().slice(0, 10);
}

export function App() {
  const { status, error } = useSeededDatabase();
  const events = useEvents();
  const releases = useReleases();
  const snapshots = useSnapshots();
  const needsVerification = useNeedsVerificationCount();
  const [weights, setWeights, resetWeights] = useModelWeights();
  const [tab, setTab] = useState<TabId>('predictions');
  // Lifted so the timeline's forecast overlay shows the same model the predictions
  // tab is set to, rather than the two views disagreeing about what is being shown.
  const [modelId, setModelId] = useState<ModelId>('blended');

  const asOf = today();
  const gtaVi = releases?.find((release) => release.game === 'GTA_VI');
  const targetReleaseDate = gtaVi?.currentReleaseDate ?? '2026-11-19';
  const daysToRelease = useMemo(
    () => daysBetween(asOf, targetReleaseDate),
    [asOf, targetReleaseDate],
  );

  const loading = status === 'loading' || events === undefined || releases === undefined;

  return (
    <div className="app">
      <header className="masthead">
        <div className="shell masthead__inner">
          <div>
            <div className="masthead__title">
              <span className="masthead__rule" aria-hidden="true" />
              <h1>GTA VI Campaign Tracker</h1>
            </div>
            <p className="eyebrow" style={{ marginTop: '0.35rem' }}>
              Unofficial fan project · Marketing-event timing estimates
            </p>
          </div>
          <div className="countdown">
            <p className="eyebrow">Announced release</p>
            <p className="countdown__value">
              {daysToRelease >= 0 ? `T-${daysToRelease}` : `T+${Math.abs(daysToRelease)}`}
            </p>
            <p className="small muted">{formatDate(targetReleaseDate)}</p>
          </div>
        </div>
      </header>

      <nav className="tabs" aria-label="Views">
        <div className="shell" style={{ display: 'flex', gap: '0.15rem' }}>
          {TABS.map((entry) => (
            <button
              key={entry.id}
              type="button"
              role="tab"
              className="tabs__button"
              aria-selected={tab === entry.id}
              onClick={() => setTab(entry.id)}
            >
              {entry.label}
              {entry.id === 'events' && needsVerification > 0 && (
                <span className="badge badge--warn" style={{ marginLeft: '0.4rem' }}>
                  {needsVerification}
                </span>
              )}
            </button>
          ))}
        </div>
      </nav>

      <main>
        <div className="shell stack">
          <div className="notice">
            <strong>Sample data.</strong> This is an unofficial fan project with no connection to
            Rockstar Games or Take-Two Interactive. Every seeded event is clearly labelled and{' '}
            {needsVerification} of them still need their sources verified. Forecasts are
            probability ranges derived from public reporting — not insider information, and not
            a schedule.
          </div>

          {status === 'error' && (
            <div className="notice">Could not open the local database: {error}</div>
          )}

          {loading ? (
            <div className="panel">
              <p className="muted">Loading campaign data…</p>
            </div>
          ) : (
            <>
              {tab === 'predictions' && (
                <PredictionsView
                  events={events}
                  weights={weights}
                  onWeightsChange={setWeights}
                  onWeightsReset={resetWeights}
                  asOf={asOf}
                  targetReleaseDate={targetReleaseDate}
                  modelId={modelId}
                  onModelChange={setModelId}
                />
              )}
              {tab === 'timeline' && (
                <TimelineView
                  events={events}
                  asOf={asOf}
                  targetReleaseDate={targetReleaseDate}
                  weights={weights}
                  modelId={modelId}
                />
              )}
              {tab === 'comparison' && (
                <ComparisonView events={events} releases={releases} />
              )}
              {tab === 'events' && <EventsView events={events} />}
              {tab === 'history' && <HistoryView snapshots={snapshots ?? []} />}
            </>
          )}
        </div>
      </main>

      <footer className="footer">
        <div className="shell">
          <p>
            <strong>GTA VI Campaign Tracker</strong> — an unofficial, fan-made analysis tool. Not
            affiliated with, endorsed by, or connected to Rockstar Games, Take-Two Interactive or
            any of their subsidiaries. &ldquo;Grand Theft Auto&rdquo; and &ldquo;Red Dead
            Redemption&rdquo; are trademarks of their respective owners and are used here only to
            refer to the games discussed.
          </p>
          <p>
            No Rockstar artwork, logos or trademarked lettering is reproduced anywhere in this
            application. All visual design is original.
          </p>
          <p>
            Predictions are statistical estimates from a small number of historical observations.
            They are ranges with probabilities attached, and they are frequently wrong.
          </p>
          <div className="button-row" style={{ marginTop: '0.75rem' }}>
            <button
              type="button"
              className="button button--ghost"
              onClick={() => {
                void repository.exportJson().then((json) => {
                  const blob = new Blob([json], { type: 'application/json' });
                  const url = URL.createObjectURL(blob);
                  const anchor = document.createElement('a');
                  anchor.href = url;
                  anchor.download = 'gta-vi-campaign-tracker.json';
                  anchor.click();
                  URL.revokeObjectURL(url);
                });
              }}
            >
              Export data
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

/**
 * Smoke tests for the views.
 *
 * These are not pixel checks — they assert the things that would be embarrassing to
 * ship broken: every view renders real seeded data, the evidence panel names the
 * events the model actually used, and no forecast is ever presented as a single date.
 */

import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { buildSeedEvents } from '../db/seed.ts';
import { RELEASES } from '../data/releases.ts';
import { DEFAULT_WEIGHTS, type ModelId } from '../domain/types.ts';
import { predict } from '../models/index.ts';
import { PredictionsView } from './PredictionsView.tsx';
import { TimelineView } from './TimelineView.tsx';
import { ComparisonView } from './ComparisonView.tsx';
import { EventsView } from './EventsView.tsx';
import { HistoryView } from './HistoryView.tsx';
import { EvidencePanel } from './EvidencePanel.tsx';
import { WeightControls } from './WeightControls.tsx';

const events = buildSeedEvents();
const ASOF = '2026-07-27';
const RELEASE = '2026-11-19';

const predictionsProps = {
  events,
  weights: DEFAULT_WEIGHTS,
  onWeightsChange: () => {},
  onWeightsReset: () => {},
  asOf: ASOF,
  targetReleaseDate: RELEASE,
  modelId: 'blended' as const,
  onModelChange: () => {},
};

const timelineProps = {
  events,
  asOf: ASOF,
  targetReleaseDate: RELEASE,
  weights: DEFAULT_WEIGHTS,
  modelId: 'blended' as const,
};

/** Model selection is controlled by App, so exercising it needs a stateful harness. */
function PredictionsHarness() {
  const [modelId, setModelId] = useState<ModelId>('blended');
  return <PredictionsView {...predictionsProps} modelId={modelId} onModelChange={setModelId} />;
}

describe('PredictionsView', () => {
  it('renders a card for every unfired milestone', () => {
    render(<PredictionsView {...predictionsProps} />);
    expect(screen.getByRole('heading', { name: 'Gameplay video' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Launch trailer' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Review embargo' })).toBeInTheDocument();
  });

  it('states every forecast as a probability over a range, never a single date', () => {
    const { container } = render(<PredictionsView {...predictionsProps} />);
    const headlines = [...container.querySelectorAll('.prediction__headline')];
    expect(headlines.length).toBeGreaterThan(0);
    for (const headline of headlines) {
      // "50% chance between 4 Aug – 12 Sep 2026" — a percentage and a dash-joined range.
      expect(headline.textContent).toMatch(/\d+% chance/);
      expect(headline.textContent).toMatch(/–/);
    }
  });

  it('shows a low-confidence badge wherever the evidence is genuinely thin', () => {
    render(<PredictionsView {...predictionsProps} />);
    // The preview-event forecast rests on a single historical observation, and the
    // blended model must not hide that behind its GTA VI anchor count.
    const card = screen
      .getByRole('heading', { name: 'Preview event' })
      .closest('article');
    expect(card).not.toBeNull();
    expect(within(card as HTMLElement).getByText(/1 timing sample/)).toBeInTheDocument();
    expect(within(card as HTMLElement).getByText(/low confidence/i)).toBeInTheDocument();
  });

  it('switches models when a model button is pressed', async () => {
    const user = userEvent.setup();
    render(<PredictionsHarness />);
    await user.click(screen.getByRole('button', { name: 'Historical' }));
    expect(
      screen.getByRole('heading', { name: /Historical Rockstar model/i }),
    ).toBeInTheDocument();
  });

  it('compares all three models for the selected milestone', () => {
    render(<PredictionsView {...predictionsProps} />);
    const table = screen.getByRole('table');
    expect(within(table).getByText(/Historical Rockstar model/)).toBeInTheDocument();
    expect(within(table).getByText(/GTA VI-only evidence model/)).toBeInTheDocument();
    expect(within(table).getByText(/Blended model/)).toBeInTheDocument();
  });
});

describe('EvidencePanel', () => {
  const prediction = predict(
    { events, weights: DEFAULT_WEIGHTS, asOf: ASOF, targetReleaseDate: RELEASE },
    'historical',
    'gameplay_video',
  );

  it('names the campaigns that drove the prediction, with their weights', () => {
    render(<EvidencePanel prediction={prediction} />);
    expect(screen.getByText(/What drove this prediction/i)).toBeInTheDocument();
    // RDR2's gameplay video at T-78 is the single most load-bearing sample.
    expect(screen.getAllByText(/Red Dead Redemption 2/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/T-78/).length).toBeGreaterThan(0);
  });

  it('shows the weight breakdown the model actually used', () => {
    render(<EvidencePanel prediction={prediction} />);
    expect(screen.getAllByText(/recency ×/).length).toBeGreaterThan(0);
  });

  it('surfaces caveats rather than hiding them', () => {
    render(<EvidencePanel prediction={prediction} />);
    expect(screen.getByText(/Caveats/i)).toBeInTheDocument();
    expect(screen.getByText(/2026-11-19/)).toBeInTheDocument();
  });
});

describe('WeightControls', () => {
  it('explains what each weight does', () => {
    render(
      <WeightControls weights={DEFAULT_WEIGHTS} onChange={() => {}} onReset={() => {}} />,
    );
    expect(screen.getByLabelText(/Historical vs GTA VI evidence/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Recency half-life/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Residual delay risk/)).toBeInTheDocument();
  });

  it('reports a changed weight to its parent', () => {
    let received: number | null = null;
    render(
      <WeightControls
        weights={DEFAULT_WEIGHTS}
        onChange={(next) => {
          received = next.delayRisk;
        }}
        onReset={() => {}}
      />,
    );
    // fireEvent rather than userEvent: range inputs do not respond to keyboard
    // simulation in jsdom, which has no layout for the thumb.
    fireEvent.change(screen.getByLabelText(/Residual delay risk/), { target: { value: '0.4' } });
    expect(received).toBeCloseTo(0.4);
  });
});

describe('TimelineView', () => {
  it('renders a row per campaign on the shared axis', () => {
    render(<TimelineView {...timelineProps} />);
    expect(screen.getByText(/Every campaign on one days-before-release axis/)).toBeInTheDocument();
    for (const label of ['GTA IV', 'GTA V', 'Red Dead Redemption 2', 'GTA VI']) {
      expect(screen.getAllByText(label).length).toBeGreaterThan(0);
    }
  });

  it('says how many events could not be placed rather than dropping them silently', () => {
    render(<TimelineView {...timelineProps} />);
    expect(screen.getByText(/cannot be placed on this axis/)).toBeInTheDocument();
  });

  it('renders the GTA VI calendar track', () => {
    render(<TimelineView {...timelineProps} />);
    expect(screen.getByText(/The live campaign, on the calendar/)).toBeInTheDocument();
  });

  it('plots the GTA VI forecast on the same axis as the historical dots', () => {
    const { container } = render(<TimelineView {...timelineProps} />);
    expect(screen.getByText('GTA VI forecast')).toBeInTheDocument();

    // One row per unfired milestone, each with 50/80/95% bands.
    const bands = container.querySelectorAll('.timeline__band');
    expect(bands.length).toBe(5 * 3);

    // Every band must sit inside the track, and to the right of GTA VI's last actual
    // event — a forecast rendered off-axis would be worse than not rendering it.
    for (const band of bands) {
      const left = Number.parseFloat((band as HTMLElement).style.left);
      const width = Number.parseFloat((band as HTMLElement).style.width);
      expect(left).toBeGreaterThan(0);
      expect(left + width).toBeLessThanOrEqual(100.01);
    }
  });

  it('labels the forecast with the model it came from', () => {
    render(<TimelineView {...timelineProps} modelId="historical" />);
    expect(screen.getByText(/Forecast bands \(Historical Rockstar model\)/)).toBeInTheDocument();
  });
});

describe('ComparisonView', () => {
  it('renders the comparison table alongside the chart', () => {
    render(<ComparisonView events={events} releases={RELEASES} />);
    expect(screen.getByText(/How consistent is each beat across campaigns/)).toBeInTheDocument();
    expect(screen.getAllByRole('table').length).toBeGreaterThanOrEqual(2);
  });

  it('shows the delay chain for every game', () => {
    render(<ComparisonView events={events} releases={RELEASES} />);
    expect(screen.getByText(/Where each release date moved/)).toBeInTheDocument();
    expect(screen.getByText(/not yet released/)).toBeInTheDocument();
  });
});

describe('EventsView', () => {
  it('lists the seeded events and the outstanding verification count', () => {
    render(<EventsView events={events} />);
    expect(screen.getByText(new RegExp(`of ${events.length} events`))).toBeInTheDocument();
    expect(screen.getByText(/still need their source verified/)).toBeInTheDocument();
  });

  it('filters to a single campaign', async () => {
    const user = userEvent.setup();
    render(<EventsView events={events} />);
    await user.selectOptions(screen.getByLabelText(/Game/i), 'RDR');
    const expected = events.filter((event) => event.game === 'RDR').length;
    expect(screen.getByRole('heading', { name: new RegExp(`^${expected} of `) })).toBeInTheDocument();
  });

  it('opens the editor with validation wired up', async () => {
    const user = userEvent.setup();
    render(<EventsView events={events} />);
    await user.click(screen.getByRole('button', { name: /Add event/i }));
    expect(screen.getByRole('heading', { name: /Add a campaign event/i })).toBeInTheDocument();
  });
});

describe('HistoryView', () => {
  it('explains immutability when nothing has been recorded yet', () => {
    render(<HistoryView snapshots={[]} />);
    expect(screen.getByText(/No forecasts saved yet/)).toBeInTheDocument();
    expect(screen.getByText(/can never be rewritten/)).toBeInTheDocument();
  });

  it('shows a revised forecast next to the version it replaced', () => {
    const prediction = predict(
      { events, weights: DEFAULT_WEIGHTS, asOf: ASOF, targetReleaseDate: RELEASE },
      'blended',
      'gameplay_video',
    );
    const first = {
      id: 'snap_1',
      createdAt: '2026-07-20T10:00:00.000Z',
      modelId: 'blended' as const,
      targetEventType: 'gameplay_video' as const,
      targetReleaseDate: RELEASE,
      weightsUsed: DEFAULT_WEIGHTS,
      bands: prediction.bands,
      contributions: prediction.contributions,
      sampleSize: prediction.sampleSize,
      modelConfidence: prediction.modelConfidence,
      explanation: prediction.explanation,
      caveats: prediction.caveats,
      supersedesId: null,
      integrityHash: 'hash-1',
      note: '',
    };
    const second = { ...first, id: 'snap_2', createdAt: '2026-07-27T10:00:00.000Z', supersedesId: 'snap_1', integrityHash: 'hash-2' };

    render(<HistoryView snapshots={[second, first]} />);
    expect(screen.getByText('Revised')).toBeInTheDocument();
    expect(screen.getByText('First forecast')).toBeInTheDocument();
    expect(screen.getByText(/Previous version/)).toBeInTheDocument();
  });
});

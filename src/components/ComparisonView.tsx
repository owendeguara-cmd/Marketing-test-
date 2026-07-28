/**
 * Comparison charts.
 *
 * Two questions, two charts, one measure each — never a second y-axis:
 *
 *  1. For a given beat, how consistent is Rockstar's timing across campaigns?
 *     (grouped bars on days-before-release, plus a table view of the same numbers)
 *  2. How has each game's announced release date moved? (step chart of the delay chain)
 */

import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { CampaignEvent, EventType, Game, ReleaseRecord } from '../domain/types.ts';
import { EVENT_TYPE_LABELS, GAME_LABELS, GAMES } from '../domain/types.ts';
import { formatDate, formatDaysBefore } from '../lib/format.ts';

const SERIES_HEX: Record<Game, string> = {
  GTA_IV: '#3987e5',
  GTA_V: '#d95926',
  RDR: '#199e70',
  RDR2: '#c98500',
  GTA_VI: '#d55181',
};

interface Props {
  events: CampaignEvent[];
  releases: ReleaseRecord[];
}

export function ComparisonView({ events, releases }: Props) {
  const chartData = useMemo(() => {
    const measurable = events.filter((event) => event.daysBeforeRelease !== null);
    const types = [...new Set(measurable.map((event) => event.eventType))] as EventType[];

    return types
      .map((eventType) => {
        const row: Record<string, string | number> = {
          eventType,
          label: EVENT_TYPE_LABELS[eventType],
        };
        for (const game of GAMES) {
          const match = measurable
            .filter((event) => event.game === game && event.eventType === eventType)
            // When a campaign ran a beat twice, the earliest is the headline one.
            .sort((a, b) => (b.daysBeforeRelease ?? 0) - (a.daysBeforeRelease ?? 0))[0];
          if (match) row[game] = match.daysBeforeRelease ?? 0;
        }
        return row;
      })
      .filter((row) => GAMES.some((game) => row[game] !== undefined))
      .sort((a, b) => {
        const maxOf = (row: Record<string, string | number>) =>
          Math.max(...GAMES.map((g) => (typeof row[g] === 'number' ? (row[g] as number) : 0)));
        return maxOf(b) - maxOf(a);
      });
  }, [events]);

  return (
    <div className="stack">
      <section className="panel">
        <div className="panel__head">
          <div>
            <p className="eyebrow">Comparison</p>
            <h2>How consistent is each beat across campaigns?</h2>
          </div>
        </div>
        <p className="panel__note">
          Days before release for each beat, by game. Taller means earlier in the campaign.
          Where a bar is missing, that campaign either never ran the beat or ran it against a
          window rather than a date. The table below carries the same numbers.
        </p>

        <div className="scroll-x">
          <div style={{ minWidth: '46rem', height: '22rem' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 8, bottom: 56, left: 8 }}>
                <CartesianGrid strokeDasharray="2 4" vertical={false} />
                <XAxis
                  dataKey="label"
                  angle={-32}
                  textAnchor="end"
                  interval={0}
                  height={70}
                  tickLine={false}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  label={{
                    value: 'Days before release',
                    angle: -90,
                    position: 'insideLeft',
                    style: { fill: 'var(--text-muted)', fontSize: 11 },
                  }}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(255,255,255,0.04)' }}
                  content={({ active, payload, label }) =>
                    active && payload?.length ? (
                      <div className="chart-tooltip">
                        <p className="chart-tooltip__title">{String(label)}</p>
                        {payload.map((entry) => (
                          <p key={String(entry.dataKey)} className="small">
                            {GAME_LABELS[entry.dataKey as Game]}: T-{String(entry.value)}
                          </p>
                        ))}
                      </div>
                    ) : null
                  }
                />
                <Legend
                  verticalAlign="bottom"
                  wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
                  formatter={(value) => GAME_LABELS[value as Game]}
                />
                {GAMES.map((game) => (
                  <Bar
                    key={game}
                    dataKey={game}
                    fill={SERIES_HEX[game]}
                    radius={[4, 4, 0, 0]}
                    // 2px surface gap between adjacent bars.
                    stroke="var(--surface-1)"
                    strokeWidth={2}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="scroll-x" style={{ marginTop: '1rem' }}>
          <table>
            <caption className="visually-hidden">
              Days before release for each marketing beat, by game
            </caption>
            <thead>
              <tr>
                <th>Beat</th>
                {GAMES.map((game) => (
                  <th key={game}>{GAME_LABELS[game]}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {chartData.map((row) => (
                <tr key={String(row.eventType)}>
                  <td>{String(row.label)}</td>
                  {GAMES.map((game) => (
                    <td key={game} className="num">
                      {typeof row[game] === 'number' ? `T-${row[game]}` : '—'}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <DelayChain releases={releases} events={events} />
    </div>
  );
}

/** The delay chain: what each game's announced release date was, and when it moved. */
function DelayChain({ releases, events }: { releases: ReleaseRecord[]; events: CampaignEvent[] }) {
  const delays = events.filter((event) => event.eventType === 'delay');

  return (
    <section className="panel">
      <div className="panel__head">
        <div>
          <p className="eyebrow">Delay history</p>
          <h2>Where each release date moved</h2>
        </div>
      </div>
      <p className="panel__note">
        Every date each game publicly carried, in order. GTA VI is the only campaign here that
        has moved twice from a firm date — which is why the models keep a residual delay-risk
        term and down-weight events aimed at a target that later changed.
      </p>

      <div className="delay-chain">
        {releases.map((release) => (
          <div className="delay-chain__row" key={release.game}>
            <div className="delay-chain__game">
              <span
                className="legend__swatch"
                style={{ background: SERIES_HEX[release.game] }}
                aria-hidden="true"
              />
              {GAME_LABELS[release.game]}
            </div>
            <ol className="delay-chain__steps">
              {release.announcedDates.map((step, index) => (
                <li key={`${release.game}-${step.announcedOn}`}>
                  <span className="delay-chain__date">
                    {step.date ? formatDate(step.date) : step.windowLabel}
                  </span>
                  <span className="delay-chain__meta muted small">
                    announced {formatDate(step.announcedOn)}
                  </span>
                  {index < release.announcedDates.length - 1 && (
                    <span className="delay-chain__arrow" aria-hidden="true">
                      →
                    </span>
                  )}
                </li>
              ))}
              <li>
                <span className="delay-chain__date delay-chain__date--final">
                  {release.actualReleaseDate
                    ? formatDate(release.actualReleaseDate)
                    : `${formatDate(release.currentReleaseDate ?? '')} (announced)`}
                </span>
                <span className="delay-chain__meta muted small">
                  {release.actualReleaseDate ? 'shipped' : 'not yet released'}
                </span>
              </li>
            </ol>
          </div>
        ))}
      </div>

      <div className="scroll-x" style={{ marginTop: '1rem' }}>
        <table>
          <caption className="visually-hidden">Delay announcements</caption>
          <thead>
            <tr>
              <th>Game</th>
              <th>Announced</th>
              <th>New target</th>
              <th>Days before then-current release</th>
              <th>Notes</th>
            </tr>
          </thead>
          <tbody>
            {delays.map((delay) => (
              <tr key={delay.id}>
                <td>{GAME_LABELS[delay.game]}</td>
                <td className="num">{formatDate(delay.announcementDate)}</td>
                <td className="num">
                  {delay.releaseDateAtTime
                    ? formatDate(delay.releaseDateAtTime)
                    : (delay.releaseWindowLabel ?? '—')}
                </td>
                <td className="num">{formatDaysBefore(delay.daysBeforeRelease)}</td>
                <td className="small">{delay.notes}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

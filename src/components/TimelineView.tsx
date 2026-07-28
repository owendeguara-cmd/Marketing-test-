/**
 * The headline view: every campaign laid over a shared days-before-release axis.
 *
 * Faceting by game means identity is carried by row position, not by colour alone —
 * colour is redundant reinforcement here, which is what keeps five series legible.
 * Plotting against days-before-release rather than calendar dates is the whole point:
 * it is the only way a 2008 campaign and a 2026 one can be compared at a glance.
 *
 * A second, absolute-calendar track shows GTA VI alone with today and release marked,
 * because for the live campaign the actual dates are what a reader wants.
 */

import { useMemo, useState, type CSSProperties } from 'react';
import type { CampaignEvent, IsoDate } from '../domain/types.ts';
import { EVENT_TYPE_LABELS, GAME_LABELS, GAMES } from '../domain/types.ts';
import { daysBetween } from '../domain/derive.ts';
import { formatDate, formatDaysBefore, GAME_SERIES_COLOR } from '../lib/format.ts';

interface Props {
  events: CampaignEvent[];
  asOf: IsoDate;
  targetReleaseDate: IsoDate;
}

interface HoverState {
  event: CampaignEvent;
  x: number;
  y: number;
}

export function TimelineView({ events, asOf, targetReleaseDate }: Props) {
  const [hover, setHover] = useState<HoverState | null>(null);

  const withDays = useMemo(
    () => events.filter((event) => event.daysBeforeRelease !== null),
    [events],
  );
  const windowOnly = events.length - withDays.length;

  const maxDays = useMemo(
    () => Math.max(400, ...withDays.map((event) => event.daysBeforeRelease ?? 0)),
    [withDays],
  );

  const byGame = useMemo(
    () =>
      GAMES.map((game) => ({
        game,
        events: withDays
          .filter((event) => event.game === game)
          .sort((a, b) => (b.daysBeforeRelease ?? 0) - (a.daysBeforeRelease ?? 0)),
      })),
    [withDays],
  );

  /** Days-before-release → percentage across the track (release at the right edge). */
  const toPercent = (days: number) => ((maxDays - days) / maxDays) * 100;

  const gridDays = [360, 270, 180, 90, 30, 0].filter((d) => d <= maxDays);

  return (
    <div className="stack">
      <section className="panel">
        <div className="panel__head">
          <div>
            <p className="eyebrow">Chronological timeline</p>
            <h2>Every campaign on one days-before-release axis</h2>
          </div>
        </div>
        <p className="panel__note">
          Each row is one campaign; each dot is one marketing beat, positioned by how many
          days before that game&rsquo;s then-current release date it landed. Release day is the
          right edge. Hollow dots were aimed at a release date that later moved.
          {windowOnly > 0 && (
            <>
              {' '}
              {windowOnly} event{windowOnly === 1 ? '' : 's'} announced against a window rather
              than a date (&ldquo;Fall 2017&rdquo;) cannot be placed on this axis and{' '}
              {windowOnly === 1 ? 'is' : 'are'} omitted.
            </>
          )}
        </p>

        <div className="scroll-x">
          <div className="timeline" onMouseLeave={() => setHover(null)}>
            {gridDays.map((day) => (
              <div
                key={day}
                className="timeline__grid"
                style={{ left: `${toPercent(day)}%` }}
                aria-hidden="true"
              >
                <span>{day === 0 ? 'Release' : `T-${day}`}</span>
              </div>
            ))}

            {byGame.map(({ game, events: gameEvents }) => (
              <div className="timeline__row" key={game}>
                <div className="timeline__label">{GAME_LABELS[game]}</div>
                <div className="timeline__track">
                  {gameEvents.length === 0 && (
                    <span className="timeline__empty">
                      No events measurable on this axis — every recorded beat was announced
                      against a window rather than a date.
                    </span>
                  )}
                  {gameEvents.map((event) => (
                    <button
                      key={event.id}
                      type="button"
                      className={`timeline__dot ${
                        event.eventType === 'delay' ? 'timeline__dot--delay' : ''
                      }`}
                      style={
                        {
                          left: `${toPercent(event.daysBeforeRelease ?? 0)}%`,
                          // Hollow when the release date it was aimed at later moved.
                          '--dot-color': GAME_SERIES_COLOR[game],
                          '--dot-fill': event.laterInvalidatedByDelay
                            ? 'transparent'
                            : GAME_SERIES_COLOR[game],
                        } as CSSProperties
                      }
                      onMouseEnter={(e) =>
                        setHover({
                          event,
                          x: e.currentTarget.offsetLeft,
                          y: e.currentTarget.offsetTop,
                        })
                      }
                      onFocus={(e) =>
                        setHover({
                          event,
                          x: e.currentTarget.offsetLeft,
                          y: e.currentTarget.offsetTop,
                        })
                      }
                      onBlur={() => setHover(null)}
                    >
                      <span className="visually-hidden">
                        {GAME_LABELS[game]} {EVENT_TYPE_LABELS[event.eventType]},{' '}
                        {formatDaysBefore(event.daysBeforeRelease)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ))}

            {hover && (
              <div
                className="chart-tooltip timeline__tooltip"
                style={{ left: `min(${hover.x}px, calc(100% - 23rem))`, top: `${hover.y + 22}px` }}
                role="status"
              >
                <p className="chart-tooltip__title">
                  {GAME_LABELS[hover.event.game]} — {EVENT_TYPE_LABELS[hover.event.eventType]}
                </p>
                <p className="muted small">
                  {formatDate(hover.event.announcementDate)} ·{' '}
                  {formatDaysBefore(hover.event.daysBeforeRelease)}
                  {hover.event.laterInvalidatedByDelay && ' · target date later moved'}
                </p>
                <p className="small">{hover.event.notes}</p>
              </div>
            )}
          </div>
        </div>

        <div className="legend">
          {GAMES.map((game) => (
            <span className="legend__item" key={game}>
              <span
                className="legend__swatch"
                style={{ background: GAME_SERIES_COLOR[game] }}
                aria-hidden="true"
              />
              {GAME_LABELS[game]}
            </span>
          ))}
        </div>
      </section>

      <GtaViCalendarTrack
        events={events.filter((event) => event.game === 'GTA_VI')}
        asOf={asOf}
        targetReleaseDate={targetReleaseDate}
      />
    </div>
  );
}

/** GTA VI on a real calendar, from reveal to the currently announced release date. */
function GtaViCalendarTrack({
  events,
  asOf,
  targetReleaseDate,
}: {
  events: CampaignEvent[];
  asOf: IsoDate;
  targetReleaseDate: IsoDate;
}) {
  const ordered = [...events].sort((a, b) =>
    a.announcementDate.localeCompare(b.announcementDate),
  );
  const first = ordered[0]?.announcementDate;
  if (!first) return null;

  const span = Math.max(1, daysBetween(first, targetReleaseDate));
  const toPercent = (date: IsoDate) => (daysBetween(first, date) / span) * 100;

  return (
    <section className="panel">
      <div className="panel__head">
        <div>
          <p className="eyebrow">GTA VI</p>
          <h2>The live campaign, on the calendar</h2>
        </div>
      </div>
      <p className="panel__note">
        From the December 2023 reveal to the currently announced release date. The two delay
        markers are where the target moved.
      </p>

      <div className="calendar">
        <div className="calendar__line" aria-hidden="true" />
        <div
          className="calendar__marker calendar__marker--now"
          style={{ left: `${toPercent(asOf)}%` }}
        >
          <span>Today</span>
        </div>
        <div className="calendar__marker calendar__marker--release" style={{ left: '100%' }}>
          <span>Release</span>
        </div>
        {ordered.map((event, index) => (
          <div
            key={event.id}
            className={`calendar__event ${event.eventType === 'delay' ? 'calendar__event--delay' : ''}`}
            style={{ left: `${toPercent(event.announcementDate)}%`, top: `${(index % 3) * 2.4}rem` }}
          >
            <span className="calendar__dot" aria-hidden="true" />
            <span className="calendar__caption">
              <strong>{EVENT_TYPE_LABELS[event.eventType]}</strong>
              <span className="muted"> {formatDate(event.announcementDate)}</span>
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

/**
 * The event table and editor.
 *
 * The editor validates against the same Zod schema the repository enforces, so the
 * inline errors a user sees are exactly the rules that would have rejected the write —
 * including the one that stops an event claiming to be verified without a source.
 */

import { useMemo, useState } from 'react';
import { z } from 'zod';
import type { CampaignEvent, EventType, Game } from '../domain/types.ts';
import {
  EVENT_TYPES,
  EVENT_TYPE_LABELS,
  GAMES,
  GAME_LABELS,
  SOURCE_CONFIDENCES,
  SOURCE_CONFIDENCE_LABELS,
} from '../domain/types.ts';
import { campaignEventDraftSchema, formatIssues } from '../domain/schema.ts';
import type { CampaignEventDraft } from '../domain/schema.ts';
import { repository } from '../db/repository.ts';
import { formatDate, formatDaysBefore, GAME_SERIES_COLOR } from '../lib/format.ts';

const EMPTY_DRAFT: CampaignEventDraft = {
  game: 'GTA_VI',
  eventType: 'gameplay_video',
  announcementDate: new Date().toISOString().slice(0, 10),
  releaseDateAtTime: '2026-11-19',
  sourceUrl: null,
  sourceConfidence: 'unverified',
  notes: '',
  verificationStatus: 'needs_verification',
};

export function EventsView({ events }: { events: CampaignEvent[] }) {
  const [gameFilter, setGameFilter] = useState<Game | 'all'>('all');
  const [typeFilter, setTypeFilter] = useState<EventType | 'all'>('all');
  const [unverifiedOnly, setUnverifiedOnly] = useState(false);
  const [editing, setEditing] = useState<CampaignEvent | 'new' | null>(null);

  const filtered = useMemo(
    () =>
      events.filter(
        (event) =>
          (gameFilter === 'all' || event.game === gameFilter) &&
          (typeFilter === 'all' || event.eventType === typeFilter) &&
          (!unverifiedOnly || event.verificationStatus === 'needs_verification'),
      ),
    [events, gameFilter, typeFilter, unverifiedOnly],
  );

  const needsVerification = events.filter(
    (event) => event.verificationStatus === 'needs_verification',
  ).length;

  return (
    <div className="stack">
      <section className="panel">
        <div className="panel__head">
          <div>
            <p className="eyebrow">Campaign events</p>
            <h2>{filtered.length} of {events.length} events</h2>
          </div>
          <button type="button" className="button button--primary" onClick={() => setEditing('new')}>
            Add event
          </button>
        </div>

        <div className="notice">
          <strong>{needsVerification}</strong> of {events.length} seeded events still need their
          source verified. Sources were gathered from web search results rather than by opening
          each page, so treat every row as provisional until checked — see{' '}
          <code>docs/DATA_SOURCES.md</code>.
        </div>

        <div className="filters">
          <label className="filters__field">
            <span className="eyebrow">Game</span>
            <select value={gameFilter} onChange={(e) => setGameFilter(e.target.value as Game | 'all')}>
              <option value="all">All games</option>
              {GAMES.map((game) => (
                <option key={game} value={game}>
                  {GAME_LABELS[game]}
                </option>
              ))}
            </select>
          </label>
          <label className="filters__field">
            <span className="eyebrow">Event type</span>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as EventType | 'all')}
            >
              <option value="all">All types</option>
              {EVENT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {EVENT_TYPE_LABELS[type]}
                </option>
              ))}
            </select>
          </label>
          <label className="filters__check">
            <input
              type="checkbox"
              checked={unverifiedOnly}
              onChange={(e) => setUnverifiedOnly(e.target.checked)}
            />
            Needs verification only
          </label>
        </div>

        <div className="scroll-x">
          <table>
            <thead>
              <tr>
                <th>Game</th>
                <th>Event</th>
                <th>Announced</th>
                <th>Release date then</th>
                <th>Days before</th>
                <th>Source</th>
                <th>Status</th>
                <th>Notes</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {filtered.map((event) => (
                <tr key={event.id}>
                  <td>
                    <span
                      className="legend__swatch"
                      style={{ background: GAME_SERIES_COLOR[event.game], marginRight: '0.4rem' }}
                      aria-hidden="true"
                    />
                    {GAME_LABELS[event.game]}
                  </td>
                  <td>{EVENT_TYPE_LABELS[event.eventType]}</td>
                  <td className="num">{formatDate(event.announcementDate)}</td>
                  <td className="num">
                    {event.releaseDateAtTime
                      ? formatDate(event.releaseDateAtTime)
                      : (event.releaseWindowLabel ?? '—')}
                  </td>
                  <td className="num">{formatDaysBefore(event.daysBeforeRelease)}</td>
                  <td>
                    {event.sourceUrl ? (
                      <a href={event.sourceUrl} target="_blank" rel="noreferrer noopener">
                        {SOURCE_CONFIDENCE_LABELS[event.sourceConfidence].split(' ')[0]}
                      </a>
                    ) : (
                      <span className="muted">none</span>
                    )}
                  </td>
                  <td>
                    {event.verificationStatus === 'needs_verification' ? (
                      <span className="badge badge--warn">Unverified</span>
                    ) : (
                      <span className="badge badge--good">Verified</span>
                    )}
                    {event.laterInvalidatedByDelay && (
                      <>
                        {' '}
                        <span className="badge">Delayed</span>
                      </>
                    )}
                  </td>
                  <td className="small notes-cell">{event.notes}</td>
                  <td>
                    <button
                      type="button"
                      className="button button--ghost small"
                      onClick={() => setEditing(event)}
                    >
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {editing && (
        <EventEditor
          event={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  );
}

function EventEditor({ event, onClose }: { event: CampaignEvent | null; onClose: () => void }) {
  const [draft, setDraft] = useState<CampaignEventDraft>(() =>
    event
      ? {
          game: event.game,
          eventType: event.eventType,
          announcementDate: event.announcementDate,
          releaseDateAtTime: event.releaseDateAtTime,
          ...(event.releaseWindowLabel !== undefined
            ? { releaseWindowLabel: event.releaseWindowLabel }
            : {}),
          sourceUrl: event.sourceUrl,
          sourceConfidence: event.sourceConfidence,
          notes: event.notes,
          verificationStatus: event.verificationStatus,
        }
      : EMPTY_DRAFT,
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const update = <K extends keyof CampaignEventDraft>(key: K, value: CampaignEventDraft[K]) =>
    setDraft((current) => ({ ...current, [key]: value }));

  async function save() {
    const parsed = campaignEventDraftSchema.safeParse(draft);
    if (!parsed.success) {
      setErrors(formatIssues(parsed.error as z.ZodError));
      return;
    }
    setErrors({});
    setSaving(true);
    try {
      if (event) await repository.updateEvent(event.id, parsed.data);
      else await repository.addEvent(parsed.data);
      onClose();
    } catch (cause) {
      setErrors({ _: cause instanceof Error ? cause.message : String(cause) });
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!event) return;
    setSaving(true);
    try {
      await repository.deleteEvent(event.id);
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="panel" aria-labelledby="editor-heading">
      <div className="panel__head">
        <div>
          <p className="eyebrow">{event ? 'Edit event' : 'New event'}</p>
          <h2 id="editor-heading">
            {event ? EVENT_TYPE_LABELS[event.eventType] : 'Add a campaign event'}
          </h2>
        </div>
        <button type="button" className="button button--ghost" onClick={onClose}>
          Cancel
        </button>
      </div>

      {errors._ && <div className="notice">{errors._}</div>}

      <div className="editor-grid">
        <label className="field">
          <span className="field__label">Game</span>
          <select value={draft.game} onChange={(e) => update('game', e.target.value as Game)}>
            {GAMES.map((game) => (
              <option key={game} value={game}>
                {GAME_LABELS[game]}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span className="field__label">Event type</span>
          <select
            value={draft.eventType}
            onChange={(e) => update('eventType', e.target.value as EventType)}
          >
            {EVENT_TYPES.map((type) => (
              <option key={type} value={type}>
                {EVENT_TYPE_LABELS[type]}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span className="field__label">Announcement date</span>
          <input
            type="date"
            value={draft.announcementDate}
            onChange={(e) => update('announcementDate', e.target.value)}
          />
          {errors.announcementDate && <span className="field__error">{errors.announcementDate}</span>}
        </label>

        <label className="field">
          <span className="field__label">Release date applicable then</span>
          <input
            type="date"
            value={draft.releaseDateAtTime ?? ''}
            onChange={(e) => update('releaseDateAtTime', e.target.value || null)}
          />
          <span className="field__hint">
            Leave blank when only a window was public; record the window below.
          </span>
        </label>

        <label className="field">
          <span className="field__label">Release window label</span>
          <input
            type="text"
            placeholder="e.g. Fall 2017"
            value={draft.releaseWindowLabel ?? ''}
            onChange={(e) =>
              setDraft((current) => {
                const next = { ...current };
                if (e.target.value) next.releaseWindowLabel = e.target.value;
                else delete next.releaseWindowLabel;
                return next;
              })
            }
          />
          {errors.releaseWindowLabel && (
            <span className="field__error">{errors.releaseWindowLabel}</span>
          )}
        </label>

        <label className="field">
          <span className="field__label">Source URL</span>
          <input
            type="url"
            placeholder="https://…"
            value={draft.sourceUrl ?? ''}
            onChange={(e) => update('sourceUrl', e.target.value || null)}
          />
          {errors.sourceUrl && <span className="field__error">{errors.sourceUrl}</span>}
        </label>

        <label className="field">
          <span className="field__label">Source confidence</span>
          <select
            value={draft.sourceConfidence}
            onChange={(e) =>
              update('sourceConfidence', e.target.value as CampaignEventDraft['sourceConfidence'])
            }
          >
            {SOURCE_CONFIDENCES.map((confidence) => (
              <option key={confidence} value={confidence}>
                {SOURCE_CONFIDENCE_LABELS[confidence]}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span className="field__label">Verification status</span>
          <select
            value={draft.verificationStatus}
            onChange={(e) =>
              update(
                'verificationStatus',
                e.target.value as CampaignEventDraft['verificationStatus'],
              )
            }
          >
            <option value="needs_verification">Needs verification</option>
            <option value="verified">Verified</option>
          </select>
          {errors.verificationStatus && (
            <span className="field__error">{errors.verificationStatus}</span>
          )}
        </label>
      </div>

      <label className="field">
        <span className="field__label">Notes</span>
        <textarea value={draft.notes} onChange={(e) => update('notes', e.target.value)} />
      </label>

      <div className="button-row">
        <button
          type="button"
          className="button button--primary"
          onClick={() => void save()}
          disabled={saving}
        >
          {saving ? 'Saving…' : 'Save event'}
        </button>
        {event && (
          <button type="button" className="button" onClick={() => void remove()} disabled={saving}>
            Delete
          </button>
        )}
      </div>
    </section>
  );
}

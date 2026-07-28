/**
 * Core domain vocabulary for the GTA VI Campaign Tracker.
 *
 * The central object is a `CampaignEvent`: one dated marketing beat in one game's
 * pre-release campaign, measured against whatever release date was public at the
 * time it happened. That "at the time" framing is what makes the historical data
 * comparable — Rockstar's rhythm is a function of days-before-release, not of
 * absolute calendar dates.
 */

export const GAMES = ['GTA_IV', 'GTA_V', 'RDR', 'RDR2', 'GTA_VI'] as const;
export type Game = (typeof GAMES)[number];

export const GAME_LABELS: Record<Game, string> = {
  GTA_IV: 'GTA IV',
  GTA_V: 'GTA V',
  RDR: 'Red Dead Redemption',
  RDR2: 'Red Dead Redemption 2',
  GTA_VI: 'GTA VI',
};

export const EVENT_TYPES = [
  'reveal_trailer',
  'story_trailer',
  'gameplay_video',
  'screenshot_release',
  'website_update',
  'preorders',
  'editions',
  'preview_event',
  'review_embargo',
  'online_reveal',
  'launch_trailer',
  'delay',
  'earnings_call',
] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export const EVENT_TYPE_LABELS: Record<EventType, string> = {
  reveal_trailer: 'Reveal trailer',
  story_trailer: 'Story trailer',
  gameplay_video: 'Gameplay video',
  screenshot_release: 'Screenshot release',
  website_update: 'Website update',
  preorders: 'Pre-orders',
  editions: 'Editions',
  preview_event: 'Preview event',
  review_embargo: 'Review embargo',
  online_reveal: 'Online reveal',
  launch_trailer: 'Launch trailer',
  delay: 'Delay',
  earnings_call: 'Earnings call / investor statement',
};

/**
 * How much the source behind an event can be trusted. This feeds directly into
 * per-sample model weights, so it is a modelling input, not just metadata.
 */
export const SOURCE_CONFIDENCES = ['official', 'reported', 'community', 'unverified'] as const;
export type SourceConfidence = (typeof SOURCE_CONFIDENCES)[number];

export const SOURCE_CONFIDENCE_LABELS: Record<SourceConfidence, string> = {
  official: 'Official (Rockstar / Take-Two)',
  reported: 'Reported by established outlet',
  community: 'Community-documented',
  unverified: 'Unverified',
};

export const VERIFICATION_STATUSES = ['verified', 'needs_verification'] as const;
export type VerificationStatus = (typeof VERIFICATION_STATUSES)[number];

/** ISO calendar date, `YYYY-MM-DD`. All dates in this app are date-only, UTC-anchored. */
export type IsoDate = string;

export interface CampaignEvent {
  id: string;
  game: Game;
  eventType: EventType;
  /** The date the event happened / was announced. */
  announcementDate: IsoDate;
  /**
   * The release date that was public *at the time of this event*, or null when only
   * a window (e.g. "Fall 2017") had been given. Null here means the event carries no
   * usable days-before-release signal and is excluded from the historical model.
   */
  releaseDateAtTime: IsoDate | null;
  /** Human-readable window when `releaseDateAtTime` is null, e.g. "Fall 2017". */
  releaseWindowLabel?: string;
  /**
   * Derived: `releaseDateAtTime - announcementDate` in whole days. Stored so it is
   * indexable and auditable, but {@link recomputeDaysBeforeRelease} is the only
   * source of truth and validation rejects rows where the two disagree.
   */
  daysBeforeRelease: number | null;
  sourceUrl: string | null;
  sourceConfidence: SourceConfidence;
  notes: string;
  /**
   * Derived: true when a `delay` event for the same game happened *after* this event,
   * meaning the release date this event was measured against later moved. Computed by
   * {@link recomputeDelayInvalidation}; never hand-authored.
   */
  laterInvalidatedByDelay: boolean;
  verificationStatus: VerificationStatus;
  /** True for rows that shipped with the app rather than being user-entered. */
  isSeedData: boolean;
  createdAt: string;
  updatedAt: string;
}

/** A game's release-date history, so the delay chain is first-class queryable data. */
export interface ReleaseRecord {
  game: Game;
  /** Every release date the game has publicly carried, oldest first. */
  announcedDates: { date: IsoDate | null; windowLabel?: string; announcedOn: IsoDate }[];
  /** The date it actually shipped, or null if it has not shipped yet. */
  actualReleaseDate: IsoDate | null;
  /** The date currently being targeted (equals `actualReleaseDate` once shipped). */
  currentReleaseDate: IsoDate | null;
}

// ---------------------------------------------------------------------------
// Predictions
// ---------------------------------------------------------------------------

export const MODEL_IDS = ['historical', 'gtavi_evidence', 'blended'] as const;
export type ModelId = (typeof MODEL_IDS)[number];

export const MODEL_LABELS: Record<ModelId, string> = {
  historical: 'Historical Rockstar model',
  gtavi_evidence: 'GTA VI-only evidence model',
  blended: 'Blended model',
};

/**
 * A credible interval for when an event will happen. Deliberately has no "expected
 * date" field: the app must never present a forecast as a single certain date, so
 * the type makes that unrepresentable rather than merely discouraged.
 */
export interface PredictionBand {
  /** Probability mass contained in this interval, e.g. 0.5 for the 50% band. */
  probability: number;
  /** Interval bounds on the days-before-release axis (start is the larger T-number). */
  startDaysBefore: number;
  endDaysBefore: number;
  /** The same interval as calendar dates against the current target release date. */
  startDate: IsoDate;
  endDate: IsoDate;
}

/** One historical event's influence on a prediction, for the evidence panel. */
export interface EvidenceContribution {
  eventId: string;
  game: Game;
  eventType: EventType;
  announcementDate: IsoDate;
  daysBeforeRelease: number;
  /** Final normalised weight in [0,1]; all contributions for a prediction sum to 1. */
  weight: number;
  weightBreakdown: {
    recency: number;
    confidence: number;
    delayPenalty: number;
  };
  sourceUrl: string | null;
  sourceConfidence: SourceConfidence;
  verificationStatus: VerificationStatus;
  /** Why this event was included, in plain language. */
  rationale: string;
}

export interface Prediction {
  modelId: ModelId;
  /** The GTA VI milestone being forecast. */
  targetEventType: EventType;
  /** Release date the bands are measured against. */
  targetReleaseDate: IsoDate;
  /** 50%, 80% and 95% intervals, narrowest first. */
  bands: PredictionBand[];
  /** Number of supporting observations. Below 3 the UI shows a low-confidence badge. */
  sampleSize: number;
  /** 0-1 self-assessed reliability, penalised for small samples and weak sources. */
  modelConfidence: number;
  contributions: EvidenceContribution[];
  /** Plain-language summary of what drove this prediction. */
  explanation: string;
  /** Anything that should qualify how the number is read. */
  caveats: string[];
}

/** User-adjustable model weights (requirement 6). */
export interface ModelWeights {
  /** Weight on the historical model in the blend, 0-1. `gtaviWeight` is `1 - this`. */
  historicalWeight: number;
  /** Half-life in years for down-weighting older campaigns. Larger = flatter. */
  recencyHalfLifeYears: number;
  /** Multiplier applied to events whose release date later moved, 0-1. */
  delayInvalidationPenalty: number;
  /** Extra probability mass shifted later to reflect residual slip risk, 0-1. */
  delayRisk: number;
  /** Multiplier applied to `needs_verification` events, 0-1. */
  unverifiedPenalty: number;
}

/**
 * Defaults chosen with reasons, not by feel:
 *
 *  - `historicalWeight` 0.55 — a slight lean on measured historical timings over the
 *    GTA VI-only ordering model, which is structurally cruder.
 *  - `recencyHalfLifeYears` 8 — RDR2 (2018) ends up worth roughly twice GTA IV (2008).
 *  - `delayRisk` 0.1 — GTA VI has slipped twice, but no Rockstar campaign in this
 *    dataset has slipped *after* pre-orders opened, and GTA VI's are live with a dated
 *    preload. Residual rather than headline risk.
 */
export const DEFAULT_WEIGHTS: ModelWeights = {
  historicalWeight: 0.55,
  recencyHalfLifeYears: 8,
  delayInvalidationPenalty: 0.6,
  delayRisk: 0.1,
  unverifiedPenalty: 0.5,
};

/**
 * An immutable record of a forecast as it stood at one moment (requirement 8).
 * Snapshots are append-only: the repository exposes no update or delete path, and
 * `integrityHash` lets stored rows be re-verified against their own contents.
 */
export interface PredictionSnapshot {
  id: string;
  createdAt: string;
  modelId: ModelId;
  targetEventType: EventType;
  targetReleaseDate: IsoDate;
  weightsUsed: ModelWeights;
  bands: PredictionBand[];
  contributions: EvidenceContribution[];
  sampleSize: number;
  modelConfidence: number;
  explanation: string;
  caveats: string[];
  /** Id of the snapshot this one replaces, forming a per-milestone version chain. */
  supersedesId: string | null;
  /** SHA-256 over the canonical JSON of this snapshot's forecast content. */
  integrityHash: string;
  /** Optional user-supplied reason for re-forecasting. */
  note: string;
}

/**
 * Runtime validation for everything that enters the database.
 *
 * The refinements here enforce the project's data-integrity rules structurally, so a
 * row that violates them cannot be stored at all:
 *
 *  - an event may not claim to be `verified` without a source URL;
 *  - `unverified` source confidence forces `needs_verification` status;
 *  - stored derived fields must agree with `domain/derive`;
 *  - an event may not be announced after the release date it is measured against.
 */

import { z } from 'zod';
import {
  EVENT_TYPES,
  GAMES,
  MODEL_IDS,
  SOURCE_CONFIDENCES,
  VERIFICATION_STATUSES,
} from './types.ts';
import { daysBetween, isValidIsoDate, recomputeDaysBeforeRelease } from './derive.ts';

export const isoDateSchema = z
  .string()
  .refine(isValidIsoDate, { message: 'Must be a real calendar date in YYYY-MM-DD form' });

/**
 * Zod runs object-level refinements even when a field-level check has already failed,
 * so every cross-field rule below has to tolerate input the field schemas rejected.
 * Without this, typing an impossible date such as `2018-02-31` into the editor throws a
 * RangeError straight out of `safeParse` instead of producing an inline message.
 *
 * These helpers make the cross-field rules no-ops on unparseable dates; the field-level
 * error is what the user needs to see in that case anyway.
 */
function bothDatesUsable(a: string, b: string | null): b is string {
  return isValidIsoDate(a) && b !== null && isValidIsoDate(b);
}

function derivedDaysMatches(event: {
  announcementDate: string;
  releaseDateAtTime: string | null;
  daysBeforeRelease: number | null;
}): boolean {
  if (event.releaseDateAtTime === null) return event.daysBeforeRelease === null;
  if (!bothDatesUsable(event.announcementDate, event.releaseDateAtTime)) return true;
  return event.daysBeforeRelease === recomputeDaysBeforeRelease(event);
}

function announcementNotAfterRelease(event: {
  announcementDate: string;
  releaseDateAtTime: string | null;
}): boolean {
  if (!bothDatesUsable(event.announcementDate, event.releaseDateAtTime)) return true;
  return daysBetween(event.announcementDate, event.releaseDateAtTime) >= 0;
}

export const gameSchema = z.enum(GAMES);
export const eventTypeSchema = z.enum(EVENT_TYPES);
export const sourceConfidenceSchema = z.enum(SOURCE_CONFIDENCES);
export const verificationStatusSchema = z.enum(VERIFICATION_STATUSES);

const httpUrlSchema = z
  .url({ message: 'Source must be a URL' })
  .refine((value) => value.startsWith('http://') || value.startsWith('https://'), {
    message: 'Source URL must be http(s)',
  });

const campaignEventShape = z.object({
  id: z.string().min(1),
  game: gameSchema,
  eventType: eventTypeSchema,
  announcementDate: isoDateSchema,
  releaseDateAtTime: isoDateSchema.nullable(),
  releaseWindowLabel: z.string().optional(),
  daysBeforeRelease: z.number().int().nullable(),
  sourceUrl: httpUrlSchema.nullable(),
  sourceConfidence: sourceConfidenceSchema,
  notes: z.string(),
  laterInvalidatedByDelay: z.boolean(),
  verificationStatus: verificationStatusSchema,
  isSeedData: z.boolean(),
  createdAt: z.string().min(1),
  updatedAt: z.string().min(1),
});

export const campaignEventSchema = campaignEventShape
  .refine((event) => event.sourceUrl !== null || event.verificationStatus === 'needs_verification', {
    message: 'An event with no source URL must be marked as needing verification',
    path: ['verificationStatus'],
  })
  .refine(
    (event) =>
      event.sourceConfidence !== 'unverified' || event.verificationStatus === 'needs_verification',
    {
      message: 'An event with unverified source confidence must be marked as needing verification',
      path: ['verificationStatus'],
    },
  )
  .refine(derivedDaysMatches, {
    message: 'daysBeforeRelease disagrees with announcementDate and releaseDateAtTime',
    path: ['daysBeforeRelease'],
  })
  .refine(announcementNotAfterRelease, {
    message: 'An event cannot be announced after the release date it was measured against',
    path: ['announcementDate'],
  })
  .refine((event) => event.releaseDateAtTime !== null || event.releaseWindowLabel !== undefined, {
    message: 'An event with no exact release date must record the window that was public instead',
    path: ['releaseWindowLabel'],
  });

/**
 * Shape accepted from the event editor. Derived fields, ids and timestamps are filled
 * in by the repository rather than supplied by the user.
 */
export const campaignEventDraftSchema = campaignEventShape
  .omit({
    id: true,
    daysBeforeRelease: true,
    laterInvalidatedByDelay: true,
    isSeedData: true,
    createdAt: true,
    updatedAt: true,
  })
  .refine((event) => event.sourceUrl !== null || event.verificationStatus === 'needs_verification', {
    message: 'An event with no source URL must be marked as needing verification',
    path: ['verificationStatus'],
  })
  .refine(
    (event) =>
      event.sourceConfidence !== 'unverified' || event.verificationStatus === 'needs_verification',
    {
      message: 'An event with unverified source confidence must be marked as needing verification',
      path: ['verificationStatus'],
    },
  )
  .refine(announcementNotAfterRelease, {
    message: 'An event cannot be announced after the release date it was measured against',
    path: ['announcementDate'],
  })
  .refine((event) => event.releaseDateAtTime !== null || event.releaseWindowLabel !== undefined, {
    message: 'An event with no exact release date must record the window that was public instead',
    path: ['releaseWindowLabel'],
  });

export type CampaignEventDraft = z.infer<typeof campaignEventDraftSchema>;

export const modelWeightsSchema = z.object({
  historicalWeight: z.number().min(0).max(1),
  recencyHalfLifeYears: z.number().min(0.5).max(50),
  delayInvalidationPenalty: z.number().min(0).max(1),
  delayRisk: z.number().min(0).max(1),
  unverifiedPenalty: z.number().min(0).max(1),
});

export const predictionBandSchema = z.object({
  probability: z.number().min(0).max(1),
  startDaysBefore: z.number(),
  endDaysBefore: z.number(),
  startDate: isoDateSchema,
  endDate: isoDateSchema,
});

export const evidenceContributionSchema = z.object({
  eventId: z.string(),
  game: gameSchema,
  eventType: eventTypeSchema,
  announcementDate: isoDateSchema,
  daysBeforeRelease: z.number(),
  weight: z.number().min(0).max(1),
  weightBreakdown: z.object({
    recency: z.number(),
    confidence: z.number(),
    delayPenalty: z.number(),
  }),
  sourceUrl: z.string().nullable(),
  sourceConfidence: sourceConfidenceSchema,
  verificationStatus: verificationStatusSchema,
  rationale: z.string(),
});

export const predictionSnapshotSchema = z.object({
  id: z.string().min(1),
  createdAt: z.string().min(1),
  modelId: z.enum(MODEL_IDS),
  targetEventType: eventTypeSchema,
  targetReleaseDate: isoDateSchema,
  weightsUsed: modelWeightsSchema,
  bands: z.array(predictionBandSchema).min(1),
  contributions: z.array(evidenceContributionSchema),
  sampleSize: z.number().int().min(0),
  modelConfidence: z.number().min(0).max(1),
  explanation: z.string(),
  caveats: z.array(z.string()),
  supersedesId: z.string().nullable(),
  integrityHash: z.string().min(1),
  note: z.string(),
});

export const releaseRecordSchema = z.object({
  game: gameSchema,
  announcedDates: z.array(
    z.object({
      date: isoDateSchema.nullable(),
      windowLabel: z.string().optional(),
      announcedOn: isoDateSchema,
    }),
  ),
  actualReleaseDate: isoDateSchema.nullable(),
  currentReleaseDate: isoDateSchema.nullable(),
});

/** Flattens a ZodError into `field -> message` for inline form display. */
export function formatIssues(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join('.') || '_';
    out[key] ??= issue.message;
  }
  return out;
}

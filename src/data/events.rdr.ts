/**
 * SAMPLE DATA — Red Dead Redemption campaign (released 18 May 2010).
 *
 * Deliberately the sparsest campaign in the seed. Red Dead Redemption's 2009-10
 * marketing beats are poorly indexed, and one significant event is knowingly missing:
 * the April 2010 → May 2010 slip. That delay is well attested (Take-Two disclosed it on
 * a quarterly earnings call) but no source giving its exact date could be reached, and
 * an event's announcement date is not something to guess at. It is therefore absent
 * rather than approximated — see docs/DATA_SOURCES.md, "Known gaps".
 *
 * The practical consequence is that RDR contributes little to the models. That is the
 * honest outcome, and the sample-size badges in the UI make it visible.
 */

import type { SeedEvent } from './types.ts';

export const RDR_EVENTS: SeedEvent[] = [
  {
    id: 'seed_rdr_reveal_trailer',
    game: 'RDR',
    eventType: 'reveal_trailer',
    announcementDate: '2009-02-03',
    releaseDateAtTime: null,
    releaseWindowLabel: 'No window announced',
    sourceUrl: 'https://reddead.fandom.com/wiki/Red_Dead_Redemption',
    sourceConfidence: 'community',
    notes:
      'Rockstar announced the first official trailer. NEEDS VERIFICATION — sources describe 3 February 2009 as the announcement; whether the trailer itself published the same day is unconfirmed.',
    verificationStatus: 'needs_verification',
  },
  {
    id: 'seed_rdr_delay_fiscal_2010',
    game: 'RDR',
    eventType: 'delay',
    announcementDate: '2009-05-26',
    releaseDateAtTime: null,
    releaseWindowLabel: 'Take-Two fiscal 2010 (Nov 2009 – Oct 2010)',
    sourceUrl: 'https://www.engadget.com/2009-05-26-mafia-ii-and-red-dead-redemption-delayed-to-fiscal-2010',
    sourceConfidence: 'reported',
    notes:
      'Take-Two pushed Red Dead Redemption (alongside Mafia II) into fiscal 2010 for additional development time. A window, not a date.',
    verificationStatus: 'verified',
  },
  {
    id: 'seed_rdr_marston_trailer',
    game: 'RDR',
    eventType: 'story_trailer',
    announcementDate: '2009-12-01',
    releaseDateAtTime: null,
    releaseWindowLabel: 'April 2010',
    sourceUrl:
      'https://www.rockstargames.com/newswire/article/75o94113a84758/official-red-dead-redemption-trailer-coming-december-1st-my-name.html',
    sourceConfidence: 'official',
    notes:
      'The "My Name Is John Marston" trailer, announced on the Newswire for Tuesday 1 December 2009 and carrying an April 2010 window.',
    verificationStatus: 'verified',
  },
];

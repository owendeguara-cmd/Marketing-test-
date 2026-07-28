/**
 * SAMPLE DATA — Red Dead Redemption 2 campaign (released 26 October 2018).
 *
 * The most useful historical campaign for GTA VI: it is the most recent, the most
 * completely sourced, and it is the closest structural analogue — a long tease, two
 * delays, then a dense final six months. Its late-phase beats (gameplay video T-78,
 * previews T-35, gameplay part 2 T-25, launch trailer T-8, reviews T-1) carry most of
 * the weight in the historical model under default settings.
 */

import type { SeedEvent } from './types.ts';

const RDR2_RELEASE = '2018-10-26';

export const RDR2_EVENTS: SeedEvent[] = [
  {
    id: 'seed_rdr2_teaser',
    game: 'RDR2',
    eventType: 'website_update',
    announcementDate: '2016-10-17',
    releaseDateAtTime: null,
    releaseWindowLabel: 'No window announced',
    sourceUrl: 'https://techcrunch.com/2016/10/17/rockstar-teases-red-dead-redemption-follow-up',
    sourceConfidence: 'reported',
    notes:
      'Rockstar teased the game with artwork before formally announcing it — the same two-step tease-then-announce pattern used for GTA VI.',
    verificationStatus: 'verified',
  },
  {
    id: 'seed_rdr2_announcement',
    game: 'RDR2',
    eventType: 'website_update',
    announcementDate: '2016-10-18',
    releaseDateAtTime: null,
    releaseWindowLabel: 'Fall 2017',
    sourceUrl: 'https://techcrunch.com/2016/10/18/red-dead-redemption-2-confirmed-for-fall-2017',
    sourceConfidence: 'reported',
    notes:
      'Formal announcement with a Fall 2017 window and a trailer promised for 20 October. The window ultimately slipped by a full year.',
    verificationStatus: 'verified',
  },
  {
    id: 'seed_rdr2_reveal_trailer',
    game: 'RDR2',
    eventType: 'reveal_trailer',
    announcementDate: '2016-10-20',
    releaseDateAtTime: null,
    releaseWindowLabel: 'Fall 2017',
    sourceUrl: 'https://reddead.fandom.com/wiki/Red_Dead_Redemption_2',
    sourceConfidence: 'community',
    notes: 'Trailer 1, two days after the formal announcement.',
    verificationStatus: 'needs_verification',
  },
  {
    id: 'seed_rdr2_delay_1',
    game: 'RDR2',
    eventType: 'delay',
    announcementDate: '2017-05-22',
    releaseDateAtTime: null,
    releaseWindowLabel: 'Spring 2018',
    sourceUrl: 'https://feeds.bbci.co.uk/news/newsbeat-40043731',
    sourceConfidence: 'reported',
    notes: 'First delay: Fall 2017 → Spring 2018. Still a window rather than a date.',
    verificationStatus: 'verified',
  },
  {
    id: 'seed_rdr2_trailer_2',
    game: 'RDR2',
    eventType: 'story_trailer',
    announcementDate: '2017-09-28',
    releaseDateAtTime: null,
    releaseWindowLabel: 'Spring 2018',
    sourceUrl: 'https://www.gtabase.com/red-dead-redemption-2/videos/',
    sourceConfidence: 'community',
    notes: 'Trailer 2, released against the Spring 2018 window.',
    verificationStatus: 'needs_verification',
  },
  {
    id: 'seed_rdr2_delay_2',
    game: 'RDR2',
    eventType: 'delay',
    announcementDate: '2018-02-01',
    releaseDateAtTime: RDR2_RELEASE,
    sourceUrl:
      'https://www.rockstargames.com/newswire/article/75o941131a48o4/Red-Dead-Redemption-2-Is-Coming-October-26th-2018',
    sourceConfidence: 'official',
    notes:
      'Second delay, and the first firm date: Spring 2018 → 26 October 2018, with an apology citing the need for extra polish. Structurally the same move as GTA VI\'s November 2025 announcement.',
    verificationStatus: 'verified',
  },
  {
    id: 'seed_rdr2_trailer_3',
    game: 'RDR2',
    eventType: 'story_trailer',
    announcementDate: '2018-05-02',
    releaseDateAtTime: RDR2_RELEASE,
    sourceUrl: 'https://www.gtabase.com/red-dead-redemption-2/videos/',
    sourceConfidence: 'community',
    notes: 'Trailer 3, published at 11:00 Eastern — the first trailer against a fixed release date.',
    verificationStatus: 'needs_verification',
  },
  {
    id: 'seed_rdr2_preorders',
    game: 'RDR2',
    eventType: 'preorders',
    announcementDate: '2018-06-04',
    releaseDateAtTime: RDR2_RELEASE,
    sourceUrl:
      'https://www.pushsquare.com/news/2018/06/rockstar_details_red_dead_redemption_2_special_editions_and_pre-order_bonuses',
    sourceConfidence: 'reported',
    notes: 'Pre-orders opened with War Horse and Outlaw Survival Kit bonuses across all editions.',
    verificationStatus: 'verified',
  },
  {
    id: 'seed_rdr2_editions',
    game: 'RDR2',
    eventType: 'editions',
    announcementDate: '2018-06-04',
    releaseDateAtTime: RDR2_RELEASE,
    sourceUrl:
      'https://www.pushsquare.com/news/2018/06/rockstar_details_red_dead_redemption_2_special_editions_and_pre-order_bonuses',
    sourceConfidence: 'reported',
    notes:
      'Standard, Special and Ultimate editions detailed the same day pre-orders opened — the same bundling GTA VI used in June 2026.',
    verificationStatus: 'verified',
  },
  {
    id: 'seed_rdr2_gameplay_video',
    game: 'RDR2',
    eventType: 'gameplay_video',
    announcementDate: '2018-08-09',
    releaseDateAtTime: RDR2_RELEASE,
    sourceUrl:
      'https://www.rockstargames.com/newswire/article/1748koo9o1258k/Watch-the-Red-Dead-Redemption-2-Official-Gameplay-Video',
    sourceConfidence: 'official',
    notes:
      'The Official Gameplay Video, captured entirely in-game in 4K. At T-78 this is the single most load-bearing sample for the GTA VI gameplay-video forecast.',
    verificationStatus: 'verified',
  },
  {
    id: 'seed_rdr2_collectibles_update',
    game: 'RDR2',
    eventType: 'website_update',
    announcementDate: '2018-08-31',
    releaseDateAtTime: RDR2_RELEASE,
    sourceUrl: 'https://www.ireddead.com/reddeadredemption2/launch-timeline/',
    sourceConfidence: 'community',
    notes: 'Rockstar revealed collectible editions and related merchandise details.',
    verificationStatus: 'needs_verification',
  },
  {
    id: 'seed_rdr2_preview_event',
    game: 'RDR2',
    eventType: 'preview_event',
    announcementDate: '2018-09-21',
    releaseDateAtTime: RDR2_RELEASE,
    sourceUrl:
      'https://www.rockstargames.com/newswire/article/9k1248838o9888/Red-Dead-Redemption-2-Extended-Previews',
    sourceConfidence: 'official',
    notes:
      'First hands-on previews from select outlets worldwide. NEEDS VERIFICATION — 21 September comes from a secondary timeline summary; the linked Newswire post should be checked for the exact date.',
    verificationStatus: 'needs_verification',
  },
  {
    id: 'seed_rdr2_gameplay_video_2',
    game: 'RDR2',
    eventType: 'gameplay_video',
    announcementDate: '2018-10-01',
    releaseDateAtTime: RDR2_RELEASE,
    sourceUrl: 'https://news.xbox.com/en-us/2018/10/01/red-dead-redemption-2-gameplay-video-part-2/',
    sourceConfidence: 'official',
    notes:
      'Official Gameplay Video Part 2, covering robberies, rival gangs, lawmen and the expanded Dead Eye system. Shows Rockstar will run a second gameplay beat close to launch.',
    verificationStatus: 'verified',
  },
  {
    id: 'seed_rdr2_launch_trailer',
    game: 'RDR2',
    eventType: 'launch_trailer',
    announcementDate: '2018-10-18',
    releaseDateAtTime: RDR2_RELEASE,
    sourceUrl: 'https://blog.playstation.com/2018/10/18/red-dead-redemption-2-launch-trailer-now-available/',
    sourceConfidence: 'official',
    notes: 'Launch trailer, published at 10:00 Eastern, eight days before release.',
    verificationStatus: 'verified',
  },
  {
    id: 'seed_rdr2_review_embargo',
    game: 'RDR2',
    eventType: 'review_embargo',
    announcementDate: '2018-10-25',
    releaseDateAtTime: RDR2_RELEASE,
    sourceUrl:
      'https://mp1st.com/news/red-dead-redemption-2-review-embargo-lifts-october-25-whats-score-prediction',
    sourceConfidence: 'reported',
    notes: 'Review embargo lifted at 04:00 Pacific on 25 October, one day before release.',
    verificationStatus: 'verified',
  },
];

/**
 * SAMPLE DATA — release-date history per game.
 *
 * The delay chain is first-class data rather than something inferred at render time,
 * so the "announced release date over time" chart and the residual-delay-risk input to
 * the models both read from the same place.
 */

import type { ReleaseRecord } from '../domain/types.ts';

export const RELEASES: ReleaseRecord[] = [
  {
    game: 'GTA_IV',
    announcedDates: [
      { date: '2007-10-16', announcedOn: '2007-03-29' },
      { date: null, windowLabel: 'Take-Two fiscal Q2 2008', announcedOn: '2007-08-02' },
      { date: '2008-04-29', announcedOn: '2008-01-24' },
    ],
    actualReleaseDate: '2008-04-29',
    currentReleaseDate: '2008-04-29',
  },
  {
    game: 'GTA_V',
    announcedDates: [
      { date: null, windowLabel: 'Spring 2013', announcedOn: '2012-10-30' },
      { date: '2013-09-17', announcedOn: '2013-01-31' },
    ],
    actualReleaseDate: '2013-09-17',
    currentReleaseDate: '2013-09-17',
  },
  {
    game: 'RDR',
    announcedDates: [
      { date: null, windowLabel: 'Take-Two fiscal 2010', announcedOn: '2009-05-26' },
      { date: null, windowLabel: 'April 2010', announcedOn: '2009-12-01' },
    ],
    actualReleaseDate: '2010-05-18',
    currentReleaseDate: '2010-05-18',
  },
  {
    game: 'RDR2',
    announcedDates: [
      { date: null, windowLabel: 'Fall 2017', announcedOn: '2016-10-18' },
      { date: null, windowLabel: 'Spring 2018', announcedOn: '2017-05-22' },
      { date: '2018-10-26', announcedOn: '2018-02-01' },
    ],
    actualReleaseDate: '2018-10-26',
    currentReleaseDate: '2018-10-26',
  },
  {
    game: 'GTA_VI',
    announcedDates: [
      { date: null, windowLabel: '2025', announcedOn: '2023-12-04' },
      { date: '2026-05-26', announcedOn: '2025-05-02' },
      { date: '2026-11-19', announcedOn: '2025-11-06' },
    ],
    actualReleaseDate: null,
    currentReleaseDate: '2026-11-19',
  },
];

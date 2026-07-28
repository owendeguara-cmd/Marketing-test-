# Data sources

Every event shipped in the seed, with its source and verification status.

**46 events. 25 verified, 21 needing verification.**

---

## How this data was gathered, and why most of it is provisional

Read this before trusting any number in the app.

The seed was compiled inside a sandbox whose outbound proxy allowlists only package
registries. **Source pages could not be opened.** Direct fetches of `wikipedia.org`,
`rockstargames.com` and the fan-run launch timelines all returned `403` at the proxy,
not from the sites themselves. Dates and URLs therefore come from **web-search result
summaries**, not from reading each page.

That matters in a specific way: a search summary can state a fact correctly while the
URL sitting next to it in the result list is a different page that does not contain that
fact. Every URL below was chosen because its title and topic match the claim it is
attached to, but **no URL here has been confirmed to contain the claim it supports**.

So the rules applied were:

| Status | Meaning |
|---|---|
| `verified` | The search summary stated the fact explicitly *and* the URL is topically specific to it — often with the date in the URL path (e.g. `blog.playstation.com/2018/10/18/...`). Still worth spot-checking. |
| `needs_verification` | Anything weaker: the URL is a wiki or aggregated fan timeline, sources disagreed, the date came from general knowledge rather than the search result, or there is no source at all. |

Source confidence is a separate axis and feeds the model weights directly:

| Confidence | Weight factor | Used for |
|---|---|---|
| `official` | 1.00 | Rockstar Newswire, PlayStation Blog, Xbox Wire |
| `reported` | 0.85 | Variety, Kotaku, TechCrunch, BBC, Forbes, GameSpot, Push Square |
| `community` | 0.60 | Fandom wikis, GTABase, iReadDead, gta4.net |
| `unverified` | 0.30 | No source found |

**Nothing here is invented.** Where a date could not be sourced, the row either carries
`sourceUrl: null` with `unverified` confidence and a note saying exactly what to check,
or the event is omitted entirely (see *Known gaps*). No URL was fabricated, and no quote
is reproduced verbatim — investor commentary is paraphrased, because the transcripts
could not be reached.

To verify a row: open its source, confirm the date, then set its status to `verified`
in the Events tab. The header count and every affected forecast update immediately.

---

## GTA IV — released 29 April 2008

The thinnest campaign. 2007-08 coverage is poorly indexed today, and beats that
certainly happened (screenshots, preview events, pre-orders, editions) are **absent
rather than guessed at**.

| Beat | Date | Release then | T− | Confidence | Status | Source |
|---|---|---|---|---|---|---|
| Reveal trailer | 2007-03-29 | 2007-10-16 | 201 | community | needs check | [GTA Wiki](https://gta.fandom.com/wiki/Grand_Theft_Auto_IV/Trailers) |
| Story trailer | 2007-06-28 | 2007-10-16 | 110 | community | needs check | [GTA Wiki](https://gta.fandom.com/wiki/Grand_Theft_Auto_IV/Trailers) |
| Delay | 2007-08-02 | *fiscal Q2 2008* | — | community | needs check | [gta4.net](https://www.gta4.net/overview/) |
| Story trailer | 2007-12-06 | *fiscal Q2 2008* | — | community | needs check | [GTA Wiki](https://gta.fandom.com/wiki/Grand_Theft_Auto_IV/Trailers) |
| Website update (date confirmed) | 2008-01-24 | 2008-04-29 | 96 | community | needs check | [gta4.net](https://www.gta4.net/overview/) |
| Launch trailer | 2008-03-27 | 2008-04-29 | 33 | community | needs check | [GTA Wiki](https://gta.fandom.com/wiki/Grand_Theft_Auto_IV/Trailers) |
| Review embargo | 2008-04-28 | 2008-04-29 | 1 | **unverified** | **no source** | — |

## GTA V — released 17 September 2013

| Beat | Date | Release then | T− | Confidence | Status | Source |
|---|---|---|---|---|---|---|
| Announcement | 2011-10-25 | *none* | — | reported | verified | [GameSpot](https://www.gamespot.com/articles/with-gta-6s-release-approaching-lets-look-back-at-how-rockstar-revealed-gta-5/1100-6514509/) |
| Reveal trailer | 2011-11-02 | *none* | — | reported | verified | [GameSpot](https://www.gamespot.com/articles/with-gta-6s-release-approaching-lets-look-back-at-how-rockstar-revealed-gta-5/1100-6514509/) |
| Spring 2013 window | 2012-10-30 | *Spring 2013* | — | community | needs check | [GTA Wiki](https://gta.fandom.com/wiki/Grand_Theft_Auto_V) |
| Story trailer 2 | 2012-11-14 | *Spring 2013* | — | community | needs check | [GTA Wiki](https://gta.fandom.com/wiki/Grand_Theft_Auto_V/Trailers) |
| Delay | 2013-01-31 | 2013-09-17 | 229 | community | needs check | [GTA Wiki](https://gta.fandom.com/wiki/Grand_Theft_Auto_V) |
| Story trailer (M/F/T) | 2013-04-30 | 2013-09-17 | 140 | community | needs check | [GTA Wiki](https://gta.fandom.com/wiki/Grand_Theft_Auto_V/Trailers) |
| Editions | 2013-05-23 | 2013-09-17 | 117 | official | verified | [PlayStation Blog](https://blog.playstation.com/2013/05/23/announcing-the-grand-theft-auto-v-special-edition-and-collectors-edition-available-for-pre-order-starting-today/) |
| Pre-orders | 2013-05-23 | 2013-09-17 | 117 | official | verified | [PlayStation Blog](https://blog.playstation.com/2013/05/23/announcing-the-grand-theft-auto-v-special-edition-and-collectors-edition-available-for-pre-order-starting-today/) |
| **Gameplay video** | 2013-07-09 | 2013-09-17 | **70** | reported | verified | [AOL](https://www.aol.com/news/2013-07-09-gta-v-debut-gameplay-trailer-released.html) |
| Online reveal | 2013-08-15 | 2013-09-17 | 33 | reported | verified | [Kotaku](https://kotaku.com/how-rockstar-hyped-people-up-for-gta-v-over-a-decade-ago-2000665773) |
| Launch trailer | 2013-08-29 | 2013-09-17 | 19 | reported | verified | [Kotaku](https://kotaku.com/how-rockstar-hyped-people-up-for-gta-v-over-a-decade-ago-2000665773) |
| Review embargo | 2013-09-16 | 2013-09-17 | 1 | **unverified** | **no source** | — |

## Red Dead Redemption — released 18 May 2010

Only three events. See *Known gaps* for why.

| Beat | Date | Release then | T− | Confidence | Status | Source |
|---|---|---|---|---|---|---|
| Reveal trailer | 2009-02-03 | *none* | — | community | needs check | [Red Dead Wiki](https://reddead.fandom.com/wiki/Red_Dead_Redemption) |
| Delay (to fiscal 2010) | 2009-05-26 | *fiscal 2010* | — | reported | verified | [Engadget](https://www.engadget.com/2009-05-26-mafia-ii-and-red-dead-redemption-delayed-to-fiscal-2010) |
| Story trailer | 2009-12-01 | *April 2010* | — | official | verified | [Rockstar Newswire](https://www.rockstargames.com/newswire/article/75o94113a84758/official-red-dead-redemption-trailer-coming-december-1st-my-name.html) |

## Red Dead Redemption 2 — released 26 October 2018

The best-documented campaign and the heaviest contributor to the historical model.

| Beat | Date | Release then | T− | Confidence | Status | Source |
|---|---|---|---|---|---|---|
| Teaser | 2016-10-17 | *none* | — | reported | verified | [TechCrunch](https://techcrunch.com/2016/10/17/rockstar-teases-red-dead-redemption-follow-up) |
| Announcement | 2016-10-18 | *Fall 2017* | — | reported | verified | [TechCrunch](https://techcrunch.com/2016/10/18/red-dead-redemption-2-confirmed-for-fall-2017) |
| Reveal trailer | 2016-10-20 | *Fall 2017* | — | community | needs check | [Red Dead Wiki](https://reddead.fandom.com/wiki/Red_Dead_Redemption_2) |
| Delay 1 | 2017-05-22 | *Spring 2018* | — | reported | verified | [BBC](https://feeds.bbci.co.uk/news/newsbeat-40043731) |
| Story trailer 2 | 2017-09-28 | *Spring 2018* | — | community | needs check | [GTABase](https://www.gtabase.com/red-dead-redemption-2/videos/) |
| Delay 2 | 2018-02-01 | 2018-10-26 | 267 | official | verified | [Rockstar Newswire](https://www.rockstargames.com/newswire/article/75o941131a48o4/Red-Dead-Redemption-2-Is-Coming-October-26th-2018) |
| Story trailer 3 | 2018-05-02 | 2018-10-26 | 177 | community | needs check | [GTABase](https://www.gtabase.com/red-dead-redemption-2/videos/) |
| Pre-orders | 2018-06-04 | 2018-10-26 | 144 | reported | verified | [Push Square](https://www.pushsquare.com/news/2018/06/rockstar_details_red_dead_redemption_2_special_editions_and_pre-order_bonuses) |
| Editions | 2018-06-04 | 2018-10-26 | 144 | reported | verified | [Push Square](https://www.pushsquare.com/news/2018/06/rockstar_details_red_dead_redemption_2_special_editions_and_pre-order_bonuses) |
| **Gameplay video** | 2018-08-09 | 2018-10-26 | **78** | official | verified | [Rockstar Newswire](https://www.rockstargames.com/newswire/article/1748koo9o1258k/Watch-the-Red-Dead-Redemption-2-Official-Gameplay-Video) |
| Website update | 2018-08-31 | 2018-10-26 | 56 | community | needs check | [iReadDead](https://www.ireddead.com/reddeadredemption2/launch-timeline/) |
| Preview event | 2018-09-21 | 2018-10-26 | 35 | official | **needs check** | [Rockstar Newswire](https://www.rockstargames.com/newswire/article/9k1248838o9888/Red-Dead-Redemption-2-Extended-Previews) |
| Gameplay video 2 | 2018-10-01 | 2018-10-26 | 25 | official | verified | [Xbox Wire](https://news.xbox.com/en-us/2018/10/01/red-dead-redemption-2-gameplay-video-part-2/) |
| Launch trailer | 2018-10-18 | 2018-10-26 | 8 | official | verified | [PlayStation Blog](https://blog.playstation.com/2018/10/18/red-dead-redemption-2-launch-trailer-now-available/) |
| Review embargo | 2018-10-25 | 2018-10-26 | 1 | reported | verified | [MP1st](https://mp1st.com/news/red-dead-redemption-2-review-embargo-lifts-october-25-whats-score-prediction) |

## GTA VI — targeting 19 November 2026

| Beat | Date | Release then | T− | Confidence | Status | Source |
|---|---|---|---|---|---|---|
| Reveal trailer | 2023-12-04 | *2025* | — | reported | verified | [GamingBible](https://www.gamingbible.com/news/gta-6-reveal-and-delay-timeline-charts-the-course-to-pre-orders-232520-20260519) |
| Delay 1 | 2025-05-02 | 2026-05-26 | 389 | reported | verified | [GamingBible](https://www.gamingbible.com/news/gta-6-reveal-and-delay-timeline-charts-the-course-to-pre-orders-232520-20260519) |
| Story trailer 2 | 2025-05-06 | 2026-05-26 | 385 | reported | verified | [AOL](https://www.aol.com/surprise-gta-6-trailer-drops-142857949.html) |
| Delay 2 | 2025-11-06 | 2026-11-19 | 378 | official | verified | [Rockstar Newswire](https://www.rockstargames.com/newswire/article/ak3ak31a49a221/grand-theft-auto-vi-is-now-set-to-launch-november-19-2026) |
| Earnings call | 2026-02-03 | 2026-11-19 | 289 | reported | **needs check** | [HappyGamer](https://happygamer.com/gta-6-launch-marketing-summer-2026-take-two-earnings-call-154240/) |
| Earnings call | 2026-05-21 | 2026-11-19 | 182 | reported | **needs check** | [GTABoom](https://www.gtaboom.com/take-two-just-set-their-earnings-call-date-8af6) |
| Cover art / pre-order date | 2026-06-18 | 2026-11-19 | 154 | official | **needs check** | [Rockstar Newswire](https://www.rockstargames.com/newswire/article/5171972o3ak5oa/pre-order-grand-theft-auto-vi-on-june-25) |
| Editions & pricing | 2026-06-24 | 2026-11-19 | 148 | reported | verified | [Forbes](https://www.forbes.com/sites/paultassi/2026/06/24/rockstar-reveals-gta-6s-price-is-80-confirms-preorder-time-bonuses/) |
| **Pre-orders** | 2026-06-25 | 2026-11-19 | **147** | official | verified | [Rockstar Newswire](https://www.rockstargames.com/newswire/article/5171972o3ak5oa/pre-order-grand-theft-auto-vi-on-june-25) |

---

## Known gaps

Things deliberately left out rather than approximated.

1. **Red Dead Redemption's April → May 2010 delay is missing.** It certainly happened —
   Take-Two disclosed the shift from 27 April to 18 May 2010 on a quarterly earnings
   call, and [Kotaku covered it](https://kotaku.com/red-dead-redemption-delayed-to-may-5484993) —
   but no reachable source gave the announcement date, and `announcementDate` is
   mandatory. Guessing it would have silently changed which RDR events count as
   delay-invalidated. **Consequence:** RDR contributes almost nothing to the models, and
   its events are not marked as invalidated even though some should be.

2. **GTA VI cover-art date is contested.** Sources disagree on whether the Newswire post
   announcing the 25 June pre-order date went up on **17 or 18 June 2026**. 18 June is
   seeded and flagged.

3. **Review-embargo dates for GTA IV and GTA V are unsourced placeholders.** Both are
   seeded at T-1 from the general recollection that reviews landed the day before
   launch. Neither has a source. Since RDR2's embargo *is* confirmed at T-1, the
   review-embargo forecast is not badly served — but two of its three samples are
   guesses, and setting the unverified-weight slider to 0% is the honest way to see what
   the forecast looks like without them.

4. **No screenshot-release events for any campaign.** Rockstar has run screenshot drops
   in every campaign, but individual dates were not sourceable. The category exists and
   the model will use it as soon as rows are added.

5. **GTA IV pre-orders, editions and preview events are absent.** They happened; the
   dates were not reachable.

6. **Red Dead Online's reveal is absent** for the same reason, which is why the GTA VI
   online-reveal forecast rests on a single observation (GTA V at T-33).

---

## Verifying a row

1. Open the source link and confirm the date.
2. In the app's **Events** tab, filter to *Needs verification only*.
3. Edit the row: correct the date if needed, set the source URL, raise the confidence,
   and switch the status to `verified`.
4. The header count, model weights and every affected forecast update immediately.

Validation will refuse to store a row marked `verified` that has no source URL, or one
whose confidence is still `unverified`.

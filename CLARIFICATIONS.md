# Clarifications

Every judgement call made about ISORA's published results: what is verified,
what is inferred, and what is a question for ISORA. [`SOURCES.md`](SOURCES.md)
lists every captured file and points here for the ones not published.

## 1. The 2025 series table is gone

ISORA's 2025 results page links the season's overall table and its by-class
table at `images/2025/Results/OverallIRC/`. Both return 404 (checked
2026-11-10). The Wayback Machine holds one copy of the overall table, taken
13 May 2025 after 7 of the season's 16 races, and none of the by-class table.

**Decision.** The 2025 season series is not archived. A table from seven races
in is not the season's result, and a place read from it would be wrong for most
boats. The 2025 coastal series and the Royal Dee championship are complete and
are archived.

**Question for ISORA.** Can the final 2025 tables be re-published, or the
Sailwave file supplied? ISORA's podium page gives the top three (Pata Negra,
Aurelia, Mojito).

## 2. 2010, and the club team tables

ISORA's 2010 results are one PDF, printed from a spreadsheet and headed
"ISORA Series Points Table - Provisional Results - Best 5 Races". It gives
each boat's place in class and overall for ten races, and no times. It is
captured (`images/2010/SeriesTable2010.pdf`) and **not published**: it is not a
results page a parser can read, so publishing it means transcribing it, as
`irish-sailing-archive` does for a photographed table. That is not done yet.

The club team results (2016 as a PDF, 2016 and 2018 as articles on ISORA's
website) are a team prize worked out from the series table, not a table of
boats. Not published.

ISORA's results pages start at 2010. Nothing earlier is linked.

## 3. Per-race pages are not published a second time

From 2015 to 2018, and in 2021 and 2023, ISORA linked a page per race as well
as the season tables. The season tables carry every race in full — start,
finish, elapsed and corrected times, and points — so the per-race pages are
captured and not published.

`pnpm coverage` compares the two. Of the 120 race tables on per-race pages:

- 61 are the same as a race table on a season page, boat for boat and
  corrected time for corrected time;
- 9 are the same result for fewer boats — one fleet of the race;
- 29 differ in a few boats. The per-race page is the result as first
  published, and the season table has it as later corrected: a boat added, a
  rating changed, a retirement recorded;
- 21 match nothing, and are §5.

**Decision.** The season table is the final state and is what is published.
Where the two differ, the earlier result stays in the repo and is not shown.

## 4. Interim standings are not published

Three pages linked as a race's results are the series standings as they stood
after that race: 2015 race 11 (after 11 races), 2017 race 4 (after 4) and 2018
race 3 (after 3). The season's final table replaces them.

## 5. Results that are not ISORA's series

Captured, not published:

- **Dun Laoghaire to Dingle** (2015, 2017, 2021, 2025). The National Yacht
  Club's race, and its own results for its whole fleet. ISORA's score for the
  race, in ISORA's classes, is in each season's table.
- **2023 race 18, "CHPSC Results"**. The host club's result for a race ISORA
  also scored; the ISORA result is in the season table.
- **2018 "Race 00"**, a pre-season race that counted for nothing.
- **2017 race 5 "(Howth Finish)"**. Race 5 scored to a second finish line. The
  series counted the other one.
- **The 2023 James Eadie record attempts**. One boat against the clock.

These could be published as race results of their own. **Question for ISORA /
Mark:** is any of them wanted?

Published, although not part of the season series, because ISORA scored them as
series of their own: the two 2023 coastal mini series (the first three races of
each coastal series), the 2023 Royal Dee Yacht Club VDLR Offshore Series and
the 2025 Royal Dee Yacht Club Offshore Championship.

## 6. The 2025 "Irish Coastal by class" page carries the Welsh races

`IsoraCoastalSeries2025IrishByClass.htm` is linked as the Irish coastal
series by class. Its races are the Welsh series' five races, with a longer
entry list. It is not the Irish series' class results, so it is not published;
the Irish series has its overall page only.

## 7. Which table a boat's place is read from

A season's racing is published several times over: overall, by class, for the
Silver Class, and in 2017 and 2018 on ECHO handicaps as well as IRC. In Sail
Scoring one of those is the series' main table and the rest are marked
`displayOnly`: they are shown in full, but their boats join the main table's
boats rather than being entered again, and a boat's place in the series is its
place in the main table.

**Decision.** The main table is the overall IRC table. Class, Silver Class and
ECHO tables are second presentations of the same racing. A class winner is
still first on the class page.

Every boat on a class, Silver or ECHO page is also on its overall page, with
one exception: Mojito's sail number on the 2017 and 2018 ECHO pages ends in two
stray bytes (`GBR 9047R` followed by `0x81 0x81`), so it does not match
`GBR 9047R` on the overall page and appears as a second boat on those pages.
Reproduced as published.

In 2020 and 2021 ISORA ran an Irish series and a UK series, the two fleets
being unable to race each other. They are separate series here, as is 2021's
"Top Points" table, which adds the two together without discards.

## 8. Who a row names

From 2015 the tables have a "Skipper/Owner" column, and that person is the
competitor's name, with the boat as the boat. Before 2015 a row names only the
boat, so the boat's name stands as the competitor's name.

From 2012 to 2016 ISORA used Sailwave's class field for "Silver" or "Gold".
The ingest reads that field as the boat's class, so those competitors carry a
class of "Gold" or "Silver". The boat's type is in the tables' Type column.

## 9. Dates

A series is dated from the first and last race whose heading states a date.
The 2019 headings give a day and a month and no year ("18th May"); those are
dated in 2019, the season ISORA filed the page under. Three 2025 coastal race
headings give dates in April 2024, a year out; they are not used.

## 10. Low point

ISORA has scored high point since 2011. Two archived series are low point,
by their own totals: the 2014 coastal series (the file is named
`…LowPoints`) and the 2023 Royal Dee VDLR Offshore Series. Each page says
which it is.

# isora-archive

The Irish Sea Offshore Racing Association's published results, 2011 to 2025,
ingested **as published** into the `isora` workspace of
[Sail Scoring](https://app.sailscoring.ie) (app ADR-010): shown exactly as
ISORA published them and never re-scored. ISORA's 2026 season is scored in
Sail Scoring itself and is not part of this archive.

## What's here

| Path | What it is |
|------|------------|
| `sources/series.json` | The curated series list — the only hand-written input. |
| `sources/www.isora.org/images/` | Every results file ISORA's yearly results pages link, verbatim, at the path it has on isora.org. |
| `as-published.config.json` | Emitted from the two above; the input to the app's `archive-generate`. Committed, and CI checks it is current. |
| `scripts/` | Capture, config emission, and two tools for curating the list. |
| `SOURCES.md` | Every captured file, what ISORA's page calls it, and where it is published or why it is not. |
| `CLARIFICATIONS.md` | Every judgement call made about the published data. |
| `SETUP.md` | How to provision the workspace and arm CI. |

## Commands

```
pnpm install
pnpm capture              # fetch every page listed in sources/series.json
pnpm capture --refresh    # re-fetch everything
pnpm emit-as-published    # series list + captures → as-published.config.json
pnpm survey [--full]      # what each capture publishes, as the app's parser reads it
pnpm coverage             # which per-race pages a season table already carries
pnpm typecheck
```

## The pipeline

1. `sources/series.json` lists each as-published series and the pages it is
   made of, by the URL ISORA's results page links.
2. `pnpm capture` fetches each page from isora.org.
3. `pnpm emit-as-published` reads every capture through the app's Sailwave
   parser, checks each page still carries the title recorded for it, dates
   each series from its races, and writes `as-published.config.json`.
4. In the app checkout, `pnpm archive-generate ../isora-archive/as-published.config.json`
   builds one ingest document per series into `as-published/` (not
   committed).
5. CI pushes those documents to the `isora` workspace with
   `pnpm cli as-published push` on every push to `main` — see
   `.github/workflows/as-published.yml`.

The published pages land at `/p/isora/<season>/<series>[/<page>]`, e.g.
`/p/isora/2024/series/overall` or `/p/isora/2019/irish-coastal-series`.

## How a season is laid out

ISORA scores a season in Sailwave, high point, and publishes the same racing
several ways. Each season here has:

- **`series`** — the season series (the Wolf's Head Trophy). Its `overall`
  page is the table a boat's place is read from. The class tables, the Silver
  Class table and, in 2017 and 2018, the ECHO tables are further pages of the
  same series, marked `displayOnly`: shown in full, their boats joined to the
  overall table's rather than entered again.
- **`irish-coastal-series`** and **`welsh-coastal-series`** — the coastal
  series, scored on their own, each a series here. 2014 has one
  `coastal-series`.
- In 2020 and 2021, when the Irish and UK fleets could not race each other,
  an **`ireland-series`** and a **`uk-series`** in place of `series`, and in
  2021 a **`top-points`** table across both.

Every page carries its per-race tables: start, finish, elapsed and corrected
times and points for each race.

## Status

39 series, 83 pages, 2011–2025.

| Season | Series |
|--------|--------|
| 2011 | Series |
| 2012, 2013 | Series (overall, Silver Class) |
| 2014 | Series (overall, Class 1, Class 2, Silver Class); Coastal Series (overall, Class 1, Class 2) |
| 2015 | Series (overall, Class 1, Class 2, Silver Class) |
| 2016 | Series (overall, Class 1, Class 2, Silver Class); Irish coastal |
| 2017, 2018 | Series (overall, Classes 0–2, Silver Class, ECHO overall, ECHO Classes 0–2); Irish coastal (2017: IRC and ECHO); Welsh coastal |
| 2019 | Series (overall, Classes 0–2, Silver Class); Irish coastal; Welsh coastal |
| 2020 | Ireland series (overall, classes, Silver Class); UK series |
| 2021 | Ireland series; UK series; Top Points; Irish coastal; Welsh coastal |
| 2022 | Series (overall, classes); Irish coastal (overall, classes); Welsh coastal (overall, classes) |
| 2023 | Series (overall, classes); Irish coastal (overall, classes); Welsh coastal; Irish and Welsh mini series; Royal Dee VDLR Offshore Series |
| 2024 | Series (overall, classes); Irish coastal; Welsh coastal |
| 2025 | Irish coastal; Welsh coastal (overall, classes); Royal Dee Offshore Championship (overall, classes) |

Not archived, with the reasons in [`CLARIFICATIONS.md`](CLARIFICATIONS.md):

- **The 2025 season series.** ISORA's page for it now returns 404 (§1).
- **2010.** Published as a PDF of a spreadsheet; it needs transcribing (§2).
- **Per-race pages and interim standings**, which the season tables carry or
  replace (§3, §4), and a few results that are not ISORA's series (§5).

No competitor-identity manifest yet.

## Relationship to the app repo

This repo assumes the sibling app checkout exists at `../sailscoring`. It
reuses the app's Sailwave parser, capture decoder and id derivation by
relative import (`../sailscoring/lib/archive-kit/…`) rather than forking them.
The as-published toolkit (parsers, generator, ingest client) stays in the app;
this repo contributes config and captures, not code, to the ingest.

The 2011 and 2012 pages are Sailwave 2.02 output, which the app's parser reads
from the commit that taught it that format onward.

## Mirror of what's published on Sail Scoring

`.github/workflows/mirror-published.yml` copies what the `isora` workspace
publishes on Sail Scoring into `published/` once a day: each page as stored,
and its `.sailscoring.json` data file, laid out as below `/p/isora/`, with a
`manifest.json` of every publication. It leaves out the as-published series,
whose source is already here, and keeps the files of anything later taken down.
Nothing in `published/` is edited by hand or ingested. The app's
`docs/design/as-published-archives.md` describes the job.

## Licensing

- **Code** — `scripts/`: [MIT](LICENSE).
- **Normalised data & docs** — `sources/series.json`,
  `as-published.config.json`, `README.md`, `SOURCES.md`, `SETUP.md`,
  `CLARIFICATIONS.md`: [CC0 1.0](LICENSE-DATA). These are extractions of
  published facts (series names, dates, structure), and facts are not
  copyrightable.
- **Mirrored results** — `published/`: **not covered by either license**, for
  the same reason as the source pages.
- **Source pages** — the verbatim captures under `sources/www.isora.org/`:
  **not covered by either license.** These are results published by the Irish
  Sea Offshore Racing Association, included only for reproducibility. All
  rights remain with their owners.

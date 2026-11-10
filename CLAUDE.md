# CLAUDE.md

Guidance for Claude Code working in this repo. **Read `README.md` first** —
it has the mission, the sources, the pipeline, and the status. This file
covers the working conventions.

## What this repo is

A data pipeline, not an application. It captures ISORA's published results
verbatim — Sailwave pages on isora.org, 2011 to 2025 — and emits the
**as-published** ingest config (app ADR-010) that feeds them into Sail
Scoring's `isora` workspace — ingested faithfully, never re-scored.

It is a sibling of `bray-archive`, `irish-sailing-archive`, `ksc-archive`,
`hyc-archive`, `dbsc-archive` and `iodai-archive`, and closest in shape to
`bray-archive`: a hand-curated list, as-published from the start. Domain
background lives in the app repo — `../sailscoring/docs/design/isora.md` is how
ISORA's scoring works.

ISORA's 2026 season is scored live in Sail Scoring. It does not belong here.

## Commands

```
pnpm install
pnpm capture              # fetch every page in sources/series.json
pnpm capture --refresh    # re-fetch everything
pnpm emit-as-published    # series list + captures → as-published.config.json
pnpm survey [--full]      # what each capture publishes
pnpm coverage             # per-race pages against the season tables
pnpm typecheck
```

Then, from the app checkout:
`pnpm archive-generate ../isora-archive/as-published.config.json`.

## Rules that are easy to get wrong

1. **Be a good citizen to the server.** Keep the single-threaded 0.75 s delay
   in `scripts/capture.ts`; never parallelise. Files on disk are reused, so
   re-runs are cheap — `--refresh` should be rare.

2. **Send isora.org no agent string of your own.** Its firewall answers "Not
   Acceptable" to ones it does not recognise. Plain `curl` and Node's `fetch`
   are served as they are; a made-up or partial browser string is not.

3. **Source pages are verbatim and third-party.** Everything under
   `sources/` except `series.json` is unmodified published output, kept for
   reproducibility. Do not edit it, do not transcode it, and do not
   relicense it — see README "Licensing".

4. **Result files sit behind Joomla weblinks.** A yearly results page links
   `?task=weblink.go&id=N`, which redirects to the file; and it shows 20 links
   unless asked for `?limit=0`. `SOURCES.md` has the resolved paths.

5. **Never decode a capture by hand.** Use the app's `decodeCapture` and its
   Sailwave parser — the same readers `archive-generate` uses, so the config
   can never disagree with what gets ingested. If a page does not parse, the
   fix belongs in the app's parser, with a test.

6. **Never change an emitted `key` or `slug`, or a page's `name`.** Series
   ids are deterministic UUIDv5 over `isora-archive/series/<key>` and fleet
   ids are derived from the page name, so renaming either orphans the ingested
   rows; the slugs are public URLs. Any of these is a migration — a managed
   301 (app `pnpm redirects`) plus a delete of the orphaned row — not a
   rename.

7. **One table per series is not `displayOnly`.** The overall table is where
   a boat's place is read from. Class, Silver Class and ECHO tables are
   `displayOnly`, or every boat is entered once per table.

8. **The title check is not noise.** `sources/series.json` records each
   page's `<h1>` as captured, and `pnpm emit-as-published` fails when a
   capture no longer matches. ISORA re-publishing a page under a different
   name is a change to review, not one to absorb on the way past.

9. **Only real published data.** If something is missing, leave it missing
   — do not fabricate, interpolate, or guess. The 2025 series table is
   missing; it stays missing until ISORA publishes it again.

10. **Record every judgement call in [`CLARIFICATIONS.md`](CLARIFICATIONS.md).**
    State what is verified, mark what is inferred, and put the rest to ISORA
    as a question.

## Relationship to the app repo

This repo assumes the sibling app checkout exists at `../sailscoring`. It
**reuses** the app's parser, capture decoder and id derivation by relative
import (`../sailscoring/lib/archive-kit/…`) rather than forking them. `jsdom`
is a direct dependency here because the parser needs it.

The as-published toolkit (parsers, generator, ingest client) stays in the
app; this repo contributes config, not code, to the ingest. Pushing to the
production workspace is CI's job — this repo's job ends at a validated
config.

## Git conventions

- Commit logically (one coherent change per commit). Keep the tree
  consistent.
- Commit with the same identity as the sibling archive repos, unsigned
  (`commit.gpgsign=false`).
- **End every commit message with a `Co-Authored-By` trailer** naming the
  Claude model that did the work.
- **Do not push unless asked.** Commit locally; let the human review and
  push.

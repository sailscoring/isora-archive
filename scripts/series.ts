/**
 * `sources/series.json` — the curated series list, and the only hand-written
 * input this repo has.
 *
 * ISORA scores each season in Sailwave and publishes the tables as files on
 * its own website, linked from one results page per year. A season has a
 * series table (the Wolf's Head Trophy), the same racing split by class, by
 * the Silver Class and in some years on ECHO handicaps, and one or two
 * coastal series scored on their own. This file groups those pages into
 * as-published series and pins what the pages cannot state for themselves:
 * the season, the slug, the display names, and which table of a season is the
 * one a boat's place is read from.
 */

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export const SERIES_FILE = 'sources/series.json';

export interface ArchivePage {
  /** The page's URL on isora.org, as the year's results page links it. */
  url: string;
  /** The fleet's display name in Sail Scoring — or, for a page published as
   *  several `sections`, the page's. Never changed once ingested: fleet ids
   *  are derived from it. */
  name: string;
  /** The page's sub-path segment within its series. Public URL; never
   *  changed. Omitted when the series has a single page. */
  slug?: string;
  /** The page's `<h1>` as captured, checked on every emit so a re-capture
   *  that moves under us is noticed rather than absorbed. */
  title: string;
  /** The page's standings sections, by heading, published as the members of
   *  one combined page — a by-class page carrying Class 0, 1 and 2. Also
   *  picks one section out of a page that carries more than one. */
  sections?: string[];
  /** This table is a second presentation of racing the series' main table
   *  already accounts for: a class, the Silver Class, the ECHO scoring. Its
   *  boats join the main table's rather than being counted again. */
  displayOnly?: true;
}

export interface ArchiveSeries {
  /** Stable per-series key. The series id is UUIDv5 over it, so it is
   *  permanent: renaming one re-mints the id and orphans the ingested
   *  series. */
  key: string;
  /** The published slug's season folder (app ADR-011). */
  season: string;
  /** The series' slug within its season. Public URL; never changed. */
  slug: string;
  /** Display name for the series. */
  name: string;
  /** ISORA's results page for the season, which links every page here. */
  indexUrl: string;
  /** A note rendered on every page of the publication: what the figures
   *  cannot say for themselves. */
  seriesNote?: string;
  pages: ArchivePage[];
}

export function readSeries(): ArchiveSeries[] {
  const { series } = JSON.parse(readFileSync(SERIES_FILE, 'utf8')) as {
    series: ArchiveSeries[];
  };
  return series;
}

/** Where a URL is captured: `sources/<host>/<path>`, mirroring the URL with
 *  its escapes decoded (ISORA's paths carry spaces and an ampersand). */
export function captureFile(url: string): string {
  const { host, pathname } = new URL(url);
  return join('sources', host, decodeURIComponent(pathname));
}

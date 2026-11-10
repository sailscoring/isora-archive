/**
 * `pnpm emit-as-published` — emit `as-published.config.json` from the curated
 * series list and the captures (ADR-010, sailscoring#283). It is the input to
 * the app repo's `pnpm archive-generate`.
 *
 * One as-published series per entry in `sources/series.json`, one fleet per
 * page — or, for a page published as several `sections`, one fleet per
 * section on a combined page. The pages are read through the app's own
 * Sailwave parser — the same one `archive-generate` uses — to check each
 * capture still carries the title recorded for it, that the sections named
 * exist, and to date the series from its races, so the config can never
 * disagree with what gets ingested.
 *
 * URLs: the season is the published slug and the series sits under it —
 * `/p/isora/2024/series/overall`, `/p/isora/2024/irish-coastal-series`. Slugs
 * are data, minted once in `series.json` and never derived at ingest; series
 * ids are UUIDv5 over `isora-archive/series/<key>`, so regeneration updates
 * rows in place and can never mint duplicates. **Never change an emitted key
 * or slug** — one re-mints the series id, the other orphans a public URL.
 */

import { readFileSync, writeFileSync } from 'node:fs';

import { decodeCapture } from '../../sailscoring/lib/archive-kit/capture-encoding';
import { seriesIdForKey } from '../../sailscoring/lib/archive-kit/ids';
import { parseSailwaveHtml } from '../../sailscoring/lib/archive-kit/sailwave-html';

import { captureFile, readSeries, type ArchivePage, type ArchiveSeries } from './series';

const OUT = 'as-published.config.json';
const REPO_KEY = 'isora-archive';

const VENUE = {
  venue: 'Irish Sea',
  venueUrl: 'https://www.isora.org',
  venueLogoUrl: 'https://logos.sailscoring.ie/isora.png',
};

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

/** The app's derived folder label (humanizeSlug): title-cased words. */
function humanizeSegment(segment: string): string {
  return segment
    .split('-')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function isoDate(year: number, month: number, day: number): string | null {
  if (year < 100) year += 2000;
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/**
 * A race's date, read from the heading ISORA gave its table. The headings are
 * typed by hand and differ by season: "27th April 2013", "Sat. 25th April",
 * "23/04/16", "8th Sept 2018", "01/05/2021". A heading that states a day and
 * a month but no year ("18th May", all of 2019) is dated in the season its
 * page is filed under; one that states no month dates nothing.
 */
function dateIn(label: string, season: number): string | null {
  // Every "number, word" pair is tried: the fleet's name comes first in a
  // heading, and "Class 0/1/2 IRC" is a number and a word too.
  const worded = /(?<!\d)(\d{1,2})(?:st|nd|rd|th)?\.?\s+([a-z]{3})[a-z]*\.?(?:\s+(\d{4}))?/gi;
  for (const m of label.matchAll(worded)) {
    const month = MONTHS.indexOf(m[2].toLowerCase());
    if (month === -1) continue;
    return isoDate(m[3] ? Number(m[3]) : season, month + 1, Number(m[1]));
  }
  const m = /(?<!\d)(\d{1,2})\/(\d{1,2})\/(\d{4}|\d{2})(?!\d)/.exec(label);
  if (m) return isoDate(Number(m[3]), Number(m[2]), Number(m[1]));
  return null;
}

function buildFleet(series: ArchiveSeries, page: ArchivePage, subPath: string) {
  const file = captureFile(page.url);
  const parsed = parseSailwaveHtml(decodeCapture(readFileSync(file)).text);

  // The curated name is a display decision; the title is the evidence it was
  // made from. A re-capture that moves it means ISORA re-published something
  // different, and that is a review, not a silent re-emit.
  const title = parsed.title?.replace(/\s+/g, ' ').trim() ?? '';
  if (title !== page.title) {
    throw new Error(
      `${file}: the page's <h1> is now "${title}", but series.json records ` +
        `"${page.title}". Check what changed, then update series.json — see ` +
        `CLARIFICATIONS.md.`,
    );
  }
  if (parsed.summaries.length === 0) {
    throw new Error(`${file}: no standings section — nothing to publish`);
  }
  if (parsed.races.length === 0) {
    throw new Error(`${file}: standings with no race tables — every ISORA page listed carries its races`);
  }

  const labels = parsed.races.map((race) => race.title);
  const flags = page.displayOnly ? { displayOnly: true as const } : {};

  if (page.sections) {
    for (const heading of page.sections) {
      if (!parsed.summaries.some((s) => s.title === heading)) {
        const found = parsed.summaries.map((s) => `"${s.title ?? ''}"`).join(', ');
        throw new Error(`${file}: no standings section headed "${heading}" (it has ${found})`);
      }
    }
    return {
      fleet: {
        name: page.name,
        subPath,
        file,
        sections: page.sections.map((sectionTitle) => ({ sectionTitle, includeRaces: true })),
        ...flags,
      },
      labels,
    };
  }
  if (parsed.summaries.length > 1) {
    throw new Error(`${file}: ${parsed.summaries.length} standings sections — list them as sections`);
  }
  return {
    fleet: { name: page.name, subPath, file, includeRaces: true, ...flags },
    labels,
  };
}

function buildSeries(series: ArchiveSeries) {
  const multi = series.pages.length > 1;
  const season = Number(series.season);
  if (!Number.isInteger(season)) throw new Error(`${series.key}: unrecognised season "${series.season}"`);
  if (!series.pages.some((page) => !page.displayOnly)) {
    throw new Error(`${series.key}: every page is displayOnly — one must be the table places are read from`);
  }

  const dates: string[] = [];
  const warned = new Set<string>();
  const fleets = series.pages.map((page) => {
    if (multi && !page.slug) throw new Error(`${series.key}: page ${page.url} needs a slug`);
    const built = buildFleet(series, page, multi ? `${series.slug}/${page.slug}` : series.slug);
    for (const label of built.labels) {
      const date = dateIn(label, season);
      if (!date) continue;
      // A date outside the season is a typo in the heading, not a race.
      if (Number(date.slice(0, 4)) !== season) {
        // The class tables repeat a race's heading; say it once.
        const race = label.replace(/ - .* - /, ' - ');
        if (warned.has(race)) continue;
        warned.add(race);
        console.warn(`  ! ${series.key}: "${label}" reads as ${date}, outside the season; not used`);
        continue;
      }
      dates.push(date);
    }
    return built.fleet;
  });

  // The first and last race ISORA published a date for, nothing inferred
  // beyond the season. A series none of whose headings state a date is dated
  // by its season alone.
  dates.sort();
  const range =
    dates.length > 0
      ? {
          startDate: dates[0],
          ...(dates.at(-1) !== dates[0] ? { endDate: dates.at(-1) } : {}),
        }
      : { startDate: series.season };

  return {
    key: series.key,
    id: seriesIdForKey(REPO_KEY, series.key),
    publishedSlug: series.season,
    name: series.name,
    ...VENUE,
    ...range,
    eventUrl: series.indexUrl,
    ...(series.seriesNote ? { seriesNote: series.seriesNote } : {}),
    source: 'sailwave' as const,
    // ISORA's tables list a boat and, from 2015, its owner or skipper under
    // "Helm". Before that a row names only the boat.
    ownerNames: true as const,
    fleets,
    // A multi-page series' pages sit in an interior folder; pin its display
    // label where title-casing the segment would mangle it.
    ...(multi && humanizeSegment(series.slug) !== series.name
      ? { folders: [{ path: series.slug, label: series.name }] }
      : {}),
  };
}

function main(): void {
  const all = readSeries();

  const keys = new Set<string>();
  const paths = new Set<string>();
  for (const series of all) {
    if (keys.has(series.key)) throw new Error(`duplicate series key: ${series.key}`);
    keys.add(series.key);
    const path = `${series.season}/${series.slug}`;
    if (paths.has(path)) throw new Error(`duplicate published path: ${path}`);
    paths.add(path);
    const slugs = new Set<string>();
    const names = new Set<string>();
    for (const page of series.pages) {
      if (page.slug && slugs.has(page.slug)) throw new Error(`${series.key}: duplicate page slug ${page.slug}`);
      if (page.slug) slugs.add(page.slug);
      if (names.has(page.name)) throw new Error(`${series.key}: duplicate page name ${page.name}`);
      names.add(page.name);
    }
  }

  const series = all
    .slice()
    .sort((a, b) => a.season.localeCompare(b.season) || a.slug.localeCompare(b.slug))
    .map(buildSeries);

  writeFileSync(OUT, `${JSON.stringify({ version: 1, out: 'as-published', series }, null, 2)}\n`);
  const pages = series.reduce((n, s) => n + s.fleets.length, 0);
  console.log(`${series.length} series, ${pages} pages → ${OUT}`);
  console.log('\nNext: pnpm --dir ../sailscoring archive-generate ../isora-archive/as-published.config.json');
}

main();

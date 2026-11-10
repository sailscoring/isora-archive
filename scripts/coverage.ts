/**
 * `pnpm coverage` — for every capture that publishes race tables and no
 * standings, say whether a page with standings in the same season carries the
 * same race: the same boats with the same corrected times.
 *
 * A working tool for curating `sources/series.json`: a race page a season
 * table already carries need not be published twice (CLARIFICATIONS.md §3).
 */

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

import { decodeCapture } from '../../sailscoring/lib/archive-kit/capture-encoding';
import {
  parseSailwaveHtml,
  type SailwaveRaceSection,
} from '../../sailscoring/lib/archive-kit/sailwave-html';

const ROOT = 'sources/www.isora.org/images';

function walk(dir: string): string[] {
  return readdirSync(dir)
    .sort()
    .flatMap((name) => {
      const path = join(dir, name);
      return statSync(path).isDirectory() ? walk(path) : [path];
    });
}

/** A race table as the set of its boats' results: boat and corrected time
 *  (or the result code where a boat has no time). */
function signature(race: SailwaveRaceSection): Set<string> {
  const col = (re: RegExp) => race.columns.findIndex((c) => re.test(c.label));
  const boat = col(/^boat$/i);
  const corrected = col(/^corrected$/i);
  const elapsed = col(/^elapsed$/i);
  return new Set(
    race.rows.map((cells) =>
      [cells[boat], cells[corrected] || cells[elapsed] || '']
        .map((v) => (v ?? '').replace(/\s+/g, ' ').trim().toLowerCase())
        .join('|'),
    ),
  );
}

for (const year of readdirSync(ROOT).sort()) {
  const pages = walk(join(ROOT, year))
    .filter((file) => /\.html?$/i.test(file))
    .map((file) => ({
      file,
      page: parseSailwaveHtml(decodeCapture(readFileSync(file)).text),
    }));
  const withStandings = pages.filter((p) => p.page.summaries.length > 0);
  for (const { file, page } of pages) {
    if (page.summaries.length > 0) continue;
    for (const race of page.races) {
      const mine = signature(race);
      let best = { file: '', title: '', shared: 0, size: 0 };
      for (const other of withStandings) {
        for (const candidate of other.page.races) {
          const theirs = signature(candidate);
          const shared = [...mine].filter((s) => theirs.has(s)).length;
          if (shared > best.shared) {
            best = { file: other.file, title: candidate.title, shared, size: theirs.size };
          }
        }
      }
      const verdict =
        best.shared === mine.size && best.size === mine.size
          ? 'SAME'
          : best.shared === mine.size
            ? `SUBSET of ${best.size}`
            : `${best.shared}/${mine.size} (theirs ${best.size})`;
      console.log(
        `${verdict.padEnd(22)} ${file.slice(ROOT.length + 1)} :: ${race.title}` +
          (best.file ? `\n${' '.repeat(23)}~ ${best.file.slice(ROOT.length + 1)} :: ${best.title}` : ''),
      );
    }
  }
}

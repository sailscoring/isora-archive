/**
 * `pnpm survey [--full | --json]` — read every capture through the app's Sailwave
 * parser and print what each page publishes: its title, each standings
 * section (rows × races, columns, caption) and its race tables.
 *
 * A working tool for curating `sources/series.json`, not part of the ingest.
 */

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

import { decodeCapture } from '../../sailscoring/lib/archive-kit/capture-encoding';
import { parseSailwaveHtml } from '../../sailscoring/lib/archive-kit/sailwave-html';

const ROOT = 'sources/www.isora.org';

function walk(dir: string): string[] {
  return readdirSync(dir)
    .sort()
    .flatMap((name) => {
      const path = join(dir, name);
      return statSync(path).isDirectory() ? walk(path) : [path];
    });
}

const full = process.argv.includes('--full');
const asJson = process.argv.includes('--json');
const only = process.argv.slice(2).filter((a) => !a.startsWith('--'));

if (asJson) {
  const pages = walk(ROOT)
    .filter((file) => /\.html?$/i.test(file))
    .map((file) => {
      const page = parseSailwaveHtml(decodeCapture(readFileSync(file)).text);
      return {
        file,
        title: page.title,
        subtitle: page.subtitle,
        summaries: page.summaries.map((s) => ({
          title: s.title,
          caption: s.caption,
          rows: s.rows.length,
          races: s.raceHeaders.length,
          first: s.rows[0]?.summaryCells ?? [],
          last: s.rows.filter((r) => r.rank !== null).at(-1)?.summaryCells ?? [],
        })),
        races: page.races.map((r) => r.title),
      };
    });
  console.log(JSON.stringify(pages, null, 1));
  process.exit(0);
}

for (const file of walk(ROOT)) {
  if (!/\.html?$/i.test(file)) {
    console.log(`\n${file}\n  (not HTML)`);
    continue;
  }
  if (only.length > 0 && !only.some((o) => file.includes(o))) continue;
  const { text, encoding } = decodeCapture(readFileSync(file));
  const page = parseSailwaveHtml(text);
  console.log(`\n${file}  [${encoding}]`);
  console.log(`  h1: ${page.title ?? '-'} | h2: ${page.subtitle ?? '-'}`);
  for (const s of page.summaries) {
    console.log(
      `  S "${s.title ?? ''}" ${s.rows.length} rows × ${s.raceHeaders.length} races` +
        ` | lead ${s.leadColumns.map((c) => c.key).join(',')}` +
        ` | sum ${s.summaryColumns.map((c) => c.key).join(',')}`,
    );
    console.log(`    caption: ${s.caption ?? '-'}`);
    if (full) console.log(`    races: ${s.raceHeaders.join(' | ')}`);
    if (full && s.rows[0]) {
      const r = s.rows[0];
      console.log(`    first: ${r.rankLabel} | ${r.leadCells.join(' | ')} | ${r.raceCells.slice(0, 3).map((c) => c.text).join(' ')} … | ${r.summaryCells.join(' | ')}`);
    }
  }
  const races = page.races;
  if (races.length > 0) {
    const shown = full ? races : races.slice(0, 2);
    console.log(`  ${races.length} race table${races.length === 1 ? '' : 's'}`);
    for (const r of shown) {
      console.log(`    R "${r.title}" ${r.rows.length} rows | ${r.columns.map((c) => c.key).join(',')}`);
      if (full) console.log(`      caption: ${r.caption ?? '-'}`);
    }
  }
  if (page.summaries.length === 0 && races.length === 0) console.log('  (nothing parsed)');
}

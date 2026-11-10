/**
 * `pnpm capture` — fetch every page listed in `sources/series.json`.
 *
 *   pnpm capture              # skip files already on disk
 *   pnpm capture --refresh    # re-fetch everything
 *
 * Every listed season is finished, so its pages are frozen and existing files
 * are reused rather than re-fetched. `--refresh` is for checking whether ISORA
 * has re-published something; review the diff before committing it.
 *
 * The repo also holds pages no series lists — the per-race pages and interim
 * tables of SOURCES.md. Those were fetched once, by hand, from the links on
 * ISORA's yearly results pages; this script does not walk those pages.
 *
 * Single-threaded with a delay between requests, never parallelised. Files
 * are written as received — bytes, not re-encoded.
 *
 * The requests carry no User-Agent or Accept header of their own: isora.org's
 * firewall answers "Not Acceptable" to agent strings it does not recognise,
 * and serves the default fetch agent without complaint.
 */

import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

import { captureFile, readSeries } from './series';

const DELAY_MS = 750;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function fetchTo(url: string, path: string): Promise<boolean> {
  const res = await fetch(url, { redirect: 'follow' });
  if (!res.ok) {
    console.warn(`  ! ${res.status} ${url}`);
    return false;
  }
  const body = Buffer.from(await res.arrayBuffer());
  // An error or placeholder page is short; never write one over good data.
  if (body.length < 1024) {
    console.warn(`  ! suspiciously short (${body.length} bytes) ${url}`);
    return false;
  }
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, body);
  return true;
}

async function main(): Promise<void> {
  const refresh = process.argv.slice(2).includes('--refresh');
  const urls = [...new Set(readSeries().flatMap((s) => s.pages.map((p) => p.url)))];
  console.log(`${urls.length} page${urls.length === 1 ? '' : 's'} listed`);

  let fetched = 0;
  for (const url of urls) {
    const path = captureFile(url);
    if (!refresh && existsSync(path)) {
      console.log(`  = ${path}`);
      continue;
    }
    if (await fetchTo(url, path)) {
      console.log(`  + ${path}`);
      fetched++;
    }
    await sleep(DELAY_MS);
  }

  console.log(`${fetched} fetched\n\nNext: pnpm emit-as-published`);
}

void main();

# Setup

What it takes to get this archive into production. Nothing here has been done
yet: the repo exists locally only, and no production system has been touched.

The whole pipeline has been run against a local test server — a workspace, an
archivist user and key made with the commands below (the `:test` variants),
then `pnpm cli as-published push`: 39 series applied, 0 failed.

## 1. Ship the app changes first

Three small changes in the app repo are needed, and CI checks out the app's
`main`, so they must be pushed and deployed before this repo's first CI run:

- the Sailwave parser reads Sailwave 2.0x pages (ISORA 2011 and 2012);
- a line break in a table heading reads as a space ("Race 1 30th April 2011",
  not "Race 130th April 2011");
- a race heading may be 80 characters, not 40. The server validates incoming
  documents with the same limit, so this one needs the deploy, not only the
  push. Without it 2017, 2024 and two 2025 series are refused.

The second changes the headings of other archives too — see the note in the
commit. Their pages pick it up the next time their CI runs.

## 2. The workspace

This repo assumes the workspace slug is **`isora`** — the workspace the 2026
series lives in. If the slug is different, change `--workspace isora` in
`.github/workflows/as-published.yml` and the `/p/isora/…` paths in the docs.

If the workspace does not exist yet, from the app checkout:

```
pnpm provision-org:prod create-org "Irish Sea Offshore Racing Association" --slug isora
```

## 3. The archivist user and its key

The archivist is a service user that belongs to the `isora` workspace with the
`archivist` role: it can read the workspace and write as-published series, and
nothing else. From the app checkout, in a terminal (the `:prod` scripts fetch
the production secrets from Bitwarden for the run):

```
pnpm provision-org:prod pre-create-user <archivist-email> --name "ISORA Archive"
pnpm provision-org:prod add-member isora <archivist-email> --role archivist
pnpm provision-token:prod create <archivist-email> --name "isora-archive CI" --workspace isora --admin
```

Use an address in the same pattern as the other archives' service users. The
last command prints the key once. `--admin` raises the key's rate limit; a
plain key is refused part-way through the corpus.

## 4. The GitHub repository and its secrets

```
gh repo create sailscoring/isora-archive --public --source . --remote origin
```

Then two Actions secrets on `sailscoring/isora-archive`:

| Secret | Value |
|---|---|
| `APP_REPO_TOKEN` | A token with read access to `sailscoring/sailscoring`, as on the other archive repos. |
| `SAILSCORING_ARCHIVIST_TOKEN` | The key from step 3. |

```
gh secret set APP_REPO_TOKEN --repo sailscoring/isora-archive
gh secret set SAILSCORING_ARCHIVIST_TOKEN --repo sailscoring/isora-archive
```

Each command prompts for the value. Until both are set the workflow succeeds
having done nothing.

## 5. Push

`git push -u origin main` runs the workflow: it re-emits the config, checks
it matches the committed one, generates the documents and pushes them. Expect
"39 applied". A later push with nothing changed reports "39 unchanged".

Then look at `https://app.sailscoring.ie/p/isora` — fifteen seasons beside
2026.

## Afterwards

- Add `isora-archive` to the sibling-repository table in the app's
  `CLAUDE.md`.
- The open questions in [`CLARIFICATIONS.md`](CLARIFICATIONS.md): the missing
  2025 series table (§1), transcribing 2010 (§2), and whether any of the
  stand-alone race results are wanted (§5).
- A competitor-identity manifest, so a boat's seasons join up across years.

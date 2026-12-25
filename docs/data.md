---
status: foundation
sources: [scripts/nightly-sotd.ps1, scripts/build-project-dates.py, scripts/sotd-playlist.mjs]
updated: 2026-12-25
---
# Data pipelines

Both journal tabs render a static JSON committed to this repo. The
generators live in the [DeetsDiscordBot](https://github.com/deets-137/DeetsDiscordBot) repo's
`journal/` package (the DeetsOTD repo until 2026-11-10); this site never
calls an API at runtime. Never hand-edit the JSONs — regenerate them.

## SOTD → `sotd/songs.json`

DeetsDiscordBot's journal scans a Discord song-of-the-day channel, enriches links via the
Apple Music API, and exports a website-ready JSON (display data only — no
Discord server/channel/message ids):

```
cd ../DeetsDiscordBot
python -m journal.scan <channel> --enrich --web --web-out "../DeetsSolutions/sotd/songs.json"
```

`--enrich` is required, not optional: `--web` only archives and exports what
storage.db already holds, so without `--enrich` a newly-posted song lands
unresolved (blank track/artist, `"resolved": "no"`) and is never retried. If a
brand-new release still comes back unresolved — the free iTunes id lookup can
lag Apple Music's catalog by hours on day-of-release — just re-run the same
command later; `--enrich` re-attempts every post still missing a match.

Shape: `{ generated_at, channel, count, songs: [...] }` — each song carries
track/artist/album, artwork and 30-sec preview URLs, genre, duration,
release date, uploader, and the posted date.

A wrong match (a bare YouTube/Spotify title that resolved to a more-famous
namesake) is fixed at the source, not in the JSON: `python -m journal.review search
"<track>"` to find it, then `python -m journal.review fix <song_id> --url "<correct
link>"` (tags it `manual`), then regenerate. See DeetsDiscordBot's `docs/guide/USAGE.md`.

### Private Apple Music playlist

Run `node scripts/sotd-playlist.mjs` with Node 22+ to preview **Deets' 2026 SOTDs**.
It reads the live journal, keeps Deets' 2026 posts and takes each Apple Music
song ID once in first-post order. Pass `--local` to use this checkout instead.

For creation, set `APPLE_MUSIC_DEVELOPER_TOKEN` and `APPLE_MUSIC_USER_TOKEN`
to the raw [developer token](https://developer.apple.com/documentation/applemusicapi/generating-developer-tokens)
and [Music User Token](https://developer.apple.com/documentation/applemusicapi/user-authentication-for-musickit)
for the same MusicKit app. Use a developer token suitable for server requests.
The script needs no private key. Shell variables take precedence over the
repository's ignored `.env`. To keep credentials outside the served site, use
a separate file with one `NAME=value` per line and pass its path explicitly.

```sh
node scripts/sotd-playlist.mjs --create --env /path/to/.env
```

The script skips an existing playlist with the same name. It sends one
[creation request](https://developer.apple.com/documentation/applemusicapi/create-a-new-library-playlist)
with the tracks. Allow time for Apple Music to sync and check the library
before retrying a timed-out write.

## Movies → `movies/movies.json`

The film journal lives in DeetsDiscordBot's `storage.db` (tables `films` /
`film_watches`, alongside the song tables — see DeetsDiscordBot's
`journal/letterboxd_store.py`), and `movies.json` is exported from it — the JSON is
a rendering, never the state. Two sources feed the DB:

```
# from ../DeetsDiscordBot
# nightly top-up: the public RSS feed (the last ~50 diary entries)
python -m journal.letterboxd_web rss --web -o ../DeetsSolutions/movies/movies.json

# seed / true-up: a full Letterboxd data export (letterboxd.com/settings/data/)
python -m journal.letterboxd_web import <export-folder> --web -o ../DeetsSolutions/movies/movies.json

# re-export alone (no fetch)
python -m journal.letterboxd_web web -o ../DeetsSolutions/movies/movies.json
```

- **RSS is the steady state** — `scripts/nightly-sotd.ps1` runs it right
  after the song pull and commits *and pushes* `movies.json` only on a real
  change. Feed
  entries are deduped on Letterboxd's stable per-entry guid, so re-reads are
  idempotent and a rating/review edit re-lands cleanly. Watch-only entries
  (no review) count as sittings; their boilerplate description is never
  stored as a review.
- **A full export is only needed** for history the feed can't see: likes
  and watchlist changes, diary edits/deletions older than the feed window,
  or a backfill bigger than ~50 entries. Re-importing replaces export-era
  rows but never touches feed-recorded ones; where the two overlap, the
  export's verbatim review text wins over the feed's HTML round-trip.
- Films join on `(Name, Year)` — verified unique per film in Letterboxd's
  export. Each film carries aggregates (latest watched date, rating, liked,
  rewatch, most recent review) **plus** a `watches` array: every diary
  sitting with its own date, rating, rewatch flag, and review. Aggregates
  are computed at export time, never stored. The page's Grouped /
  Every-watch toggle runs on the `watches` array.
- **Same-day films order by logging time**: the feed's `pubDate` (the only
  time-of-day Letterboxd exposes; the CSVs are date-only) is stored per
  watch and breaks watched-date ties, so a marathon night lists in watch
  order — provided the entries were logged in watch order. Pre-feed history
  has no timestamps and keeps Letterboxd's diary-position order.
- Watchlist films the account hasn't watched are included with
  `status: "watchlist"` (seeded from the export; a watch in the feed flips
  them to watched).
- The DB keeps more than the site shows (per-sitting likes, diary tags,
  TMDB ids, raw source payloads) — that's the analysis surface; query
  `storage.db` directly.

### TMDB posters

Letterboxd carries no artwork the site may hotlink, so if `TMDB_API_KEY` is
set in DeetsDiscordBot's `.env` (free key: themoviedb.org → Settings → API), each
film's poster URL is resolved from TMDB and baked into the JSON (and
mirrored onto the film row in the DB; the cache means a steady-state run
never touches the network).

- **Films seen in the RSS feed carry their exact `tmdb_id`** — those resolve
  by direct lookup, no guessing. Export-only films fall back to a title
  search **validated on release year** (exact, then ±1 for regional premiere
  drift): TMDB ranks by popularity, so a naive "first hit" grabs a louder
  same-title namesake for underground/foreign films — the year check is what
  keeps the right poster. A film with no year takes TMDB's top hit.
- **Nothing is downloaded** — only the URL string is stored; visitors'
  browsers fetch images straight from `image.tmdb.org`.
- Lookups cache in `DeetsDiscordBot/exports/tmdb_posters.json` (gitignored there),
  so a refresh only queries films it hasn't seen. Delete a film's cache
  entry to force a re-lookup, or **pin the right poster by hand**: set the
  film's `"<Name> (<Year>)"` key to the correct `/poster_path.jpg` (from the
  right film's TMDB page) — the cache is a plain override, not a read-only
  artifact, so an edit there survives every regen.
- No key still works: films fall back to the themed monogram tile.
- TMDB's API terms require visible attribution — the movies page footer
  carries it. Keep that if you restyle the page.

## Resume → `resume/AdityaSundaram_Resume.pdf`

The third generated artifact — but with the direction inverted: the
source of truth lives **in this repo**. `resume/index.html` holds the
resume content (verbatim from Aditya's master resume, which stays
outside the repo because it carries his phone + email), and its
`media="print"` stylesheet is the PDF layout. Rebuild after any content
edit:

```
powershell -File scripts/build-resume-pdf.ps1
```

The script stamps today's date into the page's "Resume - updated" line,
then prints the page to the PDF with headless Edge — so the page and the
download can never drift apart. Never edit the PDF directly, and never
paste text from a PDF without proofreading it: extraction mangles
hyphenation across line breaks (e.g. "show-stopping" → "showstopping").

When Aditya revises his master resume, the update loop is: sync the
page's text to the new version verbatim → run the script → commit the
page and PDF together.

## Publishing a refresh

The JSONs and the resume PDF are committed and served flat, so a refresh
is just: regenerate → `git commit` → `git push`, and Cloudflare Pages
redeploys.

For the journals that whole loop is unattended: `scripts/nightly-sotd.ps1`
pushes on a real change, so a nightly run reaches the live site by itself. A
push that is not a fast-forward is logged and left alone — never forced,
never auto-rebased.

A push is not a deploy, though, and the two drift for different reasons. To
see what prod is *actually* serving:

```
powershell -File scripts/prod-status.ps1
```

It three-way compares each journal JSON — live prod vs `origin/master` vs
local HEAD — because prod-vs-origin means Cloudflare has not finished
building, while origin-vs-local means the commit never got pushed, and a
two-way check cannot tell those apart. The JSONs read straight off the wire
with no cache lag: `_headers` pins them to `max-age=0, must-revalidate` and
Pages serves them `DYNAMIC`. Compare on the JSON's own `generated_at` /
`count` — Pages' `ETag` is opaque, not the file's md5, so it cannot stand
in for a content check.

## Projects → `portfolio/projects.json`

The portfolio cards are hand-written and carry no dates, so the home
page's project strip sorts on this small JSON instead: each project's
**last commit date on GitHub**, keyed by the card's `.project__name` text.

```
python scripts/build-project-dates.py
```

It goes through the authenticated `gh` CLI (one GraphQL call for every
repo's default-branch head, plus one REST call per path-scoped source),
so private repos count. Where a project's repos come from: its card's
GitHub links, plus the script's `OVERRIDES` table for projects with no
public link or whose code lives in a folder of this site repo
(`DeetsSolutions:poker/` dates the newest commit touching `poker/`). The
newest date across a project's sources wins. **Add a project with no
GitHub link → add it to `OVERRIDES`**, or the strip files it last. The
`ONLY` table *replaces* a card's sources instead: archived projects
(DeetsRadio, DeetsLeague since 2026-12-14) date from their code's last
change (`DeetsRadio:src/`), so an archive README commit can't put them
first on Home.

`scripts/nightly-sotd.ps1` runs it after the journal pulls and commits
`projects.json` only on a real change (same content-hash gate as the
JSONs). The home page reads it and, if it's missing, just keeps page order.

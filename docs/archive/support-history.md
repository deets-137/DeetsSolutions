---
status: archived
sources: []
updated: 2026-12-13
---
# Support history — the dated record behind support.md

## Before Publishing and Owners, 2026-12-19

- **Who is the owner is the worker's call.** The page asks
  `GET /admin/me` with credentials; the worker verifies the `ds_sess`
  cookie exactly as `games/table-do.js` does (shared `SESSION_SECRET`,
  30-day expiry) and compares the account id to `OWNER_UID`. Either secret
  missing and the `/admin/` routes are closed.

- **The gate.** `admin.js` asks `GET /admin/me` once the account is known and shows nothing
  until the worker says yes. Signed out reads "Sign in as the owner…"; any other account, or
  localhost without the local worker (the cookie never arrives), reads "for the owner only".
  Every `/admin/*` route checks again in the worker. On `?mock` a signed-in mock account is
  the owner.

  9. **Donate** (`#donate`, `wireDonate`): one field, the total raised in dollars, which the
     app's Donate panel shows (DeetsMusic `docs/ideas/donations.md` §5). It reads
     `GET /admin/donated` first and keeps Save off until it has, so an unknown total can never
     be saved over the real one as 0; Save posts `POST /admin/donated {dollars}`.

- **The name proves nothing.** Anyone can rename themselves "Aditya". Aditya's comments carry
  `author = 'owner'`, set only by the `OWNER_UID` check, and the page marks them from that,
  never from the name. So a client-supplied name costs nothing real.

> Archived 2026-12-13. This is the whole text of `docs/support.md` as it stood on 2026-12-07
> (its last update before the rewrite), kept word for word: the build logs, the stacked "as of"
> layers of the admin page, the decided debates (read marks R1–R3, polls, the archive's calls),
> the shipping steps and the old planning. Only the relative links were repointed (to `../`
> for live docs; the page-pass plan now sits beside this file). The live doc, rewritten to the current state, is [support.md](../support.md). The
> Rooms status row's setup steps are in [rooms-status-history.md](rooms-status-history.md).
> Some of what follows was out of date when archived (the 2026-12-07 reorganization shipped
> 2026-12-08; the Inbox, Health tab, replies and threads were live): read it as history.

# Support — status, installs, releases and boards for every Deets app

One public home per Deets app where a person can download it, see whether
it is up, read what changed, ask for a thing, or report a fault. The page
lives on this site; the data comes from a sibling worker, with a row of
data per app rather than a copy of the system per app.

**Scoped 2026-09-11. Worker built and deployed the same day**, and grown
since: the hosted sign-in page (DeetsMusic 0.4.0) and the updater route
(0.4.3) now ride the mint host too. Replies on a ticket, `/config`,
`/status` and the cron are all live; only the mint and this site have a
health URL. **The page is drafted, not merged** (2026-09-14, branch
`DeetsMusicSupport`; see "The draft" under "The page"). This doc is the
design and the build order. The page itself — layout, copy, and the exact fields a
report carries — is **Aditya's, and he leads its design** ("The page"
below).

First two tenants: **deetsmusic** (a Windows desktop app, the reason
this exists) and **deets.solutions** (this site). Build it music-first;
generalise by adding a row, never by rewriting.

---

## The shape

```
deets.solutions/deetsmusic/      the site tab — DeetsSolutions/deetsmusic/ (nav entry)
  status        up / degraded / down, plus recent history
  install       the current installer, straight from the update route
  releases      release notes, newest first
  suggestions   anonymous post, interest count
  issues        moderated list, with a state

DeetsSupport (worker)            sibling repo, one D1, one R2 bucket, no Durable Objects

  music-api.deets.solutions      the app's host — compiled into every install
    GET  /token                  the shared developer token + remote config
    GET  /health                 signs a throwaway token; proves the key
    GET  /signin, /signin/*      the hosted sign-in page
    GET  /update/<channel>[/…]   signed installers from R2; answers BEFORE KILL

  support.deets.solutions        the boards' API (JSON only, no page)
    GET  /status?app=            board data
    GET  /posts?app=&kind=       public posts only
    POST /posts                  intake — web page or app, both anonymous
    GET  /t/<code>               one ticket + its replies, by its unguessable code
    POST /t/<code>/replies       the reporter's reply on their own thread
    POST /interest               +1 on a suggestion
    GET  /config?app=&v=         remote config + notice   (see "Remote config")
    cron */5                     ping each health_url, write status_checks
```

The page is Pages, the data is the worker, the same split as
[radio](../radio.md) and [league](../league.md): the page at
`deets.solutions/<app>/`, the API on its own subdomain. **The page cannot
live on `support.deets.solutions`** — that hostname is a custom-domain
route of the worker. `ALLOWED_ORIGINS` in `wrangler.jsonc` already lists
`deets.solutions`, `www.` and the dev ports 8787/8788.

No build step, no dependency, plain `src/index.js` — the house rules for
a worker repo hold here too.

---

## Decisions already made

**One worker, two custom-domain routes** (2026-09-11). `DeetsSupport`
answers on `support.deets.solutions` *and* on
`music-api.deets.solutions`, where DeetsMusic fetches its developer
token, its sign-in page and its updates.

The earlier plan split the mint into its own worker on availability
grounds. It was merged because, with a 60-day token and a 15-day
refresh margin, a mint outage was invisible to any recent install.
**That reasoning no longer holds** (revised 2026-09-14). Since the D.7
hardening (DeetsMusic RELEASE.md §7, 2026-09-13) the token lives 14 days
with a 3-day margin, so a mint outage longer than about three days
reaches every install. And the mint host now also carries `/signin` and
`/update/`, so one bad deploy can take token, sign-in and updates down
together. The merge stands — one repo is still easier to hold, and the
guardrails below keep a later split a route move — but the blast radius
is real now, and the deploy check is what contains it:

- **The app compiles in `music-api.deets.solutions`, not the support
  host.** The URL inside a shipped binary is the one thing that cannot
  be changed without a release, so splitting the mint out later must
  stay a route move. Never point the app at `support.…`.
- **The mint-host routes never wait on D1.** `/token`, `/health` and
  `/signin` return before any D1 call (the mint counter writes after the
  response, with `waitUntil`); `/update/` reads R2, never D1. A D1 fault
  cannot reach app startup.
- **`/update/` answers before `KILL`**, behind its own `KILL_UPDATE`. A
  bad release must stay fixable by an update.
- **Smoke every mint-host route after every deploy**, not just `/token`:
  `/token` (with `User-Agent: DeetsMusic/<v>`) → 200, `/health` → 200,
  `/signin` → 200, `/update/deetsmusic?v=0.0.1` → 200 or 204. A board
  deploy that breaks the script is then caught in seconds.

**No sign-in** (2026-09-11). [DeetsAccounts](../accounts.md) exists and its
cookie would reach this host, but a DeetsMusic listener is not a site
visitor and will not make a web account to report a bug. Designing
around sign-in would build two support experiences. So **every post is
anonymous**, from the page and from inside an app alike — one intake
path, two sources, tagged.

Two consequences fall straight out of that, and neither is optional:

- **Moderation is mandatory.** An open, anonymous write endpoint feeding
  a public board becomes a spam wall. Issues are private until Aditya
  marks them public. Suggestions (2026-09-14, his call) go up on send and
  stay up unless he strikes them (`public = 0`). Every title (bug or
  suggestion) is capped at 10 words, on the page and in the worker.
- **A vote cannot be honest.** See "Interest, not votes".

This is about *reporters*. An owner-only moderation view behind
Aditya's own DeetsAccounts cookie would not contradict it — see "Open".
Neither do signed-in **comments** on a thread (planned 2026-09-15, see
"Threads"): posting, ▲ and the poster's own replies stay anonymous; only
joining someone else's thread needs an account.

**Ticket code only, no contact details** (2026-09-11). A report gets an
unguessable code, and the code is the URL. Threads, replies and states
are all managed from that page.

**A nav tab, one per app** (2026-09-14). `deets.solutions/deetsmusic/`
takes a nav entry: DeetsMusic launches publicly (the Apple Music
subreddit), and the page is its front door, not a footer link.

---

## What we store

```sql
CREATE TABLE apps (
  id           TEXT PRIMARY KEY,      -- 'deetsmusic', 'deets.solutions'
  label        TEXT NOT NULL,         -- shown on the board
  health_url   TEXT,                  -- NULL = nothing to probe
  sort         INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE posts (
  code         TEXT PRIMARY KEY,      -- random, 16 chars — this IS the URL
  app          TEXT NOT NULL REFERENCES apps(id),
  kind         TEXT NOT NULL,         -- 'issue' | 'suggestion'
  state        TEXT NOT NULL,         -- 'new' | 'open' | 'planned' | 'fixed' | 'wontfix' | 'closed'
  public       INTEGER NOT NULL DEFAULT 0,
  source       TEXT NOT NULL,         -- 'web' | 'app'
  title        TEXT NOT NULL,
  body         TEXT NOT NULL,
  meta         TEXT,                  -- JSON: app version, OS build, log tail
  interest     INTEGER NOT NULL DEFAULT 0,
  created_at   INTEGER NOT NULL,
  updated_at   INTEGER NOT NULL
);

CREATE TABLE replies (
  id           INTEGER PRIMARY KEY,
  code         TEXT NOT NULL REFERENCES posts(code),
  author       TEXT NOT NULL,         -- 'owner' | 'reporter'
  body         TEXT NOT NULL,
  created_at   INTEGER NOT NULL
);

CREATE TABLE status_checks (
  app          TEXT NOT NULL REFERENCES apps(id),
  checked_at   INTEGER NOT NULL,
  ok           INTEGER NOT NULL,
  ms           INTEGER,
  note         TEXT,
  PRIMARY KEY (app, checked_at)
);

CREATE TABLE config (
  app          TEXT NOT NULL REFERENCES apps(id),
  key          TEXT NOT NULL,
  value        TEXT NOT NULL,         -- JSON
  PRIMARY KEY (app, key)
);

-- mint_counts (day, served, limited) — the mint's daily counter, no IP,
-- token or UA. Owned by DeetsMusic RELEASE.md §7.
```

Four choices worth keeping:

- **`app` is a column on everything, from the first migration.** A new
  tenant is an `INSERT`, and every board is already sortable and
  filterable by it. This is the whole "build music-first, generalise by
  data" promise, and it is one word per table.
- **`code` is the primary key, not a serial id.** A sequential id can be
  walked, and a thread can hold detail the reporter did not mean to
  publish. Generate it from `crypto.getRandomValues`, never from a
  counter or a timestamp.
- **`public` is separate from `state`.** Triage and publication are
  different acts. A fixed fault can stay private; a new one can be shown
  the day it lands.
- **`meta` is JSON, not columns.** What a Windows desktop app usefully
  reports is not what a web page reports, and the shape will move. It is
  read by a human, not queried.

D1 for the boards. **R2 holds signed installers only** (the update
route, DeetsMusic RELEASE.md §6) — never report attachments. A log tail
belongs inside `meta`, capped at 8 KB.

---

## Intake

One route, `POST /posts`, for both sources. It is open, unauthenticated
and unattestable, exactly like the mint, and for the same reason: a
public binary can prove nothing about itself.

What holds it together instead:

| Control | Value |
|---|---|
| Rate limit (`ratelimits` binding, keyed by IP) | **5 per 60 s**, shared by posts, replies and interest; fail OPEN if the binding is absent. Measured: trips only on a reused connection (per-isolate counters) — see DeetsMusic RELEASE.md §7 |
| Body cap | 16 KB request, enforced before parse; title 120, body 4000, meta 8 KB |
| `public` default | `0` — nothing reaches a board unmoderated |
| Stored as text, rendered as text | never as HTML |
| `KILL` var | intake off, and the boards and the mint with it — everything except `/update/` |

`KILL` is coarser than this table once implied: it stops every route
but the updater. A launch-day intake flood that needs only the boards
shut is today a code change, not a var. Worth a `KILL_BOARDS` before
launch (see "Open").

**The redactor runs in the app, not here.** The user sees the exact
payload before it sends. The worker adds a second net: **reject any body
that matches a JWT shape** (`eyJ…`). DeetsMusic holds two bearer
credentials — the music-user token and the developer token — and a
mistake in a client-side redactor must not be able to land one in D1.

Because there is no contact address, the app **keeps its own list of the
codes it submitted**, in app data, and surfaces them in Settings as
links. Without that, a lost code is a lost thread with no recovery path.
This is the piece that makes "no contact details" workable rather than
merely private, and it belongs in the app, not here.

**Until the in-app report form exists, the web form is the only intake,
and it carries no log.** DeetsMusic's log is already scrubbed at the
write boundary and records catalog ids, not titles (DeetsMusic
LOGGING.md), so pointing a web reporter at Settings › Bugs › App log to
paste a tail is safe — but it runs into the body cap fast.

---

## Interest, not votes

With no identity there is no honest ballot. A random client id in
`localStorage` (web) or app data (app) stops a double-click and an
accidental reload; anyone who wants to stuff it, can. That is acceptable
at this scale, but the label must not overclaim: the number is
**interest**, a signal, never a vote count that a decision leans on.

The two alternatives were weighed and dropped: an IP hash lumps a
household or an office into one vote and stores a derived identifier;
dropping the count entirely leaves recency plus pinning, which loses the
one thing a suggestion board is for.

Known issues carry the same ▲ (2026-09-14, Aditya's call): there it
means "this affects me too", a signal of how many people a bug reaches.
Same column, same route, same caveats. A second click takes the +1 back
(`{code, undo: true}`, floored at 0).

## Filter and sort

Added 2026-09-14, for everyone. Each board carries the journals' **Filter**
and **Sort** pills ([architecture.md](../architecture.md), "Toolbar / popover
kit", copied into `deetsmusic.js` the way the journals copy it). Filter:
a Status group on both boards, plus a Version group on Known issues (All,
each release a bug names, "Not given"). Sort: Votes or Date, ↑/↓. It all
runs on the list already loaded, and each board's picks persist in
`localStorage` (`deets-dm-boards`).

The version comes from `GET /posts` as a `version` field, extracted from
`meta` in SQL (`json_valid` guarded). Only that key leaves `meta` — the
rest can hold a log tail and stays on the ticket.

## Spend guards

Added 2026-09-14, to keep a free-plan worker free with nobody watching.

- **One board request.** The page loads both boards with a single
  `GET /posts?app=` (the owner's view with one `GET /admin/posts?app=`) and
  splits by kind in the browser.
- **60 s edge cache** on `GET /status` and `GET /posts`. Every request still
  runs the worker; a hit just skips D1. Board writes (post, vote, close, owner
  edit) drop the cached lists in the colo that took the write; other colos
  can serve theirs for up to a minute. The owner routes are never cached.
- **`KILL_BOARDS`** (var, deploy to flip): every public board write — posts,
  replies, votes, closes — answers 503 `off`, which the page shows as
  "This is switched off for now." Reads, the mint, updates and the owner
  routes keep working.
- **Automatic intake breaker.** 300 posts + replies for one app inside an
  hour pauses that app's posts and replies for 1 hour, then they reopen on
  their own. Sized for a launch (a subreddit post can bring ~100 in an hour,
  most of them votes, which don't count) rather than a quiet day: it exists
  to stop a scripted flood and the moderation load it lands on the boards,
  not to save money — a post is a few D1 writes against 100k free a day. The flag is a row in `switches`; the command to reopen early is in the
  worker's "spend guards" comment. It fails open, so a D1 fault never blocks
  intake.
- **Status prune** deletes per app on the `(app, checked_at)` key; the old
  app-less delete scanned the table every run (~5M rows read a day at steady
  state).

## Owner moderation

Built 2026-09-14. Signed in to deets.solutions as Aditya, the DeetsMusic
page's boards list hidden posts too (dashed, tagged Hidden), and
right-clicking a post opens a menu: **Status** (new / open / planned /
fixed / won't fix), **Hide / Show**, **Reply** (opens the post page; the
reply goes in as "Aditya") and **Delete** (two clicks; takes the replies
with it). Since 2026-10-30 a delete first copies the post, whole, into the
archive ("The archive" below).

- **Who is the owner is the worker's call.** The page asks
  `GET /admin/me` with credentials; the worker verifies the `ds_sess`
  cookie exactly as `games/table-do.js` does (shared `SESSION_SECRET`,
  30-day expiry) and compares the account id to `OWNER_UID`. Either secret
  missing and the `/admin/` routes are closed.
- **Writes need an allowlisted Origin** on top of the cookie. `ds_sess` is
  `SameSite=Lax`, so another site's fetch never carries it anyway.
- **Closing** (2026-09-14): "Your posts" has a two-click **Close** per
  post instead of Forget. It calls `POST /t/<code>/close` — the code is the
  credential, as with replies — which sets `state = 'closed'`, then drops
  the post from the browser's list. The post stays on its board with a
  Closed tag; the owner can reopen or hide it. There is no history table:
  a closed post is just its state plus `updated_at`.
- **Local dev:** the cookie never reaches localhost, so on `?mock`
  every visitor plays the owner. The real check only runs on
  deets.solutions, in the worker.

### The admin page — LIVE 2026-10-14 (the worker routes and D1 tables too)

`deetsmusic/admin/` (`index.html`, `admin.js`), the owner's own page. His call, 2026-10-14:
"put all the admin stuff in a separate deets.solutions/deetsmusic/admin page", then **only the
usage numbers move**: post, comment and poll moderation stay inline on the boards and threads
as above. Owner mode on the DeetsMusic page shows an **Admin** button at the end of the page
bar (`[data-dm-admin-link]`, toggled in `setOwner`). The page carries `noindex`.

- **The gate.** `admin.js` asks `GET /admin/me` once the account is known and shows nothing
  until the worker says yes. Signed out reads "Sign in as the owner…"; any other account, or
  localhost (the cookie never arrives), reads "for the owner only". Every `/admin/*` route
  checks again in the worker. On `?mock` a signed-in mock account is the owner.
- **Self-contained.** It loads `../strings.js` and `../mock.js`, not `deetsmusic.js`: it carries
  its own copy of the few helpers and the pill kit (`makePill`, `optButton`, `togglePop`). A fix
  to that kit in `deetsmusic.js` is mirrored here.
- A new page, so its head carries the pre-paint script and its `R` map: that makes **18** pages
  with it, not the 15 the docs count (17 before this one).

**The usage box** on it: DeetsMusic's anonymous usage counts (DeetsMusic repo
`docs/features/USAGE-COUNTS.md`; the worker routes are `../DeetsSupport/src/usage.js`),
`#usage` / `[data-dm-usage]`. It reads `GET /admin/usage?channel=&week=` and, for the
cross-check, `&a=&b=&from=<week>&to=<week>`. Counts only; the worker never sends a
raw settings row. Real numbers, no small-group limit (his call, 2026-10-13).

- **Pickers** (the boards' pill kit, single choice): channel (Live / Beta / Dev) and
  week in the head; a setting for the shares; two settings for the cross-check; a
  version for the health table.
- **Today / This week / This month / Settings reports**, the active installs per UTC
  day for 60 days (a hand-drawn SVG line in `--title`: the site loads no chart
  library), the version mix of the week, the shares of one setting, the
  cross-check table, and **every** health metric (his call, 2026-10-14): the four
  plain ones and all 48 Apple group × class cells always, plus each log area some
  install counted. The worker stores a count only above 0, so the "0" column is the
  week's reports minus the other ranges.
- `?mock` answers `/admin/usage` from `mockUsage` in `mock.js` (fixed made-up counts).
- The strings are in `strings.js` (the admin + usage block), approved by him 2026-10-14.
  Metric names and setting keys show as the worker stores them.
- **Added 2026-10-27 (DeetsMusic USAGE-COUNTS.md §12.4), published the same day:** the *Owner*
  channel (his own installs, kept out of Live); "Today so far"; a note under the version
  mix when the week holds a version before 1.2.0 (its counts did not move on an update);
  **Updates** (per version: downloaded, restarted onto it, waiting, rollbacks, first day)
  and **Downloads and first starts** (the last 14 days: Setup.exe downloads finished from
  the site, the Store and other links, the ones not finished, the Store check and bots
  apart, and first starts), both from the response's `events`. The new strings are drafts
  for his edit.

### The Inbox — BUILT 2026-10-26, not published

His ask, 2026-10-26: "get them more viewable on the admin page for me". The 2026-10-14 call
(only usage moves here) gives way for this one box; moderation on the boards and threads
stays as it is, so the Inbox is a second way in.

- **No worker change** (his rule the same day: the app is live, so no worker drop). It reads
  `GET /admin/posts?app=deetsmusic`, then one `GET /t/<code>` per post, four at a time, with
  his cookie, so the hidden rows come too. The writes are the boards' owner routes:
  `POST /admin/posts/<code>/replies` and `PATCH /admin/posts/<code>` `{state}`.
- **Each post** is a board card with the whole text (no clamp, not a link), its chips (kind,
  *From the app* / *From the website* (`source`), state, *Waiting on you*, Hidden), the date,
  the version (`meta.version`, else the list's) and ▲, an app bug's log tail folded under
  *App log (N lines)* (`meta.log`; his ask 2026-10-26: only the thread read carries `source`
  and `meta`, so the list did not change), the whole thread, a
  *Reply as Aditya* box with Reply, and a Status pill. The title opens the thread page
  (`../#t=<code>`) in a new tab.
- **Waiting on you** = a post not fixed, won't fix or closed, with no reply from him, or with a
  poster's reply after his last one. A member's comment does not count either way; a hidden
  row counts for nothing. Order: newest activity first (the post or its last row).
- **Pills:** Show (*Waiting on you* · *Not closed* · *Everything*, default the first) and Kind
  (*Both* · *Suggestions* · *Bugs*), kept in `localStorage` `deets-dm-inbox`.
- A repaint (each thread as it lands, a reply, a status) keeps a half-typed reply and its focus.
- The strings are the `inbox*` block in `strings.js`, **awaiting his OK**.

### The dashboard — LIVE 2026-10-27 (built on branch `audio-assists`, merged and published the same day)

His ask, 2026-10-27: "make it a true admin dashboard with visualizations fitting the various
data sources". His answers the same day: he opens the page to see **release trouble only when
something is abnormal**, **whether DeetsMusic is growing**, and **what needs him**; the layout is
an **overview plus tabs**; the page **flags problems on its own**; and it is **page-only** (no
worker change: every chart is drawn from today's `GET /admin/usage` and the Inbox reads).

- **Overview** (always shown, above the tabs): the Channel and Week pills, a *Needs a look* list
  (*Nothing looks off* when no flag fires), and five tiles. Each tile names what it counts
  (his ask, 2026-10-27: "unsure what 14 and 17 refer to"): **Active installs** (today, this
  week and this month side by side, last week under them, 30 days of sparkline), new installs
  over 7 days against the 7 before, the share on the newest version, health reports with no
  panic, and posts waiting on him.
- **The *Needs a look* fold** (his ask, 2026-11-09: errors already investigated, no way to hide
  them): the heading folds the list and stays as he left it, shut by default. A yellow dot (the
  DeetsMusic New dot, in `--status-warn`) sits on the heading while it is shut and a flag this
  browser has not shown him is firing; hovering it gives the count. Painting the list open marks
  its flags seen, and the newly seen rows keep a dot until the fold shuts. A flag's identity
  (`flagKey` in `admin.js`) leaves its numbers out: channel, kind, version and metric, so more of
  the same trouble on the same version is not new, and the next version's is. A waiting post is
  new again when the poster writes again; the two flags with no version are new each ISO week.
  Page-only: `localStorage` key `deets-dm-flags`, so each browser keeps its own list, and
  `flags.js` and the MCP are untouched.
- **Layout rules** (his ask, 2026-10-27: "pixel perfect alignment, organized, no odd white
  spaces"): the tiles sit on 7 columns (Active installs spans 3), and each tile is 4 subgrid
  rows, so numbers, lines and sparklines share lines across a row. At 72rem and below it's 2
  columns (Active installs on its own row), and at 40rem 1. A bar list is one grid, so its tracks
  start and end together. Release cards fill their row. The Settings sections flow down
  balanced columns.
- **Tabs** (Growth · Inbox · Health · Releases · Settings · History · Stats), kept in the URL
  hash (`#growth`, `#inbox`, `#releases`, `#settings`, `#stats` …; the old `#usage` opens Growth):
  - **Stats** (his call, 2026-11-01): minutes listened (DeetsMusic USAGE-COUNTS.md §17) as four
    tiles in one row, on the overview's tile pattern: *Total minutes* with its change against
    the 7 days before, *Average*, *Median* (minutes per install a day) and *At 0 min*, each with
    a 30-day sparkline. **Since 2026-11-03 (his call: "add all data we receive", "clean, neat and
    organized")** the tiles read the 7 days that end on the newest day received, and the span says
    *still filling* when that day is under `LISTEN_LAST` (2) days old. The library tiles read the
    newest health week; with none yet, the first starts on the newest version (`update.library`).
    Under each section, and in *Everything else the worker sends* at the tab's end, one
    **as received** block per stream (`rawBlock` in admin.js): a line of what is in hand, columns
    per day or week stacked by version (or by name), a lighter column for a period still filling
    in, and every line in a closed table. Streams: minutes, both library sizes, sync times, the
    day / week / month counts, updates and downloads, feature use, reach, AI routes, settings
    reports per week, and the chosen week's settings shares and health metrics. The mock carries
    made-up `libraries`, `update.library` and `uses` for it.
  - **Growth:** active installs per day as a stacked area by version (newest on top, the four
    newest named, the rest as *Older*), with a hover readout; the week's version mix; the
    download funnel per source (started → finished, the finish rate); finished downloads per day
    as stacked columns with first starts as dots. The 14-day table stays under *Table*.
  - **Inbox:** tiles (waiting, open bugs, open suggestions), posts filed per week (12 weeks),
    open bugs per version, then the Inbox cards as before.
  - **Releases:** one card per version with update counts: downloaded, restarted onto it,
    waiting, the rollback rate, days out, and a cumulative adoption line. Then a health heatmap
    (versions × the trouble metrics: the share of each version's reports above 0) and the Apple
    group × class grid for one version. The updates and health tables stay under *Table*.
  - **Settings** (his ask, 2026-10-27: "highlight which options are defaults"): grouped by the
    app's own Settings sections, named as the app names them. Each setting is one bar split by
    value, where the default's part is plain and the values that changed it are colored, with a
    *default* tag and "N% changed it". First come the six settings changed most from the
    default. A section's settings that everyone left at the default fold into one line. Each
    value's change against the week before, in points, comes from one extra
    `GET /admin/usage?week=<previous>`. The cross-check is a heatmap.
    **The names and defaults** come from `deetsmusic/admin/usage-settings.js`, GENERATED
    from the DeetsMusic checkout by
    `node --import ../DeetsMusic/tests/setup.mjs scripts/build-usage-settings.mjs`.
    The script loads the app's own spec list (`agent-settings.ts`) with the settings store,
    swapping the Tauri/DOM modules for inert stand-ins, so an empty store answers what a fresh
    install reports. The Rust-owned rows read `settings.rs`'s `Default` (and the Run key is on
    by the first run's enrolment). Theme and skin follow the OS light/dark pair, so both of
    each pair count as defaults; the surface has none. **Rerun it whenever DeetsMusic adds,
    renames or re-defaults a setting.** It fails if a reported key has no spec or no default.
    A key the map lacks still shows, under *Other*.
- **Colour.** No categorical palette exists in the tokens, so versions are ordinal: the newest
  is `--title`, older ones are `--title` mixed toward `--surface` (`color-mix`). Every series has
  a legend. Flags use `--stop` / `--pause` with a glyph and words, never colour alone.
- **The flags** (thresholds are drafts for his edit; the constants sit at the top of the
  dashboard block in `admin.js`):
  1. Rollbacks on the newest version above **1 %** of those restarted onto it (from 50 restarts).
  2. A trouble metric on the newest version where the share of reports above 0 is over **1.5×**
     the previous version's and at least 1 point higher (from 50 reports each). 2xx metrics are
     not trouble and are skipped.
  3. **Any** panic on the newest version, or freezes on more than **2 %** of its reports.
  4. Site + Store downloads finishing below **80 %** over 7 days (from 20 starts).
  5. Active installs down more than **15 %**: the mean of the last 7 whole days against the 7
     before. Not this week against last week, because this week is never whole.
  6. A post waiting on him for more than **3 days** (since the poster's last word).
  The health flags (2, 3) read the chosen week, as the health counts do.
- **Copy:** the `dash*` / `flag*` / `tile*` strings, approved by him in chat 2026-10-27
  ("remove the ph from everything", then "Don't need [ph]s for this session"). The thresholds
  above are still the drafts.
- **Published to see live data** (his call, 2026-10-27: "I'm the only admin so that's fine"):
  the owner's cookie never reaches localhost, so live numbers in this layout can only be
  seen on deets.solutions; `?mock` covers the look locally.
- **Later, if he wants it (needs the worker):** update and download history beyond 14 days.

### Organized for one look and depth — BUILT 2026-12-07 on branch `admin-organize`, not published

His ask, 2026-12-07: "organize the deetsmusic admin page … standardize the components we're
using for tables in growth, an easier way to see and manage the inbox", then "approach from a
design that an operations lead might want to look at health of the app, feature performance,
and one look as well as in depth analysis on the same page". Page-only: no worker change,
`flags.js` (shared with the MCP) and the pill kit untouched. This supersedes the tab list and
the overview's tile row in "The dashboard" above.

- **The one look** (the overview, always on top): *Needs a look* as before, then four **area
  cards**, Health · Growth · Features · Inbox (`AREAS` in `admin.js`, classes `.dm-dash__zone*`:
  `.dm-dash__area` was already the stacked chart's class). Each card's head says *All clear* or
  *N to look at* from the flags of its area (the fold can stay shut), the flags' text on hover,
  and an **Open** button to its tab. Three tiles each, on a 13-row subgrid, so heads, numbers,
  lines and sparklines line up across the four cards (two across under 72rem, one under 40rem):
  - Health: health reports with no panic, Apple Music calls, the share on the newest version.
  - Growth: active installs (today / week / month), new installs, downloads finished (14 days).
  - Features: total minutes (the Features tab's first tile, `listenWeek()`), the most-used
    feature this week and how many features any install used (`reachWeek()`).
  - Inbox: waiting on you, open bugs (open suggestions under it), posts filed in 7 days.
- **In depth, the tabs in the order an area is checked:** Health · Releases · Growth ·
  **Features** (new) · Inbox · Settings · History · **All data** · Donate. Health opens first.
  Features takes Feature reach, Feature use and AI apps from Growth, and minutes listened,
  library size and sync speed (each with its *as received* blocks) from Stats. Stats keeps only
  *Everything else the worker sends* and is named *All data*; its id stays `stats`, so `#stats`
  (and the old `#usage` → Growth) still land.
- **The one table** (`statTable` over `usageTable` in `admin.js`): every table on Growth and
  Features, and the Inbox's *Open bugs per version*. Name first, numbers right-aligned and
  tabular, a **share bar** cell (`{ share }`: the fill and its percent), a foot line saying what
  the shares are of, *No counts yet* when empty, a row lit on hover, and **sortable headings**
  (a click sorts, the second the other way; `aria-sort` set; kept per table for the visit).
  The version mix and the download funnel are tables now (Source · Finish rate · Started ·
  Finished), no longer bar lists; so are Growth's 14-day table (its days sort as days, a
  `{ text, sort }` cell) and Features' *Installs that started each version*. Two bar lists stay
  as charts, not tables: the library-size spread and the Health log areas. Other tabs still call
  `usageTable` with plain rows, unchanged; they can move onto `statTable` when he wants.
- **The Inbox: a list beside a reading pane** (his pick of two, 2026-12-07). The list: one row
  per post, a dot when it waits on him, the title, *kind · state · version · replies (· Hidden)*,
  the last activity's date. The pane: the post as the card was (text, log, thread with read
  marks, Reply as Aditya, Status). ↑/↓/Home/End move the selection, Enter goes to the reply box.
  A **search box** filters on title and text; the Show pill's choices carry their counts. A post
  he just replied to or set a status on stays listed (`inbox.pin`, this visit only) though it
  may no longer match, so the pane never jumps mid-triage; the next pick, pill or search lets it
  go, and nothing else outside the filters is ever listed. Drafts live in `inbox.drafts` by
  code, so switching posts or a repaint keeps them. `deets-dm-inbox` adds `sel`, restored only
  if that post still matches. Under 72rem the list sits above the pane.
- **Mock fixes** (`mock.js`): a `var thread` in `handle()`'s delete branch hoisted over the
  `thread()` function, so every `/t/<code>` read threw and `?mock` stuck at "Reading 8
  threads…" (the DeetsMusic page's mock threads too). Renamed `kept`. The mock also sends
  made-up `reach` and `agents`, and three feature-use names, so those tables can be seen.
- **Strings:** the block after `flagNewErr` in `strings.js`, plain (the admin exception).
- **Checked** on `?mock` in headless tabs at 1600, 1000 and 400 px: no console errors, no
  sideways overflow. Driven through: arrow keys, a kept draft, a header sort both ways; under
  *Waiting on you*, a stale saved `sel` dropped, a search with no hits, a status set to Fixed
  (stays, pinned), then a Kind change (it leaves). Health, Releases, Settings, History and All
  data looked at: unchanged, no share bar outside the new tables. His visual pass is owed;
  then merge and publish.

### The Health tab — BUILT 2026-10-30, not published

His ask, 2026-10-30: the Apple Music calls table read 0 % in every cell. **The cause:** an install
reports a finished week once, during the week after, and the worker files it under the week it
covers. The page read health for the chosen week, which defaults to the newest settings week:
the current week, which has no reports until next week. **No worker change:** `loadHealth()` reads
the chosen week and the 7 before it (`&week=` per call) and shows the newest week with reports.
Then his ask, the same day: "think like a sys admin dashboard … overall scale … making it clear
what's being displayed".

- **Its own tab, Health** (after Inbox), out of Releases. Its title names the week ("Reports
  for the week of Oct 19 – 25"); its own Week and Version pills. The lead gives the reports
  and the week's active installs as two counts (they come from different sends, so a ratio
  read 108 % on live data and was dropped).
- **Four checks** (panics, freezes, DB write fails, 429 back-offs) as status rows: installs of
  the reports. **Apple Music calls** as one row per group: installs with a successful call,
  successful calls at least (each range's low end, summed: a report stores only the range),
  each error result with its installs. **The log** by area: installs with ERROR / WARN lines.
  **Week by week**: up to 8 weeks from the first with counts; a click on a week shows it.
  **By version**: the old heat table. Under Table: the 48-cell Apple grid and the raw buckets.
- **Less text (his note the same day: "This feels like a wall of text"):** each heading's
  explanation is its hover hint (`data-hint`, a dotted underline), the lead is one line
  ("14 installs reported · 13 active that week"), a clean week is one ✓ row ("All clear on 14
  installs …"), Apple errors are chips (result, installs), the log is two bar lists (Errors,
  Warnings; areas at 0 left out), and By version is folded.
- **Overview:** the health tile and a new **Apple Music calls** tile read the Health tab's week
  ("3,784+ successful calls, Oct 19 – 25 · top error: …"). The tiles are 7 columns, active
  installs spanning 2. The health flags read that week too (`flagPanicsW`, `flagFreezesW`).
- **Weeks read as dates** in every pill ("Oct 26 – Nov 1 (this week)"), never "2026-W44".
- **Releases:** each card adds *Runs on it this week* (installs and share). Waiting reads –
  where Downloaded is below Restarted: downloads are counted from v1.2.0 on, so an update from an
  older version is only a restart (a note says so).
- **Copy:** the block after `dashSettingsOther`, approved by him the same day ("No ph needed
  for this session"). The old
  `dashHeatLead`, `dashAppleLead`, `tileNoHealth`, `tilePanicFreeSub`, `flagPanics`,
  `flagFreezes` are unused now and kept, his words.
- **Checked** on the local worker with the live rows (`npm run support:pull`), signed in as the
  local owner, at 1440 and 400 px wide.
- **Local sign-in fix (`scripts/dev.js`):** `/__support/owner` now checks the cookie's signature
  against this run's secret, as the worker does. Before, any `ds_sess` read as signed in, so after a
  restart (a new secret) the page showed "Aditya (local)" while the admin page said "owner only".

---

## Replies reach the filer — BUILT 2026-10-26, not published

His call, 2026-10-26 (option A of two; the other added an optional email): the app and this
page tell a filer about Aditya's reply themselves. **We still keep no contact details.** No
worker change: both read `GET /t/<code>` with the code the filer already holds.

- **The app** (DeetsMusic `src/report-replies.ts`, `report.rs` `report_check`): 30 s after
  launch, then every 6 h, it reads each OPEN report in Settings › Bugs › My reports that the
  worker has not answered for in 20 h. No open report = no request. One info notice per
  report with a new reply: "Aditya replied to your suggestion: “Title”" [Open]. Each reply
  is told once (`told_replies`); Open marks it seen too. *Don't show again* stops the checks.
  This replaced the earlier call "no request until Refresh is pressed". It reaches a filer
  only once they run a release that has it.
- **This page** (`deetsmusic.js` `checkMine`): on each load it reads each code in *Your posts*,
  three at a time, and shows a **New reply** chip beside a post with more replies from him
  than the entry's `seen` count. Opening the thread (`#t=`) sets `seen`. Entries saved before
  this have no `seen`, so a reply he made earlier shows once as new.
- A filer on the web who never comes back is not reached. That was the cost of A.

### Read marks — LIVE 2026-10-26 (worker version 89f4a98e; this site published the same day); his calls R1 A, R2 B, R3 A

**As built (2026-10-26).** Where this differs from the design below, this is the code.
- `migrations/2026-10-26-read-marks.sql` adds `replies.seen_at`, `seen_via`, `opened_at` and
  `posts.read_at`; `schema.sql` carries them.
- The worker: `handleTicket` takes `url` and `ctx`; a read that is not his calls `stampRead`
  (one batch in `waitUntil`, errors swallowed). Only owner replies that are NOT hidden get a
  mark: a hidden reply never reaches the filer. His read gets `read_at` (`readAt`) and the
  reply marks (`threadReplies`); each falls back to the old columns before the migration, so
  his Inbox never fails on the order.
- **Found while building:** the page read `#t=` and *Your posts* WITHOUT the cookie, so his
  own visit to a `#t=` page would have counted as the filer's. Both reads now send it
  (`creds: true`); his visit marks nothing. A side effect: his `#t=` view now gets the owner
  answer (hidden rows too), as the `#p=` view already did.
- The admin Inbox: *Last checked {date}* in a post's foot; under each shown owner reply,
  *Seen in the app {date}* / *Seen on the website {date}* / *Not seen yet*, and *Opened
  {date}*. Strings `inboxSeen_*`, `inboxOpened`, `inboxNotSeen`, `inboxReadAt` — his wording (he took the `[ph]` marks out, 2026-10-26).
- The privacy text: `privacy3` on this page, and a *Replies to your reports* bullet in
  the DeetsMusic README › Privacy.
- Tested on a local worker and a throwaway D1 (`wrangler dev --persist-to`): an app read
  set `seen_at` and `seen_via = app`; a page read with `?open=1` set `opened_at` and left
  `seen_via` alone; the hidden owner reply and the reporter's reply got nothing; `read_at`
  was set; the filer's answer had no mark fields; with the columns dropped, a read still
  answered 200. Not tested: the owner's read (it needs his session cookie).
- **The deploy, 2026-10-26 (his go, run by Claude):** the live worker was the last commit
  (deployed 11:54, `c85d1f9`), so the deploy shipped this change only. The migration ran on
  the remote D1 (the four columns checked), then `wrangler deploy` (version 89f4a98e). After
  it: `/health` on both hosts, `/token`, `/status`, `/posts`, `/config` answered 200, an
  unknown `/t/` 404. No real ticket was read, so no false mark was made; the first filer
  read is the live proof (`SELECT count(*) FROM posts WHERE read_at IS NOT NULL`).
  This site was pushed the same day (`8274e2a`); Pages served the Inbox marks, `?open=1`
  and `privacy3`. **Still open:** his look at the Inbox (the owner's read is untested).

His ask, 2026-10-26: know whether a reply reached the filer. Today nothing records it: the
worker writes nothing when `GET /t/<code>` is read, and the only trace is the filer's own log
line `report: checked N open reports, M with a new reply`.

**What "reached" means.** A read of `GET /t/<code>` WITHOUT his owner cookie, after the reply
was written. Each such read already puts the reply in front of the filer:

| Reader | What the filer sees |
|---|---|
| The app's daily check (`report_check`) | the reply notice, sticky until a button is pressed (`dismissKey`) |
| The app's My reports › Refresh | the New reply dot |
| This page's *Your posts* (`checkMine`) | the New reply chip |
| This page's thread view (`#t=`, the notice's Open lands here) | the reply itself |

A read with his cookie (the admin page's Inbox, his own thread view) never counts. *Don't show
again* on the notice stops the app's checks, so a silenced app makes no read and gets no mark.
A mark says the reply was shown; it cannot say the filer read the words.

**What is stored** (`migrations/2026-10-26-read-marks.sql`, columns only):

```sql
ALTER TABLE replies ADD COLUMN seen_at  INTEGER;  -- owner replies: the FIRST filer read after it
ALTER TABLE replies ADD COLUMN seen_via TEXT;     -- 'app' | 'web' — that read's reader
ALTER TABLE posts   ADD COLUMN read_at  INTEGER;  -- the LAST filer read of the ticket
```

- `seen_via` comes from the User-Agent: `DeetsMusic/…` is `app`, anything else `web`. Only
  the word is kept, never the agent string or the version.
- `read_at` tells him the install still checks (an uninstalled app, or one older than 1.1.0,
  stops). It is the last read only, overwritten each time.
- No ID, no IP, no agent string: the rules in the worker's header hold.

**The worker** (`handleTicket`, the one route; no new route):
1. When the reader is not the owner, after the answer is built, `ctx.waitUntil` one batch:
   `UPDATE replies SET seen_at = ?, seen_via = ? WHERE code = ? AND author = 'owner' AND
   seen_at IS NULL` and `UPDATE posts SET read_at = ? WHERE code = ?`. Errors are swallowed:
   a D1 fault loses a mark, never a read.
2. The filer's answer does not change (see R1). With his cookie, `threadReplies` adds
   `seen_at` / `seen_via` and the post adds `read_at`.
3. Writes: one batch per filer read — at most one a day per open report per install, plus
   page loads. Far inside D1's free writes.

**The admin page** (`admin/admin.js`, the Inbox thread): under each of his replies, after the
date, *Seen Oct 27 · app* or *Not seen yet*; in the post's head, *Last checked Oct 27*. The
words are his; the build puts `[ph]` strings.

**Replies from before the deploy** get their mark at the first filer read after it, so their
time can be later than the true first read.

**The order:** apply the migration, then deploy the worker (a `SELECT seen_at` before the
column exists would fail his Inbox), then publish the admin page. No app release: the app
already reads `/t/<code>`.

**The forks:**
- **R1 — Does the filer see the mark? His call, 2026-10-26: A.** A (recommended): no, only his Inbox; the privacy text
  says it — the README › Privacy paragraph and this page's privacy line: when your app or
  this page checks a report, the time is noted so Aditya knows his reply reached you. B: also
  on the filer's thread page (*Your app saw this reply on Oct 27*).
- **R2 — Also mark "opened"?** A: shown only, as above. B (recommended since his question,
  2026-10-26, "is there really a cost to R2B?" — no real one): also `replies.opened_at`, the
  first time the filer opens the thread after the reply. Every Open lands on one place — the
  notice's Open and My reports' Open both go to `#t=<code>` (`report.rs` `TICKET_PAGE`), as
  does *Your posts* — so the thread view's own `GET /t/<code>` sends `?open=1` and the
  background reads (`report_check`, Refresh, `checkMine`) do not. The privacy line from R1
  covers it. The only limit: it rides the page publish that the admin page needs anyway.
- **R3 — A worker change while the app is live. His call, 2026-10-26: A.** His ask of 2026-10-26 (admin.js, the
  Inbox) was no worker change while the app is live. This one is: the same worker serves the
  mint (`/token`), sign-in and `/update`, so a broken deploy reaches every user. DeetsSupport
  holds no sockets, so a good deploy drops nothing. A (recommended): deploy it with the
  guards — the change sits in `handleTicket` only, the stamp is never awaited, `wrangler dev`
  first, then `/health` and `/token` checked after, `wrangler rollback` ready. B: hold it for
  the next worker change and deploy both together. (Reading Workers Logs by hand needs no
  deploy, but it puts nothing on the admin page, so it is not an option here.)

---

## The archive — LIVE 2026-10-30 (worker version 0dfc4b0d, site f36fc01)

His ask, 2026-10-30: "a D1/R2 archive and move all deleted (and future deleted) posts there
… so I can keep track of things like ticket counts and such historically as we get more
users."

**His calls (2026-10-30):**
- **What it keeps: the whole post, for good** (1B). The post row, the whole thread (replies,
  his replies, members' comments, hidden ones too), the polls, their options and their votes.
  The other choices were the post for 90 days and then the counts only, or the counts only.
- **No "Delete for good"** (2B). If a post must go for real (a secret pasted into it), he
  deletes the archive row by hand: `npx wrangler d1 execute deets-support --remote
  --command "DELETE FROM archived_posts WHERE code = '<code>'"`.
- **History on the admin page** (3A), as a first draft for him to design; his longer-term
  wish is the forum page ("The forum page" below).
- **The local test runs the site too** (4A): DeetsMusic `npm run dev:app -- --support-local`
  (DeetsMusic DEBUGGING.md § A local support worker).

**Posts deleted before 2026-10-30 are gone.** The worker kept nothing. D1 Time Travel can
only roll back the whole live database, which would erase every post and vote since, so the
history starts on the day this deploys.

**What Claude decided inside his calls:**
- **D1, not R2.** A table `archived_posts` in the same database
  (`migrations/2026-10-30-archive.sql`, also in `schema.sql`). In the same database, the copy
  and the delete run in one batch, which D1 runs as one transaction: if the copy fails, nothing
  is deleted. It is also what SQL can count. R2 stores files; a post has none.
- **The row:** the facts as columns, for counting (app, kind, state at the delete, public,
  source, `meta.version`, title, interest, filed, updated, `deleted_at`, `deleted_by`, and the
  counts of thread rows, his replies, comments, polls and votes), then `post` and `thread` as
  JSON. `deleted_by` is `owner` today; `poster` once a poster can delete ("Editing posts").
- **One SQL statement** makes the copy (`ARCHIVE_SQL` in `src/index.js`), first in the
  delete's batch. It reads the rows by the same `code` the deletes use.
- **Only post deletes are archived**, as he asked. A comment deleted on its own
  (`DELETE /admin/replies/<id>`) is still deleted for good; under a deleted post, every
  comment goes into the copy.
- **The reporter's code gives 404** after a delete, as before, for every caller but the
  thread view (next).

**The poster's view (his ask, 2026-10-30):** the poster's link (`#t=<code>`, the app's Open)
shows the archived post instead of "No post matches this link". The thread view asks
`GET /t/<code>?open=1&archive=1`; for a deleted post the worker answers from the archive
(`archivedTicket`): the post, the thread without its hidden rows (the owner sees those too),
and `archived: { deleted_at }`. No polls, no read marks. The page shows a *Closed* chip in
place of the state, *Closed {date}* in the meta line, one line saying it is no longer on the
boards, and no reply box. (His call the same day: "Removed" read as clinical, so the poster
sees *Closed*; the strings keep the `ticketRemoved*` keys. The app's My reports still says
*Removed*.) There is no owner menu on it. **Only `archive=1` gets it:** the app's status reads (every
installed version) still get the 404, which My reports reads as *Removed*; an old install
would otherwise take a deleted post for a live one.

**The routes (owner only, `GET`):**
- `/admin/archive?app=` — the deleted posts, newest delete first, without the JSON (up to 500).
- `/admin/archive/<code>` — one deleted post: the facts, `post` and `thread` parsed.
- `/admin/history?app=` — `filed`: rows of month × kind × source with `live` and `archived`
  counts (by the month it was filed); `deleted`: rows of month × kind with `n` (by the month of
  the delete). A delete never takes a post out of the counts.

**History on the admin page** (`#history`, the fifth tab, `showHistory` in `admin.js`), laid
out like the Inbox tab (his ask, 2026-10-30: "neaten it out so its more elegant and usable as
a dashboard"): three tiles (*Posts filed* all time with the bugs / suggestions split;
*Deleted* with its share; *Filed this month* with the app / website split), the last 12
months as stacked columns (bugs, suggestions; the Inbox's weekly chart), every month with its
split under *Table*, then the deleted posts in **DeetsLeague's match row** (his ask, the same
day: "the same style we use for DeetsLeague matches"; `league.js` `renderMatches`, the
`.lol-match` classes used as they are): a card whose top row is one button, the title with
the kind and source, then a facts line (filed, version, replies, ▲) on the left; the state
at the delete and *Deleted {date}* on the right; a hover shade. A click opens the post's text
and its thread under a hairline (`.dm-archive__body`, laid out like the match's scoreboard),
read once. The strings are his call "remove the [ph]s
everywhere" (`history*`, `ticketRemoved*` in `strings.js`). `?mock` answers both routes from
the mock's own archive (a mock delete archives too).

**The app's My reports** (DeetsMusic `settings-card.ts`, his ask the same day): the open
reports first, then a *Resolved* fold (shut until opened; the section headers' chevron and
count) holding every report whose last read state is closed, fixed, won't fix or removed
(gone). A resolved report has no Close; its rows slide in when the fold opens (`enterRows`,
a section fold's motion). His calls, the same day: resolved reports **stay until cleared**
(right-click › Clear; the one-day expiry of 2026-09-14 is gone, the list keeps its cap of 100
on each send), and a removed (gone) report reads **Closed** in the app too.

**Deploy (his call; DeetsSupport holds no sockets, so a deploy drops nothing):**
0. The privacy page's new DeetsMusic paragraph (written 2026-10-30), published first ("Editing
   posts" › The privacy page): the worker now keeps a signed-in poster's account id.
1. `npx wrangler d1 execute deets-support --remote --file=migrations/2026-10-30-archive.sql`
   FIRST. It makes the archive table and four columns (`replies.edited_at`,
   `posts.edited_at`, `posts.uid`). A worker deployed without it: every delete fails whole
   (nothing is lost); thread reads, edits' stamps and intake fall back and keep working.
2. `npx wrangler deploy` in DeetsSupport; then `/health` and `/token` answer 200.
3. Publish this site (the History tab, the owner menu and Edit, the closed post's page,
   `deetsmusic.js`'s local-worker switch, `account.js`'s local owner).

**Desk test** (run by Claude 2026-10-30 on a local worker, through the real routes): a post
filed in the app's shape with `meta.version`, a reply and a status set, then a delete. After:
`/t/<code>` 404; `/admin/archive` lists it with `replies 1, owner_replies 1, version 1.2.1`;
`/admin/archive/<code>` has the body and the thread; `/admin/history` still counts it, now as
`archived`, with one delete that month; the routes answer 403 with no owner cookie. The copy
SQL alone was run on a post with a reply, a comment, a poll, an option and a vote: every count
right, and the thread nests as real JSON. Open: the admin page's tab on the live site after the
deploy (his eye; the owner cookie never reaches localhost).

### Local testing — BUILT 2026-10-30

His asks, 2026-10-30: test the forum from the app's side with no live post; then, on the local
site, use the owner tools without his Google sign-in (which never returns to localhost), on
real data, and reply as himself or as a user, back and forth.

- **The run:** DeetsMusic `npm run dev:app -- --support-local` starts the real DeetsSupport
  worker on a local D1 (port 8790 up) and this site's `scripts/dev.js` (8787 up), passing it
  `DEETS_SUPPORT_URL` and `DEETS_SUPPORT_SECRET` (a secret made for that run only).
- **The page:** with those set, `dev.js` puts `/__support/env.js` first in every page's
  `<head>`. It sets `window.DEETS_SUPPORT_LOCAL`, and `deetsmusic.js` and `admin.js` read that
  worker. On deets.solutions the variable never exists.
- **Sign-in is the switch.** `account.js` signs in as the **local owner** ("Aditya (local)")
  through `/__support/owner`, which sets a `ds_sess` cookie for localhost signed with the run's
  secret. The worker reads it as the owner; a cookie ignores the port, so it reaches the
  worker too. Signed in, you are Aditya: the boards' owner menu, a thread's reply as Aditya,
  the admin page (Inbox, History). Signed out, you are any visitor; a report's `#t=<code>` link
  replies as its poster. Your live sign-in is never read, copied or needed.
- **Real data:** DeetsMusic `npm run support:pull` copies the live database's rows into the
  local one (`wrangler d1 export --remote --no-schema`, a read). Nothing on the local site can
  write to live. The copy replaces every local row, test posts included.
- DeetsMusic DEBUGGING.md § A local support worker has the app side and the commands.

---

## The forum page — an idea (his ask, 2026-10-30)

His words: "I want to create a whole page at deets.solutions/deetsmusic/forum where users and
me can get a better view of everything going on rather than being at the bottom of the main
page."

- **Today** the boards (suggestions and issues) and the threads sit at the bottom of the
  DeetsMusic page (`deetsmusic/index.html`, `deetsmusic.js`), and his own view is the admin
  page's Inbox and History.
- **The idea:** a page of its own at `/deetsmusic/forum/` for everyone, with more room for the
  boards, the threads and what is going on. His own tools (the Inbox, History) may live there
  for him when he is signed in, or stay on the admin page.
- **Not designed.** He leads the page's design ("The page" above). Open questions for that
  pass: what moves off the DeetsMusic page and what stays (a link, a short list?); what a
  visitor sees first (newest activity, most wanted, by state?); whether History's counts are
  public there (counts only, never a deleted post's text); and the thread page's address
  (`#t=` and `#p=` today, which the app's Open and every saved link use).

### Deets posts: polls and suggestions every install receives — DESIGNED 2026-10-30, not built

His ask, 2026-10-30: "how I can send out a poll to be answered in app or a general suggestion
filed by Deets that everyone receives, we can doc it in with the forum page rebuild." It builds
on DeetsMusic `docs/ideas/owner-polls.md` (2026-10-27: what existed, the open questions; his
first poll is interest in voice capability).

**His calls (2026-10-30):**
- **D1 A — one record.** A Deets post is a forum post: he writes it on the admin page (a poll
  or a suggestion), it is pinned at the top of the forum page, and the app receives the same
  post. One record, one result count, two windows.
- **D2 A — an app answer under a per-poll random key.** The app's first answer makes a random
  key for that one poll, kept on that PC; the answer is stored under it, so the user can change
  it and an honest install counts once. The key joins to nothing: not another poll, not the
  usage counts, not the PC (the `usage_seen` keys are the precedent, DeetsMusic USAGE-COUNTS.md
  §12.9 A4). A script can still make keys, so an app count is interest, not a ballot; the admin
  page shows app answers apart from signed-in website votes (the board polls' honest ballot).
- **D3 A — a toast once, then the Updates panel.** The first time the app sees a post, one
  toast: "Deets asks: …" with Answer and Not now. The post then stays in the Updates button's
  panel with the New dot until it is answered or ends. It interrupts once, never twice.
- **D4 A (his call, 2026-10-30): a signing key in his browser** — of the three below. How far
  the app trusts what the worker sends. His question first: can it rely on
  his sign-in? His sign-in guards who can *write* a post (`OWNER_UID` on every `/admin/`
  route). It does not guard what the worker *serves*: a takeover of the worker (a leaked
  Cloudflare token, a bad deploy) needs no sign-in, and `SESSION_SECRET` is shared with
  DeetsAccounts, so a leak from either worker forges his cookie (the local test setup signs one
  the same way). The options, with the text limits below under all of them:
  - **A (recommended): a signing key in his browser.** The admin page makes a key once
    (WebCrypto, non-extractable, in the browser's storage); the app has the public key built
    in; each post is signed in the browser and checked by the app. One click to post; a worker
    takeover or a leaked secret cannot forge a post. Cost: the key lives in that browser on that
    PC; a new one reaches users by an app update, or by a hand-over signed with the old key.
  - **B: his sign-in only.** The app trusts the worker.
  - **C: sign with a command on his PC** (CSP.md §7's method). Not one click.

**What follows (no choice in it):**
- **The text limits:** plain text; a button goes only to deets.solutions or to a place in the
  app (a card, a Settings row, a Compass verb); a picture only from our own host.
- **Delivery:** at launch, on the `/config` read the release app already makes, and every 6 h
  while it runs (the reply check's rhythm). No socket, no new connection.
- **A *seen* count follows the usage-counts switch;** an answer is the user's own click and
  does not.
- **Results on the admin page:** per answer, app answers and website votes apart, by version.

### Pictures on posts — DESIGNED 2026-10-30, not built

His ask, 2026-10-30: "attach screenshots / images to posts so I can convey to users certain
things are available (or not)".

- **His call P1 A: he attaches publicly; users attach privately.** His pictures show to
  everyone, on the forum and in the app (a Deets post, a reply, an edit). A user may attach a
  screenshot to a report from the app or the site; only Aditya and that poster see it, unless
  he chooses to show it.
- **Storage:** a new R2 bucket of its own (not `deetsmusic-releases`), served from
  `support.deets.solutions/img/<id>`; a private picture answers only to the post's code or his
  cookie. The app's CSP (`tauri.conf.json` › `img-src`) and this site's (`_headers` ›
  `img-src`) each gain that one host.
- **Limits:** PNG, JPEG or WebP, about 2 MB. The app and the site re-save each picture before
  it is sent, which drops hidden data such as GPS location.
- **A deleted post keeps its pictures** with its archive copy (his call 1B: the whole post,
  for good).

## Editing posts — an idea (his ask, 2026-10-30)

His words: "I want to be able to edit my posts (deets editing his post, and ways for users to
do so within 2 hours of posting as well and an option for them to delete it which can archive
it if so)".

- **His replies — LIVE 2026-10-30.** Right-click his own reply on a post's page
  › **Edit**: the text becomes the reply box's field with Save and Cancel (Escape cancels,
  Ctrl+Enter saves). `PATCH /admin/replies/<id> {body}` changes an `owner` row only (403 on
  anyone else's words) and stamps `replies.edited_at` (in `migrations/2026-10-30-archive.sql`;
  the worker reads it with a fallback, so a deploy before the migration still reads every
  thread). Every reader sees *edited* beside the date; the archive copy keeps `edited_at`.
  Tested on the local worker: his reply edits and shows *edited* on a public read; a poster's
  reply answers 403.
- **The owner menu on a post's page — LIVE 2026-10-30.** Right-click the post on its own page
  (`#t=` or `#p=`) for the boards' menu: Status, Hide / Show, Delete (Reply is left out: the
  box is on the page). A change reloads the page; a delete returns to the boards. `#p=` takes
  the code from his board list.
- **His edits of any post — LIVE 2026-10-30 (his call 1A).** A post has no
  account behind it, so "my posts" could not be told apart; his call: he edits any post's
  title and text, never silently. The owner menu's **Edit** (on the post's page; from a board
  it opens the page and starts there) turns the title and text into the post form's fields
  with Save and Cancel. `PATCH /admin/posts/<code> {title?, body?}` keeps the intake's title
  rules (10 words, 120 characters) and stamps `posts.edited_at`; every reader's meta line
  shows *Edited by Aditya {date}* (`postEditedAt`, read with a fallback). Tested locally:
  the edit and the stamp; an 11-word title answers 400 `title_words`.
- **Who filed it — LIVE 2026-10-30 (his call): `posts.uid`.** A post filed on
  the website while signed in to DeetsAccounts keeps that account's id (the form now sends
  the cookie); a signed-out post and every app post keep none. Never sent out. It is for
  what comes next: a poster editing or deleting their own post. His question, the same day:
  should the app send its own install id? No such id exists, by his rule (DeetsMusic
  USAGE-COUNTS.md §2, "No ID"), and the reply notices do not need one: each install keeps its
  posts' codes and asks the worker about them; the worker never reaches an install. Tested
  locally: a signed-in post keeps the id; an anonymous one has none; a read never shows it.
- **The privacy page — DONE 2026-10-30 (his OK of the draft).** `privacy/index.html` said "Posts on the DeetsMusic
  page are anonymous … There is no account", and "If this ever starts storing more than the
  above, this page gets updated first." `posts.uid` stores more, so his new wording for that
  paragraph had to go live before the worker does. The new paragraph is his OK of Claude's draft:
  signed-in posts keep the opaque ID, never shown; app and signed-out posts are tied to none.
- **A poster edits their post within 2 hours** of posting: the title and the body. The code is
  the poster's credential (the app keeps it in My reports; the site in *Your posts*), so the
  edit rides it, as Close does (`POST /t/<code>/close`).
- **A poster deletes their own post**, and the delete goes into the archive
  (`deleted_by = 'poster'`, "The archive" above).
- **Not designed.** Questions for that pass: whether a member edits a comment the same way
  (it carries a DeetsAccounts sign-in, not a code); whether an edit shows as edited and keeps
  the first text (in the archive, or a history table); whether the 2 hours count from the post
  or from the last edit; whether a poster's delete is allowed after he replied; the app side
  (My reports' right-click: Edit, Delete) and the site side (*Your posts*); and what an edit
  does to `+1`s and polls already on the post.

---

## Threads — planned 2026-09-15; steps 1–4 BUILT, none deployed

Aditya's call, 2026-09-15: clicking a card on Suggestions or Known issues
opens that post's own page, and it works like a forum — signed-in people
leave thoughts under it. **Build is set for the evening of 2026-09-15.**
Layout and every string on the thread page are his; Claude adds `[ph]`
placeholders only.

### The leak this had to fix first

**Closed in code 2026-09-15 (step 1). Still live until the migration runs and
the worker is deployed** — see "Shipping step 1" below.

A post's `code` is its credential, but the public lists handed it out:
`PUBLIC_COLS` (DeetsSupport `src/index.js`) starts with `code`, and both
`GET /posts` and the mock's `pub()` return it. So anyone with devtools can,
for any **public** post:

- close it (`POST /t/<code>/close`, `handleClose`),
- reply as the reporter (`POST /t/<code>/replies`, `handleReply`),
- read its `meta` — version, log tail (`GET /t/<code>`, `handleTicket`).

The page needs *some* id per card for ▲, which is why `code` leaked. The
fix is the id split below, and the thread page needs it anyway.

### Two ids

| | `pid` (new, public) | `code` (existing, secret) |
|---|---|---|
| Who has it | everyone — it's on the board | the poster ("Your posts") |
| Grants | read the thread, ▲, comment (signed in) | all of that, plus close the post, reply as reporter, see `meta` |
| Page URL | `#p=<pid>` — safe to share | `#t=<code>` — fragment only, as now |

- `pid`: new `posts` column, random from `crypto.getRandomValues` like
  `code` (never a counter), unique index, backfilled for existing rows.
- Public lists (`GET /posts`) send `pid` and **drop `code`**. The owner's
  `/admin/posts` may keep both.
- ▲ (`POST /interest`) keys by `pid`. `deets-dm-interest` in
  `localStorage` is keyed by code today — migrate it or accept one reset.
- `GET /p/<pid>`: public posts only (404 on hidden), **no `meta`, no
  `source`**, plus its visible replies and comments.
- The page's `route()` gains a `p=` branch beside `t=`; `renderTicket`
  gets a read-only mode (no close, no reporter reply box) for `#p=`.
- A hidden post has no public page. Only its code holder and the owner
  see it.

### Comments need a DeetsAccounts sign-in

- `POST /p/<pid>/comments` verifies `ds_sess` exactly as the owner routes
  already do (shared `SESSION_SECRET`, 30-day expiry), but accepts **any**
  valid account, not just `OWNER_UID`. No cookie → 401, and the page shows
  a sign-in prompt in place of the box.
- Same guards as replies: allowlisted Origin on writes, `POST_RL`, body cap,
  JWT-shape reject, `KILL_BOARDS`, and comments count toward the intake
  breaker.
- The cookie is `SameSite=Lax` on `deets.solutions`; `support.` is the same
  site, so `credentials: "include"` carries it (the owner menu already
  relies on this). It never reaches localhost: on `?mock` everyone is
  signed in, as everyone is already the owner.
- The poster's own replies through `#t=<code>` stay anonymous.

### Names

No new name field. The profile already has one: DeetsAccounts'
`display_name` (editable on /profile/) and `color`.

- DeetsSupport has its own D1 and cannot read DeetsAccounts'. **Store the
  name and colour on the comment at post time.** **Settled 2026-09-15: the
  page sends them.** DeetsAccounts' session payload is `{u, e, iat}` — no
  name — so the claims were never an option. The page sends what
  `DeetsAccount` (its own `/me`) gave it, capped at DeetsAccounts' own 24
  characters and checked against the `#rrggbb` shape. Renaming later does
  not rewrite old comments.
- **That the name is client-supplied costs nothing real**, for the reason
  below: it proves nothing either way.
- **The name proves nothing.** Anyone can rename themselves "Aditya".
  Aditya's comments carry `author = 'owner'`, set only by the `OWNER_UID`
  check, and the page marks them from that, never from the name.

### Storage

**Settled 2026-09-15: widen `replies`.** A comment is a reply with an account
behind it, so one table gives one thread in one chronology, one `hidden` flag
the whole thread obeys, and one thing for the intake breaker to count — it
already counts `replies`. `author` takes a third value, `'member'`, and
`migrations/2026-09-15-comments.sql` adds the columns:

```sql
-- author: 'owner' | 'reporter' | 'member'   (member = signed-in account)
uid          TEXT,              -- DeetsAccounts id; NULL for reporter replies
name         TEXT,              -- snapshot at post time
color        TEXT,              -- snapshot at post time
hidden       INTEGER NOT NULL DEFAULT 0

CREATE TABLE blocked (
  uid          TEXT PRIMARY KEY,
  created_at   INTEGER NOT NULL
);
```

Store as text, render as text, like everything else here.

### Owner moderation of comments

Extends the existing right-click menu to each comment on a thread page:

- **Hide / Show** — the `hidden` flag; hidden comments stay visible to the
  owner, dashed, like hidden posts.
- **Delete** — two clicks, a real delete.
- **Block account** — inserts into `blocked`; that uid's comments are hidden
  and its new ones refused (403). Only possible because comments carry an
  identity; posts never can. **Lifting a block does NOT unhide what it hid**
  — he hides comments by hand too, and a sweep would undo that. Show is
  per-comment. Block appears only on a row that carries a `uid`, which is a
  member's comment and nothing else.

New routes under `/admin/` (cookie + `OWNER_UID` + allowlisted Origin), and
matching handlers in `mock.js` so `?mock` speaks the same shapes. `?mock`'s
owner flag now follows the SIGN-IN rather than being a constant, so signing
out in the page is the one local way to see what a stranger is sent.

### Build order

1. **The id split** — `pid` column + backfill, public lists send `pid` not
   `code`, ▲ by `pid`, mock mirrored. Ships alone: it closes the leak.
   **BUILT 2026-09-15**, not yet deployed.
2. **Thread page, read-only** — card click → `#p=<pid>`, `GET /p/<pid>`.
   **BUILT 2026-09-15**, not yet deployed. One renderer serves both views;
   `#p=` drops the privacy chip, the "keep this link" line, the reply box and
   the `remember()` call, and labels the reporter as a stranger. A card whose
   post is HIDDEN links to `#t=<code>` instead — it has no public page, and
   only the owner ever sees one on a board.
3. **Signed-in comments** — the route, the storage, name + colour snapshot,
   owner mark. **BUILT 2026-09-15**, not yet deployed. `POST /p/<pid>/comments`
   takes any valid `ds_sess` plus an allowlisted Origin; a hidden post takes no
   comments, since it has no public page. The `blocked` check ships with it, so
   a block bites the moment step 4 writes one rather than a deploy later. One
   form serves both views — the reporter's reply on `#t=`, a comment on `#p=`,
   and signed out the door to signing in stands where the box would.
4. **Moderation** — Hide / Show / Delete / Block in the right-click menu.
   **BUILT 2026-09-15**, not yet deployed. `PATCH`/`DELETE /admin/replies/<id>`
   and `POST /admin/block`. The owner's thread read is the only one that
   carries `uid` and `blocked`, because his menu is the only thing that acts
   on them. Delete and Block each take two clicks, like the post menu's.

Each worker step: deploy, then the mint-host smoke from "Decisions already
made".

### Copy

His pass, in chat 2026-09-15: 17 strings, zero `[ph]`. Four of Claude's drafts
were his own lines said twice and were **collapsed into the originals** rather
than reworded — a thread that cannot be found reuses `ticketMissing`, one that
fails to load reuses `ticketFailed`, a row he hid reuses `tagHidden`, and
`commentSignin` is BOTH the prompt under the box and the worker's 401, because
it is one sentence either way. The one genuinely new byline is `authorPoster`
("Poster"): on `#t=` that row says "You", and on `#p=` it is not you.

### Shipping step 1

Order matters, and it is the reverse of what you would guess:

1. **The migration first.** `npx wrangler d1 execute deets-support --remote
   --file=migrations/2026-09-15-pid.sql`. The deployed code inserts into `pid`
   and selects it; without the column every post and every ▲ answers 500.
2. **Then the worker** (`npx wrangler deploy`), then the mint-host smoke.
3. **Then the site**, a minute later. `GET /posts` sits in a 60 s edge cache,
   so for up to a minute after the deploy a colo can still serve the old shape
   — posts with a `code` and no `pid`. The new page would render those with
   `data-pid="undefined"` and its ▲ would 404 until the cache turned over.
   Waiting a minute costs nothing; the old page in the meantime is the page
   that is already live.

The transition is one-way on purpose. `POST /interest` still honours a body
carrying `code`, so a tab opened before the deploy keeps voting until it
reloads; nothing else does. `deets-dm-interest` in `localStorage` held codes
and now holds pids, so everyone's first ▲ after the split is free. That is the
"accept one reset" branch of the plan: the migration cannot be written, because
the page no longer learns the code of a post it did not send.

Every code that has sat on a public board since 2026-09-11 should be treated as
known. What that bought was always bounded — close the post, reply on it as its
reporter, read the `meta` its reporter sent — and whether any of it happened is
not recorded either way; the boards keep no access log.

### Next step — a thread's size on its card

**Proposed, not built. His call on whether it earns the space.**

A board card gives no sign a thread exists. You click a card to find out, and
five of the six seeded mock posts have something and one does not — live, the
ratio will be worse, and most clicks will land on nothing. A count on the card
is what turns the boards into something worth browsing.

What it takes, end to end:

- `GET /posts` returns a `comments` count per post. A correlated subquery
  (`SELECT COUNT(*) FROM replies r WHERE r.code = posts.code AND r.hidden = 0`)
  is one more column on a query that already runs behind the 60 s edge cache,
  so it costs nothing per view — but `replies_thread` is `(code, created_at)`
  and this wants `code` alone, which that index already serves as a prefix.
- The count must **exclude hidden rows**, and the owner's `/admin/posts` may as
  well send the true one. Two different numbers for the same post is fine; only
  he sees the second.
- ⚠ **None of the three write paths drops the board cache today.**
  `handleReply`, `handleComment` and the owner's `/admin/posts/<code>/replies`
  all call `tripIfFlooded` and stop there — correct as it stands, because a
  reply changes nothing on a card. The count is what makes that a bug: a new
  comment would not show for up to 60 s, and the owner's own reply would look
  lost. **Add `dropBoards(ctx, app)` to all three in the same change**, and
  note that the admin reply handler has no `app` in hand yet.
- The card shows it beside the date in `.dm-post__foot`, and a post with none
  shows nothing rather than a zero.
- `mock.js` mirrors the column, and its seed already has the spread to show it.

Two smaller ones behind it, both his call:

- **A thread's own link.** `#p=<pid>` is shareable but nothing offers it except
  the browser bar; the page has a Copy link button on `#t=` already.
- **Sort or filter by discussion.** Only worth it once the count exists, and
  only if the boards get busy enough to want it.

---

## Polls — LIVE 2026-09-16

His call, 2026-09-15: a commenter can put a **poll** on a thread, either under
their comment or instead of one. People add options, vote for what they want,
and the whole thing moves as the votes land. A board card shows
that a thread HAS a poll, beside the comment count from "Next step" above.

**LIVE 2026-09-16.** Built and committed 2026-09-15 (site `74474d4`, worker
`043b3b0`), against the five answers at the bottom; his visual pass produced the
cards, the button grouping and the control scale below, and his copy pass left
**zero `[ph]`**. Migration run on the remote D1 and the worker deployed
(version `42d0c431`), in that order, with the site already out. Smoke-tested
live: `GET /posts` carries the `polls` flag, a thread reads clean, all three
poll routes answer `signin` rather than 404, and `/admin/poll-options/` answers
`owner`. What follows is what the code does.

### Why a poll can be an honest ballot when ▲ cannot

The boards already have a counter, and it is deliberately NOT a vote:
"Interest, not votes — no identity means no honest ballot" ("Interest" above,
and the comment over `handleInterest`). The number is a signal, never a count a
decision leans on.

A poll is the opposite: it is a ballot, and it is worth having precisely
because it can be honest. **Comments already carry an identity** (step 3 of
"Threads"), so a poll built on top of them inherits one:

- **Voting needs a DeetsAccounts sign-in**, exactly as commenting does. A
  signed-out visitor sees the poll and its results, and the vote controls are
  replaced by the same sign-in prompt the comment box uses.
- **One vote per account per poll**, enforced by the primary key, not by
  `localStorage`. Changing your mind rewrites the row rather than adding one.
- A **blocked** account's votes drop out of the counts the same moment its
  comments are hidden. Only possible because a vote has a uid on it.

That difference is the whole reason this is worth building, and it is the line
to hold: ▲ stays anonymous and stays a signal; a poll is signed and counts.

### A poll hangs off a comment

Not a new kind of thread row — a poll belongs to one. That keeps everything
"Threads" already settled:

- **The comment's body is the question.** A poll "in place of a comment" is a
  row whose body is just the question. One text field, rendered as text.
- **One moderation unit.** Hide the comment and the poll goes with it; delete
  it and the poll and its votes go too. The owner's right-click menu needs
  nothing new.
- **One identity.** The poll's author is the row's `uid`, `name` and `color`,
  snapshotted at post time like any comment.
- **A reporter's reply can never carry one.** `#t=` needs no account, so there
  is no identity to hang a ballot on. Polls live on `#p=` and nowhere else.

### Storage

Three tables. `polls` is keyed by the reply it belongs to, so the join is the
one that already exists.

```sql
CREATE TABLE polls (
  id           INTEGER PRIMARY KEY,
  reply_id     INTEGER NOT NULL REFERENCES replies(id),   -- the comment it hangs off
  code         TEXT NOT NULL REFERENCES posts(code),      -- denormalised: the thread read filters by it
  multi        INTEGER NOT NULL DEFAULT 0,                -- one pick or several; set at creation, never after
  closed       INTEGER NOT NULL DEFAULT 0,                -- the author's own act; the post's state closes it too
  open_options INTEGER NOT NULL DEFAULT 1,                -- anyone signed in may add one
  created_at   INTEGER NOT NULL
);
CREATE UNIQUE INDEX polls_reply ON polls (reply_id);      -- at most one poll per comment
CREATE INDEX polls_thread ON polls (code);

CREATE TABLE poll_options (
  id           INTEGER PRIMARY KEY,
  poll_id      INTEGER NOT NULL REFERENCES polls(id),
  text         TEXT NOT NULL,
  uid          TEXT,                  -- who added it; the author's own are the poll's uid
  hidden       INTEGER NOT NULL DEFAULT 0,   -- owner moderation, exactly like a hidden comment
  created_at   INTEGER NOT NULL
);
CREATE INDEX poll_options_poll ON poll_options (poll_id, created_at);

CREATE TABLE poll_votes (
  poll_id      INTEGER NOT NULL REFERENCES polls(id),
  uid          TEXT NOT NULL,         -- DeetsAccounts id — the ballot IS the identity
  option_id    INTEGER NOT NULL REFERENCES poll_options(id),
  created_at   INTEGER NOT NULL,
  PRIMARY KEY (poll_id, uid, option_id)   -- one row per pick
);
CREATE INDEX poll_votes_option ON poll_votes (option_id);
```

**One row per pick, in both modes.** Single-choice can no longer be the primary
key, so the worker enforces it: a vote deletes that account's rows for the poll
and inserts the new set, and a single-choice ballot carrying two options is a
400. One vote per account per poll survives as a rule; it just moves from the
schema into the route.

Caps to enforce in the worker, in the shape the other caps take: 2 options
minimum at creation, 6 maximum **including the ones voters add**, and an
option's text capped like a title rather than a body. A poll on a hidden post
is unreachable, since the post has no page.

**Closed is two flags OR'd.** `closed` is the author closing it by hand. The
thread closes it too: once the post's `state` is `fixed`, `wontfix` or
`closed`, its polls stop taking votes and stand at their final counts. The
worker computes that on read — no per-poll date, and no new cron work.

### Wire

- `GET /p/<pid>` — a row that has a poll gains one:

  ```
  poll: { id, closed, closed_state, multi, open_options, yours,
          options: [ { id, text, votes } ],   // + hidden, uid for the owner
          mine: [ <option id>, … ] }         // this viewer's picks; [] if none
  ```

  `closed` is the OR'd value, so the page never has to know the post's state to
  render the poll; `closed_state` says which of the two closed it, because
  "closed by its author" and "closed because the thread is settled" are
  different sentences and only the first can be reopened. `yours` answers
  "may I close this", which the page cannot work out for itself — a member is
  never sent another row's uid. `votes` is a `GROUP BY` over `poll_votes`, minus blocked
  uids; hidden options drop out entirely. `mine` needs the session, which
  `GET /p/<pid>` does not read today — it reads the cookie only to decide
  `owner`. Extend that to "who is this", not "is this him".
- `POST /p/<pid>/comments` — accepts an optional `poll: { options: [text, …],
  multi, open_options }` beside `body`. One request, so a comment and its poll
  cannot half-land.
- `POST /poll/<id>/vote` — `{ options: [id, …] }`, the **whole ballot**,
  replacing whatever that account had; `[]` takes the vote back. The page
  sends it on Vote, not on a tick, so this is one request per mind made up.
  It answers with the fresh counts and `mine`, so it is also one request
  rather than a thread reload. Rejected if
  the poll is closed, if a single-choice poll gets more than one, or if an id
  is not this poll's. Needs `ds_sess`, an allowlisted Origin, `POST_RL`, and
  the `blocked` check; `KILL_BOARDS` covers it like every other POST.
- `POST /poll/<id>/options` — any signed-in, unblocked account, while
  `open_options` is on and the poll is open, up to the 6 cap. Adding an option
  is not a vote; you still have to pick it.
- `PATCH /poll/<id>` — `{ closed }`, the poll's author or the owner. `multi`
  and `open_options` are fixed at creation and have no route.
- `PATCH /admin/poll-options/<id>` — `{ hidden }`, **owner only**. It lives
  under `/admin/` rather than beside the other poll routes so that
  `handleAdmin`'s one owner check covers it, like every other owner route. An open option list
  is a moderation surface, and this is the row that pays for it: without it,
  anyone signed in can write text onto someone else's poll with nothing to take
  it down. It belongs in the same right-click menu as "Owner moderation of
  comments", and a hidden option's votes leave the counts with it.
- `GET /posts` — gains `polls`, a count or a flag, alongside the `comments`
  count from "Next step". Make it a **flag, not a tally**: a card says a thread
  HAS a poll and never how the vote is going. That keeps votes out of
  `dropBoards` entirely — the flag only changes when a poll is created or its
  comment is hidden, and both already drop the cache. A card's poll state
  cannot go stale because nothing a voter does can change it.
  **Do not `dropBoards` on a vote.** It is the one thing here that could
  actually cost money: a vote every few seconds keeps the 60 s cache
  permanently empty, and every board load then re-reads up to 400 post rows
  against a 5M-rows-a-day ceiling. Adding an option is a different matter
  — it is rare, and it changes nothing a card shows either, so it does not
  drop the cache.

### The page

Composing (under the comment box, on `#p=` only, signed in):

- **"Add a poll" stands beside Send** — the poll rides the comment, so the two
  buttons belong on one row — and the editor drops down under the pair: two
  empty rows to start, an add-a-row button up to the cap, and each row
  removable. **A one-or-several toggle sits in the editor**, the only place
  `multi` is ever set. Sending is still one Send (his call, 2026-09-15).
- The editor's rows appear and leave the way `animateClamp` already does it:
  height carries the motion, `--dur-med` and `--ease-ui` carry the timing, and
  `REDUCED` skips straight to the end state. Nothing new invented.

Reading and voting:

- **Options are cards side by side, not bars** (his call, 2026-09-15). Each
  carries its label, its count and its share as a percentage. **Four are in
  view; past four the row scrolls sideways** rather than shrinking every card,
  so a six-option poll reads the same as a three-option one. On a narrow
  screen the card's floor wins and the scroll does more of the work.
- **Most votes first**, and ordered ONCE, when the thread loads. A repaint
  never re-sorts: a card that reordered itself under the cursor as a vote
  landed would move the thing just clicked. A tie keeps the order the options
  were added in.
- **The counts are there from the first look** — the card shows them whether or
  not you have voted. The animation is the vote landing, not a reveal.
- **Picking is local; one Vote sends the ballot** (his call, 2026-09-15).
  A click moves the draft and nothing leaves the page; Vote posts the whole
  thing once, and is off until there is something unsent. Unpicking everything
  and pressing Vote takes the vote back. So a several-pick poll costs ONE
  write however long somebody spends making up their mind, and a dropped
  request costs the press, never half a ballot. Measured on the mock: four
  clicks, zero requests; one press, one request.
- **The share is data, not a rule.** It rides an inline custom property the
  stylesheet reads — the same trick `--dm-who` uses for a commenter's colour —
  so no geometry and no hex goes into `main.css` (CLAUDE.md, "Never"). The card
  `color-mix`es that much fill into its own surface, so a busy option reads
  hotter without drawing a second shape, and a vote settles in rather than
  sliding.
- **Three kinds of control, three places** (his call, 2026-09-15). What you do
  with the poll leads the line under the cards: **Vote**. What only its author
  and the owner may do sits at the far end of that same line: **Close**, where
  nobody reaches for it by accident. What you may ADD to the poll is a
  different act from voting on it, so the **"add an option" box** goes below a
  hairline of its own. Signed out, the sign-in prompt stands where Vote would.
- That box **stands open** rather than unfolding from a button, which would
  shove the rest of the thread down the moment somebody reached for it. At the
  six cap it stays exactly where it is, disabled. Enter sends it.
- **One control scale inside a poll** (his call, 2026-09-15). The cards and the
  fields are 0.85rem, so the buttons are too — a cta's own 1rem beside a
  0.85rem field is what made Add read a size off. The buttons take the field's
  vertical padding and share its line-height, so a button and the box beside it
  come out the same height to the pixel (38), and a width floor keeps Vote and
  Add the same size as each other (96).
- **Nothing reflows mid-use** (his call, 2026-09-15). Every space a change will
  need is reserved before the change: the pick mark is in every card from the
  start and only fades in, the count and the share have floors under them and
  tabular figures above them so 9% and 100% take the same room, the editor's
  remove-row slot is held even at the two-row minimum, and the add-a-row
  button is disabled at the cap rather than taken away. Measured: a vote, a
  change of mind and taking it back move nothing — not the poll's height, not
  the thread's, not one card's position.
- Signed out: the cards and their counts show, and the sign-in prompt stands where the
  controls would — the same one the comment box uses.
- Closed: the controls go and the cards stay. Closed by its author and closed
  because the thread was fixed are different sentences and want different
  strings — both `[ph]`.

`mock.js` mirrors all of it. Its seed carries four: a one-pick poll with a
runaway option (89 / 2 / 8, so a 90%-vs-2% split has somewhere to be looked
at), a several-pick one holding an option a member added and your own seeded
vote, one the author closed, and one closed by its thread (`closed = 0`, on a
`fixed` post). Everything on the mock is the owner, so the per-option menu and
the hidden-option case can be seen without a second account.

### What it costs

Against the free-plan ceilings ([league.md](../league.md) keeps the table), polls
are cheap in the two places that usually bite and have exactly one amplifier
worth watching:

- **Worker requests (100k/day).** A vote is one POST. Even a poll that drew
  500 voters who all changed their minds twice is ~1,500 requests — 1.5% of a
  day.
- **Rows written (100k/day).** A vote is a delete plus an insert, each touching
  `poll_votes_option`, so ~4 write-units, and a several-pick ballot is that
  once per pick it lands on — **not once per click**, because the page holds
  the draft and only Vote sends it. The first build posted on every tick, and
  one person working through a 3-pick poll cost ~20 units and four requests;
  it is now ~10 and one. Thousands of ballots a day before this matters.
- **Rows read (5M/day)** is the one that scales with success. `GET /p/<pid>`
  grows by that poll's whole vote table, because the counts are a `GROUP BY`:
  a thread with 300 votes on it costs ~300 extra rows **per view**. Fine at
  a few hundred views; a thread that gets linked somewhere and takes 10,000
  is 3M rows on its own. **The lever, if a poll ever gets that big:** a
  denormalised `votes` count on `poll_options`, written by the vote route,
  which turns those 300 reads into 6. It is not worth building first — it
  costs a recount whenever an account is blocked or an option hidden — but it
  is the escape hatch, and the schema above does not have to change to take
  it.

Storage is nothing: a vote is ~40 bytes against 5 GB.

### What the build added to this design

Four things the design did not say, decided while writing it:

- **`closed_state` on the wire.** The page has to tell the two closes apart to
  say the right sentence, and to hide Reopen on a poll only the post can
  reopen.
- **`yours` on the wire**, for the same reason a member is never sent another
  row's uid.
- **The owner's hide is `PATCH /admin/poll-options/<id>`**, not a sibling of
  the other poll routes: `/admin/` is where one owner check already guards
  everything.
- **A new poll re-reads the board** from the page, because it changes the
  card's flag. A vote still does not, which was the whole point.
- **Every poll button is `.dm-textbtn`, never `.dm-link`.** `.dm-link` dresses
  an `<a>`: on a `<button>` it leaves the browser's own chrome showing, which
  is what put grey boxes down the first build's thread (caught in his pass,
  2026-09-15).

Checked before hand-off: the mock's poll routes against 29 assertions
(vote, change, take back, one-pick refusal, the 6 cap, duplicates, both
closes, the cascades), and every SQL statement in the worker against real
SQLite — the counts drop blocked accounts and hidden options, a deleted
comment takes its poll, and one comment can hold only one poll.

### Settled — his call, 2026-09-15

1. **Who adds options? Anyone.** `open_options` ships on. The cost is the
   moderation surface the first draft worried about, and it is paid for above:
   `poll_options.hidden`, an owner-only `PATCH /poll/option/<id>`, and a place
   for it in the right-click menu. That row is not optional — build it with the
   feature, not after it.
2. **Counts before voting? Yes, always visible.** Anchoring is accepted in
   exchange for a poll that reads as information to someone who is only passing
   through.
3. **One choice or several? The author picks, at creation.** A `multi` column,
   set in the compose editor and immutable after — changing it mid-poll would
   reinterpret ballots already cast.
4. **Auto-close rides the thread's `state`.** A poll on a `fixed`, `wontfix` or
   `closed` post is closed. No date, no cron, and no way for a poll to outlive
   the question it was asking.
5. **Every string is his.** Approved in chat 2026-09-15; zero `[ph]` left.

---

## Status

**Measured, not typed.** A Cron Trigger every five minutes fetches each
app's `health_url`, writes a `status_checks` row, and the board derives
up / degraded / down: three failures in a row is down, a mixed six-hour
window is degraded. Rows are kept 30 days. A hand-flipped status board
is stale within a week — it is only ever correct when the person who
flips it is already busy with an outage.

**Prerequisite:** most existing workers have no health route. Each one
needs a cheap `GET /health` that touches nothing expensive. Until an app
has one, its `health_url` is `NULL` and the board shows it as
unmonitored rather than guessing.

A desktop app cannot be probed. `deetsmusic` therefore shows the status
of **what it depends on** — today the mint's `/health` — plus whatever
notice is set by hand. Say that on the board so the distinction is not
implied away.

**The mint is not the whole dependency.** The fault a DeetsMusic user
most often sees is on Apple's side (0.3.1: "your account is fine"), and
a board that probes only the mint stays green through it. See "Open".

---

## Remote config — and the hotfix question

`GET /config?app=&v=` returns feature flags, tunable numbers, a notice
string, and a minimum supported version — the `CONFIG` var, with any D1
`config` rows layered over it. For DeetsMusic it **rides the startup
token fetch as extra fields on the same response**, so it costs zero
extra requests and no D1 read. `/status` returns the same `notice`, so
the page and the app say the same thing.

This answers "can we do client-side hotfixes" in two halves:

- **For this site: the question does not arise.** Static Pages plus
  workers; a fix is a push or a `wrangler deploy`, live in seconds.
- **For DeetsMusic: config yes, code no.** The front end is bundled into
  the binary and the Rust is compiled, so nothing ships without an
  installer. A loader that pulled JS from the worker would be a remote
  **code execution** channel into a process holding the user's Apple
  credentials — anyone taking the worker, or the DNS record, would run
  code on every install. It would also void the open-source promise,
  because what runs would no longer be what was audited.

The updater (DeetsMusic 0.4.3) does not change that answer. It is a
**file channel for signed installers**: each install verifies the
signature against a public key compiled into it, and the private key
never touches Cloudflare. Taking the worker is not enough to push code.

What config buys is most of what "hotfix" usually means:

- **Feature kill switches** — turn off AirPlay, the extension bridge or
  the agent routes for everyone, the same day, without a release. This
  is the real prize.
- **Numbers** — timeouts, batch sizes, enrich page size, the Rewind gate.
- **A notice** — "0.2.1 has an AirPlay fault, 0.2.2 is out."
- **A minimum supported version** — the app asks for an update instead
  of failing strangely.

It is a **config channel and never a code channel.** Naming it honestly
is what stops it growing into one.

---

## The mint tenant

`GET /token` is DeetsMusic's developer-token mint. Its design, its
lifetime and refresh rules, its rate limit and its privacy posture live
in **DeetsMusic `docs/RELEASE.md` §7**, which stays the source of truth
for that route. Summary only, so this doc reads on its own: ES256 via
WebCrypto from a `.p8` held as a worker secret; **one shared 14-day
token per 7-day window**, so every token in a window expires at the same
instant; the app refreshes inside a 3-day margin (about weekly); open by
design, `User-Agent: DeetsMusic/<v>` or 403, 30 requests per 60 s per
IP; a daily `mint_counts` row with no IP, token or UA; `KILL` var. The
Apple `origin` claim is built and switched off (`TOKEN_ORIGINS`).

The same host serves the **hosted sign-in page** (`/signin`, DeetsMusic
DATA-ARCHITECTURE.md §2a) and the **update route** (`/update/`,
RELEASE.md §6). Both are DeetsMusic's to document.

Privacy, restated for the public page: sign-in to Apple Music stays on
the machine and **the music-user token never leaves it**. The worker
sees no user data **unless a person presses Send on a report**, and then
it sees only what the app showed them first.

---

## The page

`DeetsSolutions/deetsmusic/`, served at `deets.solutions/deetsmusic/`,
with a nav entry. A normal site tab: `chrome.css` → `main.css`, tokens
for every colour and every measurement, strings in
`deetsmusic/strings.js`, and all 18 theme×skin combos must survive. A
new page carries the pre-paint head script, so the `R` map count in
CLAUDE.md ("all 14 pre-paint head scripts") goes up by one.

**Aditya leads the design.** Layout, structure, every user-facing string
and the exact fields a report carries are his. Claude adds
`[ph]`-prefixed placeholders only, per the repo copy rule, and does not
propose layout until asked.

What it holds (2026-09-14): **server uptime, installs, release notes,
update patches, suggestions, and bugs.** Facts the design has to work
with, not choices about it:

- **It is probably the only public download point.** The GitHub repo
  (`deets-137/DeetsMusicWindows`) was private when this was written; **it is
  public, MIT, since** (checked 2026-10-06, [deetsmusic-page-pass.md](deetsmusic-page-pass.md)
  §2), with Issues and Discussions off. DeetsMusic RELEASE.md §6.6's lost-key runbook sends people
  to "the GitHub Release, the support page" for a hand install. The
  remote `notice` links here.
- **The installer comes straight from R2 through the worker:**
  `music-api.deets.solutions/update/deetsmusic/file/DeetsMusic_<v>_x64-setup.exe`.
  A browser download carries the web mark, so SmartScreen checks it.
  Installers up to 0.4.3 are unsigned and it warns (More info › Run
  anyway). From 0.5.0 they are Authenticode-signed by Aditya Sundaram
  (DeetsMusic RELEASE.md §6.9), so the prompt names the publisher; it still
  warns until download reputation builds. **Tested 2026-09-15 with 0.6.0:**
  Edge warns "isn't commonly downloaded" (… › Keep, then Delete ▾ › Keep
  anyway) and Windows shows no blue screen after it; Firefox warns "not
  commonly downloaded", and then Windows shows "Windows protected your PC"
  (More info › Run anyway) when the file is opened. Chrome is untested. The
  install box shows `installSigned` plus the visitor's own browser's
  `installSteps_<browser>` line (user-agent: `Edg/` → edge, `Firefox/` →
  firefox, `Chrome/` → chrome), with an "Other browsers" button for the rest;
  an unknown browser sees all three (his layout call, 2026-09-15). An ⓘ
  beside the signed line opens `installWhy` (download reputation builds per
  file in Chrome and Firefox; SmartScreen also credits the verified
  publisher across every release signed under that identity).
  Updates install silently either way.
- **The Status box has one row per checked service** (2026-09-15). Each row
  is an entry in the worker's `apps` table, loaded with its own
  `/status?app=<id>`, with its own dot, word and 6-hour strip; the remote
  notice rides the `deetsmusic` row only.
  - **DeetsMusic Gatekeeper** — app `deetsmusic`, probes
    `music-api.deets.solutions/health`: the token mint's key signs and `KILL`
    is off. A short outage stops new installs from playing; running installs
    keep their saved 14-day token (they refresh inside the last 3 days).
  - **DeetsMusic installer** — app `deetsmusic-installer`, probes
    `music-api.deets.solutions/update/deetsmusic/health` (DeetsSupport
    `src/update.js`): 200 when the newest live installer is in R2 at its
    indexed size. An R2 `head()`, so the 7 MB file is never read; it answers
    before the rate limiter, because the cron's in-process probe has no
    client IP. The row goes live with one D1 insert, after the worker deploy:
    `INSERT INTO apps (id, label, health_url, sort) VALUES ('deetsmusic-installer',
    'DeetsMusic installer', 'https://music-api.deets.solutions/update/deetsmusic/health', 1);`
  - **DeetsMusic rooms** — app `deetsmusic-rooms`, probes
    `rooms.deets.solutions/health` (its own worker and repo,
    [DeetsMusicRooms](https://github.com/deets-137/DeetsMusicRooms)). **Site side
    built 2026-09-17** — markup, mock row and its subject string (his words, same
    day); it stays dark until the D1 insert in [rooms-status.md](../rooms-status.md)
    §2a is run against `deets-support`. Unlike the two
    above it is a real fetch across the edge, so it is the only row that sees
    DNS. Down here means rooms stop — including rooms already playing, because
    that worker keeps the clock — and nothing else in DeetsMusic is affected.
  - The first two probes run in-process (a Worker cannot fetch its own custom
    domain), so neither sees DNS or the edge.
- **Releases come from `GET music-api.…/update/deetsmusic/releases`**
  (built and deployed 2026-09-14; shape in DeetsMusic RELEASE.md §6.2).
  `/update/<channel>` only answers "is there something newer than `?v=`"
  and `/versions` only lists *older* versions in one group, so neither
  serves a page. The new route returns `latest` plus every row newest
  first, D1-free, before `KILL`, cached five minutes. `notes` is what
  `release:publish` wrote into the index, so the page and the app's
  update offer show one text.
  - **Full history, not launch-day history.** 0.1.3–0.4.1 predate the
    updater and have no signature; they enter the index as notes-only
    rows (`--history`) with no download.
  - **Withdrawn releases stay on the page** as notes, marked withdrawn,
    with no download and an optional `withdrawn_reason`. The lessons
    are part of the record.
  - **`notes` is markdown** (paragraphs and bold). Render that subset as
    text, never as HTML.
- **A ticket's link is a page URL, not the worker's.** `/t/<code>` is
  JSON. The code is a credential — whoever holds it reads the thread and
  replies as the reporter — so it belongs in the fragment
  (`deets.solutions/deetsmusic/#t=<code>`), which never reaches a server
  log or a `Referer`. A `?code=` would reach both.
- **Trademark notice.** "Apple Music is a trademark of Apple Inc. …
  not affiliated with, sponsored by, or endorsed by Apple" appears in
  the app and the README; a public page named for it should carry it.
- **The privacy promise** in "The mint tenant" above is what the page
  can say today. The DeetsMusic README's "never sent anywhere" line
  changes when the in-app report form ships, not before.

The second tenant (`deets.solutions` itself) gets its own page or a
section when it has something to show; the worker already serves it by
`?app=`.

### The draft (2026-09-14)

Claude's first pass, built with Aditya's go-ahead to propose a layout.
Everything in it is his to redesign. The layout, the report fields and
every string (`deetsmusic/strings.js`, all `[ph]`) are placeholders.

- **Files.** `deetsmusic/index.html` holds no copy: it is filled from
  `strings.js` through `data-s` and `data-s-ph`. `deetsmusic.js` is the
  page, `mock.js` is the in-page mock, and the styles are the DeetsMusic
  section at the bottom of `main.css` (`dm-` prefix, the profile's bento
  anatomy). The icon is `assets/deetsmusic/icon.png`, copied from
  DeetsMusic's `src-tauri/icons/icon.png`. The nav entry is its own
  top-level dropdown, left of Blog, on every page (moved out of Utilities
  2026-09-16; made a dropdown 2026-09-21). The label itself is a link to
  `/deetsmusic/`; its menu holds App (`/deetsmusic/`) and Demo
  (`/deetsmusic/demo/`). It has no `data-nav-core`, so it is not in the mobile menu
  yet. Home carries a DeetsMusic card at the top of its left column
  (`js/home.js`, `.dm-homecard`): the latest release from the same
  releases route, as version + date; the whole card links to the page.
  The card is in the HTML from the first frame with its version line's
  height held open, so the fetch only fills text and the SOTD hub below
  never moves; a failed fetch leaves the card without a version
  (2026-11-23, was hidden until the fetch and pushed the hub 128 px).
- **Order.** The page bar carries a Download pill and a Report pill. Below
  it: the notice, then Install beside Status, then Release notes (full
  width: every open release is two panes, its changes' bold lead-ins down
  the left and the chosen change's notes sliding in on the right, with any
  `**Also:**` paragraph as a quieter last entry. The newest release is
  open by default and folds shut, remembered in `deets-dm-latest-open`.
  Earlier releases are a row of cards, the poll options' species (past
  four, it scrolls sideways); a card opens its release under the row),
  then Suggestions beside Known issues, then Your posts, then the privacy
  and trademark footer. `#t=<code>` swaps all of that for one
  ticket and its thread. `#report` and `#suggest` open the matching form.
- **Status** shows the worker's six-hour window as a strip of 72 checks.
  The worker exposes nothing older, so there is no 30-day history.
- **Report fields** match what the worker already takes: title, details,
  and, on a bug only, an optional app version sent as `meta.version`.
- **Your posts** is this browser's list of codes, sent or opened, kept in
  `localStorage` (`deets-dm-mine`). Interest de-duplication is
  `deets-dm-interest`, because the worker counts every +1.
- **`?mock`** answers with the worker's exact response shapes, so every
  state can be judged while the boards are still empty and the status is
  whatever it happens to be. It uses the real release-note text; every post and the withdrawn 0.2.2 row are
  invented and marked `[mock]`. The modes are `?mock`, `?mock=up`,
  `?mock=down` (with a notice) and `?mock=empty` (the releases route
  returns 404). A seeded private ticket with replies lives at
  `#t=mockticket000001`.
- **Live mode** calls production from localhost. That works only on port
  8787 or 8788, the two dev ports in the worker's `ALLOWED_ORIGINS`.

---

## Open

- **Public lists leak each post's `code`** (found 2026-09-15). Fixed in code
  the same day (step 1 of "Threads"); **live until the migration runs and the
  worker is deployed** — "Shipping step 1".
- **Apple in status.** The cron could mint its own token and send one
  cheap catalog request to `api.music.apple.com`. That is a use of the
  developer token beyond serving installs — Aditya's read under the D.7
  terms first.
- ~~**Owner moderation view.**~~ Built 2026-09-14 — see "Owner
  moderation" below.
- ~~**`KILL_BOARDS`.**~~ Built 2026-09-14 — see "Spend guards" below.
- **Help before "report".** No user guide exists. DeetsMusic
  AGENT-SETUP.md §5 and the release notes' Installing sections already
  answer the commonest faults. Whether their wording is reused is his
  call under the copy rule.

---

## Build order

1. ~~**Worker repo `DeetsSupport`**, schema applied, both custom-domain
   routes bound, `/token` moved over and proven with `curl`.~~ Done
   2026-09-11.
2. ~~**Intake and tickets**: `POST /posts`, `GET /t/<code>`, replies.~~
   Done; moderation is by hand in D1.
3. ~~**`GET /config`**, folded into the token response for deetsmusic.~~
   Done in the worker. The client flag reader in the app: see DeetsMusic.
4. **Health routes** on the existing workers. The cron and `/status` are
   done; only the mint and this site have a `health_url` so far.
5. ~~**The worker's releases route** (`/update/deetsmusic/releases`) with
   DeetsMusic's `publish-update.mjs` additions (`--history`, `--reason`,
   `--notes-only`), backfill 0.1.3–0.4.1.~~ Done 2026-09-14. Then **the
   page**, Aditya leading.
6. **DeetsMusic**: the redactor, the report form, and **My reports** in
   Settings (the rolling log file is done, LOGGING.md). The README's
   privacy section changes with this step.

## Cost

D1 free tier, one worker, a five-minute cron. Reads are small and writes
are human-paced. R2 storage is free to 10 GB and egress is free, so every
installer is kept. Nothing here approaches a paid tier at this traffic.
The one thing that could is an intake flood, which is what the rate
limit, the body cap and `KILL` are for.

## 2026-12-26: DeetsBall demo retirement

- **The nav.** DeetsMusic is the first nav group after Home, before DeetsBall, DeetsHealth,

Replaced when Aditya retired the DeetsBall demo and draft Worker.

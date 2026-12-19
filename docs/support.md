---
status: live
sources: [deetsmusic/index.html, deetsmusic/strings.js, deetsmusic/deetsmusic.js, deetsmusic/admin/admin.js, deetsmusic/admin/flags.js, deetsmusic/admin/index.html, deetsmusic/mock.js, js/home.js]
updated: 2026-12-14
---
# Support — status, installs, releases and boards for every Deets app

One public home per Deets app where a person can download it, see whether
it is up, read what changed, ask for a thing, or report a fault. The page
lives on this site; the data comes from a sibling worker, with a row of
data per app rather than a copy of the system per app.

Everything below is live: the DeetsSupport worker (since 2026-09-11), the
DeetsMusic page at `deets.solutions/deetsmusic/`, its boards, threads and
polls, the owner's admin page, replies and read marks, and the archive of
deleted posts. Ideas that are not built are kept together near the end
("Ideas, not built"). The page itself — layout, copy, and the exact fields a
report carries — is **Aditya's, and he leads its design** ("The page").

**History.** The dated record (build logs, each layer of the admin page as
it grew, the decided debates, the shipping steps, the first draft of the
page) is in [archive/support-history.md](archive/support-history.md).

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
deets.solutions/deetsmusic/admin/   the owner's page (usage, flags, Inbox, History)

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
    POST /t/<code>/close         the reporter closes their own post
    GET  /p/<pid>                a public post's thread ("Threads")
    POST /p/<pid>/comments       a signed-in comment, optionally with a poll
    POST /poll/<id>/vote, /poll/<id>/options, PATCH /poll/<id>   ("Polls")
    POST /interest               +1 on a suggestion or an issue
    GET  /config?app=&v=         remote config + notice   (see "Remote config")
    /admin/*                     owner access, except session checks and pairing requests
    cron */5                     ping each health_url, write status_checks
```

The page is Pages, the data is the worker, the same split as the games
(and the retired Radio and League pages): the page at
`deets.solutions/<app>/`, the API on its own subdomain. **The page cannot
live on `support.deets.solutions`** — that hostname is a custom-domain
route of the worker. `ALLOWED_ORIGINS` in `wrangler.jsonc` lists
`deets.solutions`, `www.` and the dev ports 8787/8788.

No build step, no dependency, plain `src/index.js` — the house rules for
a worker repo hold here too.

---

## Decisions already made

**One worker, two custom-domain routes.** `DeetsSupport` answers on
`support.deets.solutions` *and* on `music-api.deets.solutions`, where
DeetsMusic fetches its developer token, its sign-in page and its updates.

One repo is easier to hold, but the blast radius is real: the token lives
14 days with a 3-day refresh margin (DeetsMusic RELEASE.md §7), so a mint
outage longer than about three days reaches every install, and one bad
deploy can take token, sign-in and updates down together. The guardrails
keep a later split a route move, and the deploy check contains the risk:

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
- **DeetsSupport holds no sockets**, so a good deploy drops nothing. A
  worker change while the app is live goes out with the guards: `wrangler
  dev` first, the smoke after, `wrangler rollback` ready.

**No sign-in to post.** [DeetsAccounts](accounts.md) exists and its
cookie would reach this host, but a DeetsMusic listener is not a site
visitor and will not make a web account to report a bug. So **every post is
anonymous**, from the page and from inside an app alike — one intake
path, two sources, tagged.

Two consequences fall straight out of that, and neither is optional:

- **Moderation is mandatory.** An open, anonymous write endpoint feeding
  a public board becomes a spam wall. Issues are private until Aditya
  marks them public. Suggestions go up on send and stay up unless he
  strikes them (`public = 0`). Every title (bug or suggestion) is capped at
  10 words, on the page and in the worker.
- **A vote cannot be honest.** See "Interest, not votes".

This is about *reporters*. The owner's tools behind Aditya's own
DeetsAccounts cookie do not contradict it, and neither do signed-in
**comments** and **polls** on a thread ("Threads", "Polls"): posting, ▲ and
the poster's own replies stay anonymous; only joining someone else's thread
needs an account.

**Ticket code only, no contact details.** A report gets an unguessable
code, and the code is the URL. Threads, replies and states are all managed
from that page. Replies reach the filer without contact details ("Replies
reach the filer").

**A nav tab, one per app.** `deets.solutions/deetsmusic/` has a nav entry:
the page is DeetsMusic's front door, not a footer link.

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

Later migrations add to it, each covered in its own section: `posts.pid`
("Threads"), the member columns on `replies` and the `blocked` table
("Threads" › Storage), `polls`, `poll_options`, `poll_votes` ("Polls"), the
read marks ("Read marks"), and `archived_posts`, `posts.uid`, `posts.edited_at`,
`replies.edited_at` ("The archive", "Editing posts"). `schema.sql` in the
worker carries them all; `switches` holds the intake breaker's flag.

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
| `KILL_BOARDS` var | the public board writes only ("Spend guards") |

**The redactor runs in the app, not here.** The user sees the exact
payload before it sends. The worker adds a second net: **reject any body
that matches a JWT shape** (`eyJ…`). DeetsMusic holds two bearer
credentials — the music-user token and the developer token — and a
mistake in a client-side redactor must not be able to land one in D1.

Because there is no contact address, the app **keeps its own list of the
codes it submitted**, in app data, and surfaces them in Settings › Bugs ›
My reports. This page keeps the same list for the browser (*Your posts*,
`deets-dm-mine`). Without that, a lost code is a lost thread with no
recovery path.

A web report carries no log. DeetsMusic's log is scrubbed at the write
boundary and records catalog ids, not titles (DeetsMusic LOGGING.md), so an
app report may attach its tail as `meta.log`, which the user sees first.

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
(`{code, undo: true}`, floored at 0). ▲ keys by the public `pid`
("Threads"); `deets-dm-interest` in `localStorage` holds pids.

## Filter and sort

Each board carries the journals' **Filter** and **Sort** pills
([architecture.md](architecture.md), "Toolbar / popover kit", copied into
`deetsmusic.js` the way the journals copy it). Filter: a Status group on
both boards, plus a Version group on Known issues (All, each release a bug
names, "Not given"). Sort: Votes or Date, ↑/↓. It all runs on the list
already loaded, and each board's picks persist in `localStorage`
(`deets-dm-boards`).

The version comes from `GET /posts` as a `version` field, extracted from
`meta` in SQL (`json_valid` guarded). Only that key leaves `meta` — the
rest can hold a log tail and stays on the ticket.

## Spend guards

To keep a free-plan worker free with nobody watching.

- **One board request.** The page loads both boards with a single
  `GET /posts?app=` (the owner's view with one `GET /admin/posts?app=`) and
  splits by kind in the browser.
- **60 s edge cache** on `GET /status` and `GET /posts`. Every request still
  runs the worker; a hit just skips D1. Board writes (post, vote, close, owner
  edit) drop the cached lists in the colo that took the write; other colos
  can serve theirs for up to a minute. The owner routes are never cached.
  A poll vote never drops it ("Polls" › What it costs).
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

Signed in to deets.solutions as Aditya, the DeetsMusic page's boards list
hidden posts too (dashed, tagged Hidden), and right-clicking a post opens a
menu: **Status** (new / open / planned / fixed / won't fix), **Hide / Show**,
**Edit** ("Editing posts"), **Reply** (opens the post page; the reply goes in
as "Aditya") and **Delete** (two clicks; the post and its whole thread are
copied into the archive first, "The archive"). The same menu opens on a
post's own page (`#t=` or `#p=`), without Reply. Comments and poll options
have their own menu ("Threads" › Owner moderation of comments).

- **The Worker checks the account.** A verified ds_sess identifies the account.
  OWNER_UID remains the primary account. The private publishing_access record grants
  additional owners access to DeetsMusic. The primary browser must sign roster changes.
- **Writes need an allowlisted Origin** on top of the cookie. `ds_sess` is
  `SameSite=Lax`, so another site's fetch never carries it anyway.
- **Closing:** "Your posts" has a two-click **Close** per post. It calls
  `POST /t/<code>/close` — the code is the credential, as with replies —
  which sets `state = 'closed'`, then drops the post from the browser's list.
  The post stays on its board with a Closed tag; the owner can reopen or hide
  it. A closed post is just its state plus `updated_at`.
- **Local dev:** the cookie never reaches localhost, so on `?mock` a
  signed-in mock account is the owner (sign out to see what a stranger is
  sent). With a local worker, "Local testing" signs in a local owner. The
  real check only runs in the worker.

### The admin page

`deetsmusic/admin/` (`index.html`, `admin.js`, `flags.js`, `usage-settings.js`), the owner's
own page (his call, 2026-10-14). It carries the usage numbers, the flags, the Inbox and
History; post, comment and poll moderation also stay inline on the boards and threads. Owner
mode on the DeetsMusic page shows an **Admin** button at the end of the page bar
(`[data-dm-admin-link]`, toggled in `setOwner`). The page carries `noindex`.

- **The gate.** The dashboard waits for GET /admin/me. A signed-in visitor
  without owner access can request a 15-minute code. No reports or account
  list are sent with a request. Mock mode uses separate local data.
- **Self-contained.** It loads `../strings.js`, `../mock.js` and `flags.js`, not
  `deetsmusic.js`: it carries its own copy of the few helpers and the pill kit (`makePill`,
  `optButton`, `togglePop`). A fix to that kit in `deetsmusic.js` is mirrored here.
- **Its head carries the pre-paint script and its `R` map**, like every page.
- **Data.** Page-only reads of the worker's existing routes: `GET /admin/usage?channel=&week=`
  (DeetsMusic's anonymous usage counts, DeetsMusic `docs/features/USAGE-COUNTS.md`; the
  routes are `../DeetsSupport/src/usage.js`; counts only, never a raw settings row; real
  numbers, no small-group limit, his call 2026-10-13), the cross-check with
  `&a=&b=&from=&to=`, `GET /admin/posts` plus one `GET /t/<code>` per post for the Inbox,
  `/admin/archive` and `/admin/history`, and `/admin/donated`. `?mock` answers all of them
  from `mock.js` (`mockUsage` and the mock's own posts and archive; fixed made-up counts).
- **Copy:** `strings.js`, the admin, usage, `dash*`, `flag*`, `tile*`, `inbox*`, `history*`
  and `donate*` blocks. The admin strings are the CLAUDE.md exception: Claude writes them
  plainly, no `[ph]`; he edits one when he wants to.
- **Live data only on deets.solutions** (his call, 2026-10-27: "I'm the only admin so that's
  fine"): the owner's cookie never reaches localhost, so `?mock` covers the look locally, and
  "Local testing" covers real rows on a local worker.

#### The dashboard

His ask, 2026-12-07, the shape it has now: an operations lead's page, "health of the app,
feature performance, and one look as well as in depth analysis on the same page". The one
look is always on top; the tabs below go in depth.

- **The head:** the Channel pill (Live / Beta / Owner / Dev; Owner is his own installs, kept
  out of Live) and the Week pill. Weeks read as dates in every pill ("Oct 26 – Nov 1 (this week)"),
  never "2026-W44".
- **Needs a look**: the flags that fire (below), or *Nothing looks off*. The heading folds the
  list and stays as he left it, shut by default (his ask, 2026-11-09: errors already
  investigated, no way to hide them). A yellow dot (the DeetsMusic New dot, `--status-warn`)
  sits on the heading while it is shut and a flag this browser has not shown him is firing;
  hovering it gives the count. Painting the list open marks its flags seen, and the newly seen
  rows keep a dot until the fold shuts. A flag's identity (`flagKey` in `admin.js`) leaves its
  numbers out: channel, kind, version and metric, so more of the same trouble on the same
  version is not new, and the next version's is. A waiting post is new again when the poster
  writes again; the flags with no version are new each ISO week. Page-only: `localStorage`
  `deets-dm-flags`, so each browser keeps its own list.
- **Four area cards**, Health · Growth · Features · Inbox (`AREAS` in `admin.js`, classes
  `.dm-dash__zone*`). Each card's head says *All clear* or *N to look at* from the flags of its
  area (readable with the fold shut; the flags' text on hover) and has an **Open** button to
  its tab. Three tiles each, on a shared subgrid, so heads, numbers, lines and sparklines line
  up across the cards (two across under 72rem, one under 40rem). A tile with nothing to read
  yet draws "–", so the rows keep their shape.
  - **Health:** installs with no panic (the Health tab's week), Apple Music calls that week
    (successful calls at least, and the top error), the share on the newest version.
  - **Growth:** active installs (today, this week, this month; last week under them; 30 days
    of sparkline), new installs over 7 days against the 7 before, and the **finish rate**:
    the share of setup downloads started that finished, over 14 days, all sources
    (`tileFinish`).
  - **Features:** total minutes listened (`listenWeek()`), the feature that reached the most
    installs this week, and how many features any install used (`reachWeek()`).
  - **Inbox:** posts waiting on him (the oldest wait under it), open bugs (open suggestions
    under it), posts filed in 7 days against the 7 before.
- **The tabs**, in the order an area is checked, kept in the URL hash (`TABS` in `admin.js`;
  Health opens first):
  1. **Health** (`#health`). An install reports a finished week once, during the week after,
     and the worker files it under the week it covers, so the tab reads the chosen week and the
     7 before it and shows the newest week with reports (no worker change). Its title names
     the week; its own Week and Version pills. The lead is one line ("14 installs reported ·
     13 active that week"; a ratio of the two was dropped, they come from different sends).
     Four checks (panics, freezes, DB write fails, 429 back-offs) as status rows, a clean week
     one ✓ row; Apple Music calls per group with error chips; Error kinds; the log by area as
     two bar lists (Errors, Warnings); Week by week (up to 8 weeks, a click shows one); By
     version (folded heat table); under Table the 48-cell Apple grid and the raw buckets. Each
     heading's explanation is its hover hint (`data-hint`, a dotted underline).
  2. **Releases** (`#releases`). One card per version: downloaded, restarted onto it, waiting,
     the rollback rate, days out, runs on it this week, and a cumulative adoption line.
     Waiting reads – where Downloaded is below Restarted: downloads are counted from v1.2.0 on,
     so an update from an older version is only a restart (a note says so). Then a health
     heatmap (versions × the trouble metrics) and the Apple group × class grid for one version.
  3. **Growth** (`#growth`; the old `#usage` lands here). Active installs per day as a stacked
     area by version (newest on top, the four newest named, the rest *Older*) with a hover
     readout; the version mix and the download funnel as tables (Source · Finish rate ·
     Started · Finished); finished downloads per day as stacked columns with first starts as
     dots; the 14-day table.
  4. **Features** (`#features`). Minutes listened (DeetsMusic USAGE-COUNTS.md §17: *Total
     minutes* with its change, *Average*, *Median*, *At 0 min*, each with a 30-day sparkline;
     the 7 days ending on the newest day received, *still filling* while that day is under
     `LISTEN_LAST` days old), library size, sync speed, Feature reach, Feature use, AI apps and
     *Installs that started each version*. Under each section, an **as received** block per
     stream (`rawBlock`).
  5. **Inbox** (`#inbox`), below.
  6. **Settings** (`#settings`). Grouped by the app's own Settings sections, named as the app
     names them. Each setting is one bar split by value: the default's part plain, the values
     that changed it colored, a *default* tag and "N% changed it". First come the six settings
     changed most from the default; a section's settings everyone left at the default fold
     into one line. Each value's change against the week before, in points, comes from one
     extra `GET /admin/usage?week=<previous>`. The cross-check is a heatmap.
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
  7. **History** (`#history`, `showHistory`): see "The archive" › History.
  8. **All data** (`#stats`, the id kept so old links land): *Everything else the worker
     sends*, one as-received block per stream not shown elsewhere.
  9. **Publishing** combines donation totals, announcements and their history. A failed
     total read keeps Save disabled. The old #donate and #news links still work.
  10. **Owners** manages the primary account's browsers and full Music admin access.
      See [Signed announcements](#signed-announcements) for setup and removal.
- **The one table** (`statTable` over `usageTable` in `admin.js`): every table on Growth and
  Features, and the Inbox's *Open bugs per version*. Name first, numbers right-aligned and
  tabular, a **share bar** cell (`{ share }`: the fill and its percent), a foot line saying what
  the shares are of, *No counts yet* when empty, a row lit on hover, and **sortable headings**
  (a click sorts, the second the other way; `aria-sort` set; kept per table for the visit). A
  `{ text, sort }` cell sorts days as days. Two bar lists stay charts: the library-size spread
  and the Health log areas. Other tabs still call `usageTable` with plain rows.
- **Colour.** No categorical palette exists in the tokens, so versions are ordinal: the newest
  is `--title`, older ones are `--title` mixed toward `--surface` (`color-mix`). Every series has
  a legend. Flags use `--stop` / `--pause` with a glyph and words, never colour alone. Charts are
  hand-drawn SVG: the site loads no chart library.

#### The flags

The rules live in `deetsmusic/admin/flags.js` (`DeetsFlags`), shared with the
DeetsMusicAdminMCP worker, which copies it with its `npm run flags` and fails its check when the
two differ (DeetsMusic `docs/ops/LIVE-MCP.md` §3.5). The thresholds are the `FLAG` object at the
top of that file (drafts for his edit); `admin.js` reads them (`var FLAG = DeetsFlags.FLAG`) and
words each flag (`flag*` strings). A change in `flags.js` moves both the page and the MCP.

| Kind | Area | Fires when | Tone |
|---|---|---|---|
| `rollback` | Health | rollbacks on the newest version above **1 %** of those restarted onto it (from 50 restarts) | stop |
| `panics` | Health | **any** panic on the newest version, in the health week | stop |
| `freezes` | Health | freezes on more than **2 %** of the newest version's reports | pause |
| `newErr` | Health | an error kind (`err.*`) on the newest version that no other version and no earlier week has, from **1** install | pause |
| `health` | Health | a trouble metric on the newest version where the share of reports above 0 is over **1.5×** the previous version's and at least 1 point higher (from 50 reports each); 2xx metrics are not trouble | pause |
| `finish` | Growth | site + Store downloads finishing below **80 %** over 7 days (from 20 starts) | pause |
| `drop` | Growth | active installs down more than **15 %**: the mean of the last 7 whole days against the 7 before (this week is never whole) | pause |
| `silent` | Features | more than **20 %** of the newest version's installs at 0 minutes on their last day, last 7 days (from 20 installs): playback may be broken | pause |
| `waiting` | Inbox | a post waiting on him for more than **3 days** (since the poster's last word) | pause |

The health flags read the health week (the newest with reports, unless the page picked one),
up to 8 weeks back (`HEALTH_WEEKS`). Stop flags sort first.

#### The Inbox

His ask, 2026-10-26: "get them more viewable on the admin page for me". A second way into the
posts; moderation on the boards and threads stays as it is.

- **Reads and writes.** No worker route of its own: `GET /admin/posts?app=deetsmusic`, then
  one `GET /t/<code>` per post, four at a time, with his cookie, so the hidden rows come too.
  The writes are the boards' owner routes: `POST /admin/posts/<code>/replies` and
  `PATCH /admin/posts/<code>` `{state}`.
- **A list beside a reading pane** (his pick of two, 2026-12-07). The list: one row per post, a
  dot when it waits on him, the title, *kind · state · version · replies (· Hidden)*, the last
  activity's date; newest activity first. The pane: the whole text, its chips (kind, *From the
  app* / *From the website*, state, *Waiting on you*, Hidden), the version (`meta.version`), an
  app bug's log tail folded under *App log (N lines)* (`meta.log`), the whole thread with read
  marks ("Read marks"), a *Reply as Aditya* box, and a Status pill. The title opens the thread
  page (`../#t=<code>`) in a new tab. Under 72rem the list sits above the pane.
- **Keys:** ↑/↓/Home/End move the selection, Enter goes to the reply box.
- **Finding:** a **search box** filters on title and text. Pills: Show (*Waiting on you* · *Not
  closed* · *Everything*, default the first, each with its count) and Kind (*Both* ·
  *Suggestions* · *Bugs*). Kept in `localStorage` `deets-dm-inbox`, with `sel`, restored only if
  that post still matches.
- **Nothing jumps mid-triage.** A post he just replied to or set a status on stays listed
  (`inbox.pin`, this visit only) though it may no longer match; the next pick, pill or search
  lets it go. Drafts are kept per post (`inbox.drafts`), so switching posts or a repaint keeps
  them.
- **Waiting on you** (`isWaiting` in `flags.js`) = a post not fixed, won't fix or closed, with no
  reply from him, or with a poster's reply after his last one. A member's comment does not
  count either way; a hidden row counts for nothing.
- Above the list: posts filed per week (12 weeks) and *Open bugs per version*.

---

## Replies reach the filer

His call, 2026-10-26: the app and this page tell a filer about Aditya's reply themselves.
**We still keep no contact details.** Both read `GET /t/<code>` with the code the filer already
holds.

- **The app** (DeetsMusic `src/report-replies.ts`, `report.rs` `report_check`): 30 s after
  launch, then every 6 h, it reads each OPEN report in Settings › Bugs › My reports that the
  worker has not answered for in 20 h. No open report = no request. One info notice per
  report with a new reply: "Aditya replied to your suggestion: “Title”" [Open]. Each reply
  is told once (`told_replies`); Open marks it seen too. *Don't show again* stops the checks.
  It reaches a filer only once they run a release that has it.
- **This page** (`deetsmusic.js` `checkMine`): on each load it reads each code in *Your posts*,
  three at a time, and shows a **New reply** chip beside a post with more replies from him
  than the entry's `seen` count. Opening the thread (`#t=`) sets `seen`.
- A filer on the web who never comes back is not reached. That is the cost of keeping no
  contact details.

### Read marks

Whether a reply reached the filer (his calls, 2026-10-26: R1 A, R2 B, R3 A; the debate is in
the history file).

**What "reached" means.** A read of `GET /t/<code>` WITHOUT his owner cookie, after the reply
was written. Each such read already puts the reply in front of the filer:

| Reader | What the filer sees |
|---|---|
| The app's daily check (`report_check`) | the reply notice, sticky until a button is pressed (`dismissKey`) |
| The app's My reports › Refresh | the New reply dot |
| This page's *Your posts* (`checkMine`) | the New reply chip |
| This page's thread view (`#t=`, the notice's Open lands here) | the reply itself |

A read with his cookie (the Inbox, his own thread view) never counts: the page sends the cookie
on `#t=` and *Your posts* reads (`creds: true`), so his visit marks nothing. *Don't show again*
on the notice stops the app's checks, so a silenced app makes no read and gets no mark. A mark
says the reply was shown; it cannot say the filer read the words.

**What is stored** (`migrations/2026-10-26-read-marks.sql`, columns only):

```sql
ALTER TABLE replies ADD COLUMN seen_at   INTEGER;  -- owner replies: the FIRST filer read after it
ALTER TABLE replies ADD COLUMN seen_via  TEXT;     -- 'app' | 'web' — that read's reader
ALTER TABLE replies ADD COLUMN opened_at INTEGER;  -- the first time the filer OPENED the thread after it
ALTER TABLE posts   ADD COLUMN read_at   INTEGER;  -- the LAST filer read of the ticket
```

- `seen_via` comes from the User-Agent: `DeetsMusic/…` is `app`, anything else `web`. Only
  the word is kept, never the agent string or the version.
- `opened_at` (R2 B): the thread view's own read sends `?open=1`; the background reads
  (`report_check`, Refresh, `checkMine`) do not. Every Open lands on `#t=<code>`.
- `read_at` tells him the install still checks. It is the last read only, overwritten each time.
- No ID, no IP, no agent string: the rules in the worker's header hold.

**The worker** (`handleTicket`, no new route): a read that is not his calls `stampRead`, one
batch in `ctx.waitUntil`, errors swallowed (a D1 fault loses a mark, never a read). Only owner
replies that are NOT hidden get a mark: a hidden reply never reaches the filer. His read gets
`read_at` and the reply marks; each falls back to the old columns if missing, so his Inbox never
fails.

**The filer never sees the mark** (R1 A). The privacy text says it: `privacy3` on this page,
and a *Replies to your reports* bullet in the DeetsMusic README › Privacy.

**The Inbox shows** *Last checked {date}* in a post's foot and, under each shown owner reply,
*Seen in the app {date}* / *Seen on the website {date}* / *Not seen yet*, and *Opened {date}*
(strings `inboxSeen_*`, `inboxOpened`, `inboxNotSeen`, `inboxReadAt`, his wording). Replies from
before 2026-10-26 got their mark at the first filer read after it.

---

## The archive

His ask, 2026-10-30: keep every deleted post "so I can keep track of things like ticket counts
and such historically". His calls the same day: **the whole post, for good** (1B); **no
"Delete for good"** (2B); **History on the admin page** (3A).

- **What it keeps.** The post row, the whole thread (replies, his replies, members' comments,
  hidden ones too), the polls, their options and their votes, in `archived_posts` in the same
  D1 (`migrations/2026-10-30-archive.sql`, also in `schema.sql`). The facts are columns, for
  counting (app, kind, state at the delete, public, source, `meta.version`, title, interest,
  filed, updated, `deleted_at`, `deleted_by`, and the counts of thread rows, his replies,
  comments, polls and votes), then `post` and `thread` as JSON.
- **D1, not R2:** in the same database the copy and the delete run in one batch, which D1 runs
  as one transaction: if the copy fails, nothing is deleted. It is also what SQL can count.
  One statement makes the copy (`ARCHIVE_SQL` in `src/index.js`), first in the delete's batch.
- **Only post deletes are archived.** A comment deleted on its own
  (`DELETE /admin/replies/<id>`) is deleted for good; under a deleted post, every comment goes
  into the copy. `deleted_by` is `owner` (a poster's own delete is an idea, "Ideas, not built").
- **To delete a row for real** (a secret pasted into a post), by hand: `npx wrangler d1 execute
  deets-support --remote --command "DELETE FROM archived_posts WHERE code = '<code>'"`.
- **Posts deleted before 2026-10-30 are gone.** The worker kept nothing, and D1 Time Travel
  can only roll back the whole database.

**The poster's view.** The poster's link (`#t=<code>`, the app's Open) shows the archived post
instead of "No post matches this link". The thread view asks `GET /t/<code>?open=1&archive=1`;
for a deleted post the worker answers from the archive (`archivedTicket`): the post, the thread
without its hidden rows (the owner sees those too), and `archived: { deleted_at }`. No polls, no
read marks, no owner menu. The page shows a *Closed* chip in place of the state, *Closed {date}*
in the meta line, one line saying it is no longer on the boards, and no reply box (his call:
"Removed" read as clinical; the strings keep the `ticketRemoved*` keys). **Only `archive=1`
gets it:** the app's status reads (every installed version) still get the 404, which My reports
reads as gone; an old install would otherwise take a deleted post for a live one.

**The routes (owner only, `GET`):**
- `/admin/archive?app=` — the deleted posts, newest delete first, without the JSON (up to 500).
- `/admin/archive/<code>` — one deleted post: the facts, `post` and `thread` parsed.
- `/admin/history?app=` — `filed`: rows of month × kind × source with `live` and `archived`
  counts (by the month it was filed); `deleted`: rows of month × kind with `n` (by the month of
  the delete). A delete never takes a post out of the counts.

**History** (`#history`, `showHistory` in `admin.js`): three tiles (*Posts filed* all time with
the bugs / suggestions split; *Deleted* with its share; *Filed this month* with the app /
website split), the last 12 months as stacked columns (bugs, suggestions), every month with its
split under *Table*, then the deleted posts in **DeetsLeague's match row** (his ask: "the same
style we use for DeetsLeague matches"; `league.js` `renderMatches`, the `.lol-match` classes as
they are): a card whose top row is one button, the title with the kind and source, a facts line
(filed, version, replies, ▲) on the left, the state at the delete and *Deleted {date}* on the
right. A click opens the post's text and its thread under a hairline (`.dm-archive__body`), read
once. `?mock` answers both routes from the mock's own archive (a mock delete archives too).

**The app's My reports** (DeetsMusic `settings-card.ts`): the open reports first, then a
*Resolved* fold (shut until opened) holding every report whose last read state is closed,
fixed, won't fix or gone. A resolved report has no Close; resolved reports **stay until
cleared** (right-click › Clear; the list keeps its cap of 100), and a gone report reads
**Closed** in the app too.

### Local testing

To test from the app's side with no live post, and to use the owner tools on the local site
without his Google sign-in (which never returns to localhost), on real data, replying as
himself or as a user.

- **The run:** DeetsMusic `npm run dev:app -- --support-local` starts the real DeetsSupport
  worker on a local D1 (port 8790 up) and this site's `scripts/dev.js` (8787 up), passing it
  `DEETS_SUPPORT_URL` and `DEETS_SUPPORT_SECRET` (a secret made for that run only).
- **The page:** with those set, `dev.js` puts `/__support/env.js` first in every page's
  `<head>`. It sets `window.DEETS_SUPPORT_LOCAL`, and `deetsmusic.js` and `admin.js` read that
  worker. On deets.solutions the variable never exists.
- **Sign-in is the switch.** `account.js` signs in as the **local owner** ("Aditya (local)")
  through `/__support/owner`, which sets a `ds_sess` cookie for localhost signed with the run's
  secret. `/__support/owner` checks the cookie's signature against this run's secret, as the
  worker does, so a cookie from an earlier run reads as signed out. The worker reads it as the
  owner; a cookie ignores the port, so it reaches the worker too. Signed in, you are Aditya: the
  boards' owner menu, a thread's reply as Aditya, the admin page. Signed out, you are any
  visitor; a report's `#t=<code>` link replies as its poster. Your live sign-in is never read,
  copied or needed.
- **Real data:** DeetsMusic `npm run support:pull` copies the live database's rows into the
  local one (`wrangler d1 export --remote --no-schema`, a read). Nothing on the local site can
  write to live. The copy replaces every local row, test posts included.
- DeetsMusic DEBUGGING.md § A local support worker has the app side and the commands.

---

## Editing posts

What is built (all live since 2026-10-30). A poster's own edit or delete is not built ("Ideas,
not built").

- **His replies.** Right-click his own reply on a post's page › **Edit**: the text becomes the
  reply box's field with Save and Cancel (Escape cancels, Ctrl+Enter saves).
  `PATCH /admin/replies/<id> {body}` changes an `owner` row only (403 on anyone else's words) and
  stamps `replies.edited_at`. Every reader sees *edited* beside the date; the archive copy keeps
  `edited_at`.
- **His edits of any post** (his call 1A: a post has no account behind it, so he edits any
  post's title and text, never silently). The owner menu's **Edit** (on the post's page; from a
  board it opens the page and starts there) turns the title and text into the post form's
  fields with Save and Cancel. `PATCH /admin/posts/<code> {title?, body?}` keeps the intake's
  title rules (10 words, 120 characters; an 11-word title answers 400 `title_words`) and stamps
  `posts.edited_at`; every reader's meta line shows *Edited by Aditya {date}* (`postEditedAt`).
- **Who filed it: `posts.uid`.** A post filed on the website while signed in to DeetsAccounts
  keeps that account's id (the form sends the cookie); a signed-out post and every app post keep
  none. Never sent out. It is there for a poster editing or deleting their own post later. The
  app sends no install id: none exists, by his rule (DeetsMusic USAGE-COUNTS.md §2, "No ID"),
  and the reply notices do not need one.
- **The privacy page** (`privacy/index.html`) says signed-in posts keep the opaque ID, never
  shown, and app and signed-out posts are tied to none (his OK of the draft, 2026-10-30). It
  went live before the worker started keeping `uid`, as the page promises.
- The worker reads `edited_at` and `uid` with a fallback, so a read never fails on a missing
  column.

---

## Threads

Live since 2026-09-15. Clicking a card on Suggestions or Known issues opens that post's own
page, and it works like a forum: signed-in people leave thoughts under it. Layout and every
string on the thread page are his (his copy pass, 2026-09-15: zero `[ph]`).

### Two ids

| | `pid` (public) | `code` (secret) |
|---|---|---|
| Who has it | everyone — it's on the board | the poster ("Your posts") |
| Grants | read the thread, ▲, comment (signed in) | all of that, plus close the post, reply as reporter, see `meta` |
| Page URL | `#p=<pid>` — safe to share | `#t=<code>` — fragment only |

Why: the code is the credential, so the public lists must never carry it (they did until
2026-09-15; every code that sat on a public board before then should be treated as known).

- `pid`: a `posts` column, random from `crypto.getRandomValues` like `code` (never a counter),
  unique index.
- Public lists (`GET /posts`) send `pid` and **never `code`**. The owner's `/admin/posts` keeps
  both.
- ▲ (`POST /interest`) keys by `pid`.
- `GET /p/<pid>`: public posts only (404 on hidden), **no `meta`, no `source`**, plus its
  visible replies and comments.
- The page's `route()` has a `p=` branch beside `t=`; one renderer serves both. `#p=` drops the
  privacy chip, the "keep this link" line, the reporter's reply box and the `remember()` call,
  and labels the reporter as *Poster* (`authorPoster`; on `#t=` that row says "You").
- A hidden post has no public page: a card whose post is hidden links to `#t=<code>`, and only
  the owner ever sees one on a board.
- **A ticket's link is a page URL, not the worker's.** The code belongs in the fragment
  (`deets.solutions/deetsmusic/#t=<code>`), which never reaches a server log or a `Referer`. A
  `?code=` would reach both.

### Comments need a DeetsAccounts sign-in

- `POST /p/<pid>/comments` verifies `ds_sess` exactly as the owner routes do (shared
  `SESSION_SECRET`, 30-day expiry), but accepts **any** valid account, not just `OWNER_UID`.
  No cookie → 401, and the page shows the sign-in prompt in place of the box (`commentSignin`
  is both the prompt and the worker's 401).
- Same guards as replies: allowlisted Origin on writes, `POST_RL`, body cap, JWT-shape reject,
  `KILL_BOARDS`, the `blocked` check, and comments count toward the intake breaker.
- A hidden post takes no comments, since it has no public page.
- The cookie is `SameSite=Lax` on `deets.solutions`; `support.` is the same site, so
  `credentials: "include"` carries it. It never reaches localhost: on `?mock` the mock's
  sign-in stands in.
- One form serves both views: the reporter's reply on `#t=` (anonymous), a comment on `#p=`,
  and signed out the door to signing in stands where the box would.

### Names

No new name field. The profile already has one: DeetsAccounts' `display_name` (editable on
/profile/) and `color`.

- DeetsSupport has its own D1 and cannot read DeetsAccounts'. **The page sends the name and
  colour with the comment**, and they are stored on it at post time. DeetsAccounts' session
  payload is `{u, e, iat}` — no name. The page sends what `DeetsAccount` (its own `/me`) gave
  it, capped at DeetsAccounts' own 24 characters and checked against the `#rrggbb` shape.
  Renaming later does not rewrite old comments.
- **The Worker assigns the owner label.** A verified primary owner is Aditya.
  A verified additional owner is DeetsMusic Support. A member's chosen name
  cannot give them the owner badge.

### Storage

**`replies` is widened.** A comment is a reply with an account behind it, so one table gives
one thread in one chronology, one `hidden` flag the whole thread obeys, and one thing for the
intake breaker to count. `author` takes a third value, `'member'`, and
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

The right-click menu on each comment on a thread page:

- **Hide / Show** — the `hidden` flag; hidden comments stay visible to the owner, dashed, like
  hidden posts.
- **Delete** — two clicks, a real delete.
- **Block account** — two clicks; inserts into `blocked`; that uid's comments are hidden and
  its new ones refused (403). Only possible because comments carry an identity; posts never
  can. **Lifting a block does NOT unhide what it hid** — he hides comments by hand too, and a
  sweep would undo that. Show is per-comment. Block appears only on a row that carries a `uid`,
  which is a member's comment and nothing else.
- **Edit** on his own replies ("Editing posts").

Routes under `/admin/` (cookie + `OWNER_UID` + allowlisted Origin): `PATCH`/`DELETE
/admin/replies/<id>`, `POST /admin/block`, `PATCH /admin/poll-options/<id>`. The owner's thread
read is the only one that carries `uid` and `blocked`, because his menu is the only thing that
acts on them. `mock.js` has matching handlers, so `?mock` speaks the same shapes, and its owner
flag follows the sign-in.

---

## Polls

Live since 2026-09-16. A commenter can put a **poll** on a thread, under their comment or
instead of one. People add options, vote for what they want, and the whole thing moves as the
votes land. A board card shows that a thread HAS a poll (`tagPoll`). Every string is his (zero
`[ph]`).

**Why a poll is a ballot when ▲ is not:** a poll rides a comment, and comments carry an
identity. So voting needs a DeetsAccounts sign-in, one vote per account per poll is enforced by
the worker, and a **blocked** account's votes drop out of the counts the moment its comments are
hidden. ▲ stays anonymous and stays a signal; a poll is signed and counts. Hold that line.

### A poll hangs off a comment

- **The comment's body is the question.** A poll "in place of a comment" is a row whose body is
  just the question.
- **One moderation unit.** Hide the comment and the poll goes with it; delete it and the poll
  and its votes go too.
- **One identity.** The poll's author is the row's `uid`, `name` and `color`.
- **A reporter's reply can never carry one.** `#t=` needs no account. Polls live on `#p=` and
  nowhere else.

### Storage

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

- **One row per pick, in both modes.** A vote deletes that account's rows for the poll and
  inserts the new set; a single-choice ballot carrying two options is a 400.
- **Caps:** 2 options minimum at creation, 6 maximum **including the ones voters add**, and an
  option's text capped like a title.
- **Closed is two flags OR'd.** `closed` is the author closing it by hand. Once the post's
  `state` is `fixed`, `wontfix` or `closed`, its polls stop taking votes and stand at their
  final counts, computed on read: no date, no cron.
- `multi` and `open_options` are fixed at creation (changing `multi` mid-poll would reinterpret
  ballots already cast). `open_options` ships on: anyone signed in may add an option.

### Wire

- `GET /p/<pid>` — a row that has a poll gains one:

  ```
  poll: { id, closed, closed_state, multi, open_options, yours,
          options: [ { id, text, votes } ],   // + hidden, uid for the owner
          mine: [ <option id>, … ] }         // this viewer's picks; [] if none
  ```

  `closed` is the OR'd value; `closed_state` says which of the two closed it (only the
  author's close can be reopened, and the two want different sentences). `yours` answers "may
  I close this": a member is never sent another row's uid. `votes` is a `GROUP BY` over
  `poll_votes`, minus blocked uids; hidden options drop out entirely, their votes with them.
- `POST /p/<pid>/comments` — takes an optional `poll: { options: [text, …], multi,
  open_options }` beside `body`. One request, so a comment and its poll cannot half-land.
- `POST /poll/<id>/vote` — `{ options: [id, …] }`, the **whole ballot**, replacing whatever that
  account had; `[]` takes the vote back. It answers with the fresh counts and `mine`. Rejected
  if the poll is closed, if a single-choice poll gets more than one, or if an id is not this
  poll's. Needs `ds_sess`, an allowlisted Origin, `POST_RL`, and the `blocked` check;
  `KILL_BOARDS` covers it.
- `POST /poll/<id>/options` — any signed-in, unblocked account, while `open_options` is on and
  the poll is open, up to the cap. Adding an option is not a vote.
- `PATCH /poll/<id>` — `{ closed }`, the poll's author or the owner.
- `PATCH /admin/poll-options/<id>` — `{ hidden }`, **owner only**, under `/admin/` so the one
  owner check covers it. An open option list is a moderation surface; this is what pays for it.
- `GET /posts` — carries `polls`, a **flag, not a tally**: a card says a thread HAS a poll and
  never how the vote is going.

### The page

- **Composing** (under the comment box, on `#p=` only, signed in): "Add a poll" stands beside
  Send, and the editor drops down under the pair: two empty rows to start, an add-a-row button
  up to the cap, each row removable, and a one-or-several toggle (the only place `multi` is
  set). One Send sends both. Rows move the way `animateClamp` does it (`--dur-med`,
  `--ease-ui`; `REDUCED` skips to the end state).
- **Options are cards side by side, not bars.** Each carries its label, its count and its share
  as a percentage. Four are in view; past four the row scrolls sideways (the shared `.shelf`,
  main.css, since 2026-12-14).
- **Most votes first**, ordered ONCE when the thread loads; a repaint never re-sorts. A tie
  keeps the order the options were added in.
- **The counts are there from the first look**, voted or not.
- **Picking is local; one Vote sends the ballot.** A click moves the draft and nothing leaves
  the page; Vote posts the whole thing once, and is off until there is something unsent.
  Unpicking everything and pressing Vote takes the vote back.
- **The share is data, not a rule.** It rides an inline custom property the stylesheet reads
  (as `--dm-who` does for a commenter's colour), so no geometry and no hex goes into
  `main.css`. The card `color-mix`es that much fill into its own surface.
- **Three kinds of control, three places:** **Vote** leads the line under the cards; **Close**
  (author and owner) sits at its far end; the **"add an option" box** stands open below a
  hairline of its own, disabled at the cap, Enter sends it. Signed out, the sign-in prompt
  stands where Vote would.
- **One control scale inside a poll:** cards, fields and buttons at 0.85rem; a button and the
  box beside it are the same height, and Vote and Add share a width floor.
- **Nothing reflows mid-use.** Every space a change will need is reserved before the change:
  the pick mark is in every card and only fades in, counts and shares have floors and tabular
  figures, the editor's remove-row slot is held at the two-row minimum, and the add-a-row
  button is disabled at the cap rather than removed.
- **Every poll button is `.dm-textbtn`, never `.dm-link`** (`.dm-link` dresses an `<a>`; on a
  `<button>` it leaves the browser's chrome showing).
- A new poll re-reads the board (it changes the card's flag). A vote does not.
- Closed: the controls go and the cards stay; closed by its author and closed because the
  thread was settled read differently.

`mock.js` mirrors all of it. Its seed carries four polls: a one-pick poll with a runaway option
(89 / 2 / 8), a several-pick one holding an option a member added and your own seeded vote, one
the author closed, and one closed by its thread (`closed = 0`, on a `fixed` post).

### What it costs

Against the free-plan ceilings ([archive/league.md](archive/league.md) keeps the table):

- **Worker requests (100k/day).** A vote is one POST, sent on Vote, not on a tick.
- **Rows written (100k/day).** A vote is a delete plus an insert per pick, ~4 write-units a
  pick, once per ballot.
- **Rows read (5M/day)** is the one that scales with success: `GET /p/<pid>` reads that poll's
  whole vote table for the `GROUP BY`, so a thread with 300 votes costs ~300 extra rows per
  view. **The lever, if a poll ever gets that big:** a denormalised `votes` count on
  `poll_options`, written by the vote route (it costs a recount on a block or a hidden option;
  the schema does not have to change to take it).
- **Never `dropBoards` on a vote.** A vote every few seconds would keep the 60 s board cache
  permanently empty, and every board load would re-read up to 400 post rows. The poll flag only
  changes when a poll is created or its comment is hidden, and both already drop the cache.
  Adding an option changes nothing a card shows and does not drop it either.

---

## Status

**Measured, not typed.** A Cron Trigger every five minutes fetches each
app's `health_url`, writes a `status_checks` row, and the board derives
up / degraded / down: three failures in a row is down, a mixed six-hour
window is degraded. Rows are kept 30 days. A hand-flipped status board
is stale within a week — it is only ever correct when the person who
flips it is already busy with an outage.

An app with no cheap `GET /health` has `health_url` `NULL`, and the board
shows it as unmonitored rather than guessing.

A desktop app cannot be probed. `deetsmusic` therefore shows the status
of **what it depends on** — the mint, the installer and the rooms worker
(the rows under "The page") — plus whatever notice is set by hand. The
board says so, so the distinction is not implied away.

**The mint is not the whole dependency.** The fault a DeetsMusic user
most often sees is on Apple's side (0.3.1: "your account is fine"), and
a board that probes only our workers stays green through it ("Ideas, not
built" › Apple in status).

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

`DeetsSolutions/deetsmusic/`, served at `deets.solutions/deetsmusic/`. A normal site tab:
`chrome.css` → `main.css` (the DeetsMusic section, `dm-` prefix), tokens for every colour and
every measurement, strings in `deetsmusic/strings.js`, and all 18 theme×skin combos must
survive. Its head carries the pre-paint script.

**Aditya leads the design.** Layout, structure, every user-facing string and the exact fields a
report carries are his. Claude adds `[ph]`-prefixed placeholders only, per the repo copy rule
(the page has zero `[ph]` today), and does not propose layout until asked. The product pass of
2026-10-06 (tagline, Features, Demos, Requirements) is recorded in
[archive/deetsmusic-page-pass.md](archive/deetsmusic-page-pass.md).

- **Files.** `deetsmusic/index.html` holds no copy of its own: it is filled from `strings.js`
  through `data-s` and `data-s-ph` (the text inside a `[data-s]` node is a stamped copy).
  `deetsmusic.js` is the page, `mock.js` is the in-page mock. The icon is
  `assets/deetsmusic/icon*.png`, from DeetsMusic's `src-tauri/icons/icon.png`.
- **The nav.** DeetsMusic is the first nav group after Home, before DeetsBall, DeetsHealth,
  Games, Blog and About Me, on every page. The label links to `/deetsmusic/`; its menu holds App (`/deetsmusic/`)
  and Demo (`/deetsmusic/demo/`); DeetsRadio left it when Radio retired (2026-12-14). The phone
  menu (`js/controls.js`) mirrors the desktop groups and reaches every tab.
- **Home** carries a DeetsMusic card (`index.html`, `js/home.js`, `.dm-homecard`): the latest
  release from the releases route, as version + date; the whole card links to the page. The card
  is in the HTML from the first frame with its version line's height held open, so the fetch
  only fills text and nothing below moves; a failed fetch leaves the card without a version.
- **Order.** The page bar: the title, a Download pill, Suggestions and Bug! pills (`#suggest`,
  `#report` open the matching form), the owner's Admin button, and the tagline in the bar's
  second tier. Below it: the notice, then Install beside Status, then Features, Demos
  (screenshots in the visitor's own look, `renderShots`), Requirements, then Release notes, then
  Suggestions beside Known issues, then Your posts, then the privacy and trademark footer.
  `#t=<code>` and `#p=<pid>` swap all of that for one post and its thread.
- **The Glass and Metal screenshots stay** (his call, 2026-12-13). `assets/deetsmusic/shots/`
  holds a shot per theme × the app's five skins. The site now offers only Press, Ocean and
  Cyber, so no visitor reaches the Glass and Metal ones, but they show the app's own skins.
  They are not dead assets: don't delete them.
- **Install.** The Windows mark, a colon, then **Download Directly** and **Windows Store** side
  by side (his layout, 2026-12-02; DeetsMusic `docs/ops/STORE.md` §7; DeetsMusic is on the
  Microsoft Store since 2026-11-19). The direct installer comes straight from R2 through the
  worker: `music-api.deets.solutions/update/deetsmusic/file/DeetsMusic_<v>_x64-setup.exe`. It is
  probably the main public download point; DeetsMusic RELEASE.md §6.6's lost-key runbook sends
  people here, and the remote `notice` links here. The GitHub repo
  (`deets-137/DeetsMusicWindows`) is public, MIT, with Issues and Discussions off.
- **The browser warning.** A browser download carries the web mark, so SmartScreen checks it.
  From 0.5.0 installers are Authenticode-signed by Aditya Sundaram (DeetsMusic RELEASE.md §6.9),
  so the prompt names the publisher; it still warns until download reputation builds. Tested
  2026-09-15 with 0.6.0: Edge warns "isn't commonly downloaded" (… › Keep, then Delete ▾ › Keep
  anyway) and Windows shows no blue screen after it; Firefox warns "not commonly downloaded",
  and then Windows shows "Windows protected your PC" (More info › Run anyway) when the file is
  opened. Chrome is untested. The install box shows `installSigned` plus the visitor's own
  browser's `installSteps_<browser>` line (user-agent: `Edg/` → edge, `Firefox/` → firefox,
  `Chrome/` → chrome), with an "Other browsers" button for the rest; an unknown browser sees all
  three. An ⓘ beside the signed line opens `installWhy`. Updates install silently either way.
- **The Status box has one row per checked service.** Each row is an entry in the worker's
  `apps` table, loaded with its own `/status?app=<id>`, with its own dot, word and 6-hour strip
  (72 checks; the worker exposes nothing older); the remote notice rides the `deetsmusic` row
  only. All three are monitored.
  - **DeetsMusic Gatekeeper** — app `deetsmusic`, probes `music-api.deets.solutions/health`:
    the token mint's key signs and `KILL` is off. A short outage stops new installs from
    playing; running installs keep their saved 14-day token.
  - **DeetsMusic installer** — app `deetsmusic-installer`, probes
    `music-api.deets.solutions/update/deetsmusic/health` (DeetsSupport `src/update.js`): 200
    when the newest live installer is in R2 at its indexed size. An R2 `head()`, so the file is
    never read; it answers before the rate limiter, because the cron's in-process probe has no
    client IP.
  - **DeetsMusic rooms** — app `deetsmusic-rooms`, probes `rooms.deets.solutions/health` (its
    own worker and repo, [DeetsMusicRooms](https://github.com/deets-137/DeetsMusicRooms);
    [rooms-status.md](rooms-status.md)). A real fetch across the edge, so it is the only row
    that sees DNS. Down here means rooms stop — including rooms already playing — and nothing
    else in DeetsMusic is affected.
  - The first two probes run in-process (a Worker cannot fetch its own custom domain), so
    neither sees DNS or the edge.
- **Releases come from `GET music-api.…/update/deetsmusic/releases`** (shape in DeetsMusic
  RELEASE.md §6.2): `latest` plus every row newest first, D1-free, before `KILL`, cached five
  minutes. `notes` is what `release:publish` wrote into the index, so the page and the app's
  update offer show one text.
  - **Full history.** 0.1.3–0.4.1 predate the updater and have no signature; they are
    notes-only rows with no download.
  - **Withdrawn releases stay on the page** as notes, marked withdrawn, with no download and an
    optional `withdrawn_reason`.
  - **`notes` is markdown** (paragraphs and bold). Render that subset as text, never as HTML.
  - **The layout:** every open release is two panes, its changes' bold lead-ins down the left
    and the chosen change's notes sliding in on the right, with any `**Also:**` paragraph as a
    quieter last entry. The newest release is open by default and folds shut, remembered in
    `deets-dm-latest-open`. Earlier releases are a row of cards (past four, it scrolls
    sideways: the shared `.shelf`, main.css); a card opens its release under the row.
- **Report fields** match what the worker takes: title, details, and, on a bug only, an optional
  app version sent as `meta.version`.
- **Your posts** is this browser's list of codes, sent or opened, kept in `localStorage`
  (`deets-dm-mine`), with each entry's `seen` reply count ("Replies reach the filer").
- **Trademark notice.** "Apple Music is a trademark of Apple Inc. … not affiliated with,
  sponsored by, or endorsed by Apple" appears in the app, the README and this page's footer.
- **The privacy promise** in "The mint tenant" above is what the page says, with the read marks
  (`privacy3`) and the signed-in post id ("Editing posts").
- **`?mock`** answers with the worker's exact response shapes, so every state can be judged
  whatever the live boards hold. It uses the real release-note text; every post and the
  withdrawn 0.2.2 row are invented and marked `[mock]`. The modes are `?mock`, `?mock=up`,
  `?mock=down` (with a notice) and `?mock=empty` (the releases route returns 404). A seeded
  private ticket with replies lives at `#t=mockticket000001`.
- **Live mode** calls production from localhost. That works only on port 8787 or 8788, the two
  dev ports in the worker's `ALLOWED_ORIGINS`.

The second tenant (`deets.solutions` itself) gets its own page or a section when it has
something to show; the worker already serves it by `?app=`.

### Later (ideas for the page)

Left from the product pass's "Later" list (2026-10-06); each is his fork before it is built.
Full text in [archive/deetsmusic-page-pass.md](archive/deetsmusic-page-pass.md) §6.

- **Support path:** one line on which board takes ideas, which takes bugs, and that the app's
  Settings › Bugs form sends a private report with the log; one real contact (his fork).
- **Contrast:** measure the faint secondary text in every dark theme; fix it at the token.
- **The earlier-releases row:** a cue that it scrolls sideways.
- **A sticky Download pill** once the hero scrolls away.
- **Collapse Release notes** under Features.
- **A privacy / telemetry line** and a **sign-in explainer** (how the Apple sign-in works, when
  it expires, how to sign out).
- **Benchmarks:** RAM, CPU, cold start against Apple's app and the others, method published
  with the numbers (the app repo's `scripts/heaviness-sample.ps1`, `npm run bench`).
- **A tip jar**, before the Reddit launch post, once he has read Apple's MusicKit terms on
  "indirectly monetize access". (The admin page's Donate tab already sets the app's Donate
  panel total.)
- **The Reddit launch post** (r/AppleMusic first).
- **winget** as another channel. Not decided.

---

## Signed announcements

With the legacy Worker, the owner can set up the first browser and read the
donation total. Publishing and browser approval stay disabled. Older reports
remain visible and a dash marks missing measurements.

With the updated Worker, the Publishing tab uses owner-only
GET and POST /admin/announcements. Generate the non-exportable P-256 key in the
publishing browser and pin its public value in the app and Worker. Preview, publish,
edit and withdraw use plain text. History and live-channel usage counts stay visible
to the owner. Only current messages go in public configuration. Mock mode has a
separate IndexedDB key. No production key comes from the mock.

Publishing also signs the Donate total with the same key. The legacy Donate and
Announcements anchors both open Publishing. The Worker rejects stale saves.
Owners is the device and account page. The first browser and primary account
approve each new device after checking its 15-minute request code, account and
public key. A new account gains full DeetsMusic admin access. Revoke browser
removes publishing rights from that key. Remove owner also removes admin access.
The public thread and the Inbox label the primary owner's replies Aditya and
other owners' replies DeetsMusic Support. Only a reply's author can edit its text.

Growth keeps running counts alongside reported input days, listening days, coverage
and returns. Features adds repeat use and playback outcomes. Health uses version
reports. The playback warning uses failed starts. The older listening figures remain.

## Ideas, not built

Nothing below exists in code. The full designs, with his calls so far, are in
[archive/support-history.md](archive/support-history.md) ("The forum page", "Deets posts",
"Pictures on posts", "Editing posts", "Next step — a thread's size on its card", "Open").

- **The forum page** (his ask, 2026-10-30): a page of its own at `/deetsmusic/forum/` with
  more room for the boards and threads than the bottom of the DeetsMusic page. Not designed; he
  leads it.
- **Deets posts** (designed 2026-10-30): a poll or suggestion he writes on the admin page,
  pinned on the forum and received by every install (his calls D1 A one record, D2 A a per-poll
  random key in the app, D3 A a toast once then the Updates panel, D4 A a signing key in his
  browser that the app checks).
- **Pictures on posts** (designed 2026-10-30): his attach publicly, users' privately (P1 A),
  in a new R2 bucket served from `support.deets.solutions/img/<id>`.
- **A poster edits their post within 2 hours, or deletes it** into the archive
  (`deleted_by = 'poster'`). Not designed.
- **A thread's size on its card:** a `comments` count from `GET /posts`. If built, the three
  reply write paths must call `dropBoards` in the same change. Behind it: a Copy link for
  `#p=`, and sort or filter by discussion.
- **Apple in status:** the cron could mint its own token and send one cheap catalog request.
  That is a use of the developer token beyond serving installs; Aditya's read under the terms
  first.
- **Help before "report":** no user guide exists; DeetsMusic AGENT-SETUP.md §5 and the release
  notes' Installing sections answer the commonest faults.
- **Update and download history beyond 14 days** on the admin page (needs the worker).

---

## Cost

D1 free tier, one worker, a five-minute cron. Reads are small and writes
are human-paced. R2 storage is free to 10 GB and egress is free, so every
installer is kept. Nothing here approaches a paid tier at this traffic.
The one thing that could is an intake flood, which is what the rate
limit, the body cap, the intake breaker and `KILL` / `KILL_BOARDS` are for.

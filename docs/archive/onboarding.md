---
status: archived
sources: []
updated: 2026-12-08
---
# Onboarding — the first-run walk

> **RETIRED 2026-12-08 (his call: not needed anymore).** It never went live: it was held
> back from every push, then switched off on 2026-10-23. Everything it used is now out of
> the site and kept here:
>
> - [walk.js](walk.js): the walk itself, verbatim (never committed before this).
> - "The removed code" at the end of this doc: the walk's CSS (`main.css`), its `--walk-*`
>   tokens (`skin.css`), the `walker-cycle` keyframes and `.set__row--go` (`chrome.css`),
>   the Settings panel's `action` row type and the Tips/tour strings (`controls.js`), and
>   the strolls' pause guard (`walkers.js`), as a diff.
>
> To bring it back, re-add those, then the two hooks below. Everything after this note is
> the doc as it stood while parked.
>
> **Built 2026-09-24, on the home page only.** All copy is `[ph]`, waiting for his pass.
> Ported from DeetsMusic's walk (DeetsMusic repo: `src/walk.ts`,
> `docs/features/ONBOARDING.md` §4). Read that doc for the ideas behind it; this one only
> covers what the site does differently.
>
> **DISABLED 2026-10-23 (his call; he revamps it the week after).** `js/walk.js` stays on
> disk, untracked. Its two hooks came out of the working tree, so nothing loads it and
> `?tour` does nothing. To turn it back on, put both back:
>
> - `index.html`, after the `walkers.js` script tag:
>   `<script src="js/walk.js?v=2026-09-24" defer></script>`
> - `js/controls.js`, a section after the one that ends with the `toasts` row:
>
>   ```js
>   {
>     // The first-run walk lives on the home page (js/walk.js); ?tour starts
>     // it from step 1 whichever page this row was pressed on.
>     title: S.tips,
>     defaultOpen: true,
>     rows: [
>       { kind: "action", id: "tour", label: S.tour, hint: S.tourHint,
>         run: function () { location.href = "/?tour"; } },
>     ],
>   },
>   ```

Deets and Happy, the sprites that stroll along the bottom of every page (`js/walkers.js`),
walk to the thing each step names and stand beside it. A speech card in the toast material
holds the sentence.

**Files:** `js/walk.js` (the steps, the `[ph]` copy table `W`, and the logic),
the walk block in `styles/main.css`, the `--walk-*` tokens in `styles/skin.css`, and
the Settings › Tips row in `js/controls.js`.

## The steps (his picks, 2026-09-24)

| # | Stands by | Moves on when |
|---|---|---|
| 1 | the name (`.page-bar__title`): hello | Next |
| 2 | the DeetsMusic nav menu (App + Demo); on narrow screens, the DeetsMusic home card | Next, or the menu opens (hover/focus) |
| 3 | the Cool Stuff card title | Next |
| 4 | the Resume button | Next |
| 5 | the Vibe button | Next, or the Vibe menu opens |
| 6 | the middle of the screen: the send-off, with **Let's go** | — |

Steps 2 and 5 have an `openText`, a shorter line the card switches to while that menu is
open. The walk waits for the menu to close before it walks to the next step.

## What's different from DeetsMusic

- **Next is always on the card.** In the app, doing the thing moves the step on, and Next
  only appears after 9 s. On the site almost every thing to do is a link, and following a
  link leaves the page. So Next is there from the start, and only the two steps whose thing
  to try doesn't leave the page (a hover menu, the Vibe menu) also move on by themselves.
- **The layer sits under the header** (z 9; header 10). Both menus the walk asks you to
  open live in the header, so they always draw over the walk and the pointer never lands
  on the card on its way into a menu. The walk also steps aside, like the app's.
- **State is `localStorage["deets-tour"]`**: the NEXT step, `0` = done. There is no
  settings file to put it in. A visitor who follows a link mid-walk picks it up at the same
  step when they come back to the home page.

## When it runs

- **First visit to the home page.** "First" means no `deets-*` key in localStorage. Anyone
  who has picked a look, changed a setting or signed in has one, so regular visitors are
  never shown it unprompted.
- **`deets.solutions/?tour`**: always starts at step 1. This is the URL to put on job
  applications. The parameter is removed from the URL, so a reload resumes the walk instead
  of starting it again.
- **Settings › Tips › Show the tour again** opens `/?tour` from any page.
- Skip the tour, Let's go and Escape all end it (`deets-tour` = 0). Escape doesn't end it
  while a header menu is open, because that Escape closes the menu.
- While it runs, `walkers.js` sends no ambient strolls. Deets can't be in two places.
- Reduced motion: the sprites are placed, not walked, nothing pulses, and the walk still
  works.

## Testing

Clear the key and reload, or open `/?tour`:

```js
localStorage.removeItem("deets-tour")   // then reload: runs only if no other deets-* key exists
```

## Not built

- Walks on other pages (games, journals, DeetsMusic). This was considered and not picked
  on 2026-09-24; the home walk comes first.
- A framing header on `/deetsmusic/demo/`. That's part of the recruiter-path idea in
  HANDOFF, not this walk.

## The removed code

Retired 2026-12-08: every `-` line below left the site. Re-add by hand.

```diff
diff --git a/js/controls.js b/js/controls.js
index 32f2a7f..5754140 100644
--- a/js/controls.js
+++ b/js/controls.js
@@ -148,9 +148,6 @@
     sure: "Sure?",               // DeetsMusic's confirm-by-rearming label
     lightLook: "Light default look",
     darkLook: "Dark default look",
-    tips: "Tips",                    // DeetsMusic's section name
-    tour: "Show the tour again",     // DeetsMusic's row label
-    tourHint: "Deets and Happy walk you round the home page, the way they did on your first visit",
     // The compact bar's page pill, on a page the nav doesn't list
     // (Profile, Privacy, 404). His call, 2026-11-25: no [ph].
     pages: "Pages",
@@ -455,9 +452,8 @@
      place: theme and skin stay in their flyouts above. Everything applies
      live; there is no Save. Row kinds: toggle (key: boolean), choice (key +
      up to three [value, label] options, a split pill), range (key 0–100; a
-     drag previews through previewSkin, the release writes the store), action
-     (no key; a button that calls `run`). A row with `when` shows only while
-     it holds (the skin-only rows). */
+     drag previews through previewSkin, the release writes the store). A row
+     with `when` shows only while it holds (the skin-only rows). */
   function skinIs(id) { return document.documentElement.getAttribute("data-skin") === id; }
   var SECTIONS = [
     {
@@ -602,12 +598,6 @@
           half.setAttribute("data-focus", "row:" + r.id + ":" + o[0]);
           half.addEventListener("click", function () { setSetting(r.key, o[0]); });
         });
-      } else if (r.kind === "action") {
-        node = make("button", "set__row set__row--go");
-        node.type = "button";
-        node.setAttribute("data-focus", "row:" + r.id);
-        node.appendChild(label);
-        node.addEventListener("click", r.run);
       } else {
         var v = clamp100(setting(r.key));
         node = make("div", "set__row set__row--range");
diff --git a/js/walkers.js b/js/walkers.js
index c2d1f46..5b34cb8 100644
--- a/js/walkers.js
+++ b/js/walkers.js
@@ -138,10 +138,8 @@
 
   function schedule(delayRange) {
     setTimeout(function () {
-      // A hidden tab skips its turn — the stroll would play to nobody. So
-      // does the first-run walk (walk.js): Deets can't be in two places.
-      var touring = window.DeetsWalk && window.DeetsWalk.active();
-      if (!document.hidden && !touring) spawn(randomKind());
+      // A hidden tab skips its turn — the stroll would play to nobody.
+      if (!document.hidden) spawn(randomKind());
       schedule(NEXT_DELAY);
     }, rand(delayRange[0], delayRange[1]) * 1000);
   }
diff --git a/styles/chrome.css b/styles/chrome.css
index 87f5290..55259ee 100644
--- a/styles/chrome.css
+++ b/styles/chrome.css
@@ -337,11 +337,6 @@ body::before {
 @keyframes walker-frames {
   to { transform: translateX(calc(var(--fw) * -4)); }
 }
-/* The background-position cycle, kept for the first-run walk's sprites
-   (main.css .walk__sprite), which are drawn as plain backgrounds. */
-@keyframes walker-cycle {
-  to { background-position-x: calc(var(--fw) * -4); }
-}
 .walker__sprite--deets {
   --fw: 32px;
   --fh: 64px;
@@ -1386,10 +1381,8 @@ body::before {
   color: var(--text);
   text-align: left;
 }
-.set__row--toggle,
-.set__row--go { cursor: pointer; }
-.set__row--toggle:hover,
-.set__row--go:hover { background: var(--surface-hover); }
+.set__row--toggle { cursor: pointer; }
+.set__row--toggle:hover { background: var(--surface-hover); }
 /* A choice keeps its pill on the label's line; it wraps under the label
    only when the row is too narrow. */
 .set__row--choice { flex-wrap: wrap; }
diff --git a/styles/main.css b/styles/main.css
index 50f306f..e739a56 100644
--- a/styles/main.css
+++ b/styles/main.css
@@ -817,160 +817,6 @@
 .home-card__link { color: inherit; text-decoration: none; }
 .home-card__link:hover { text-decoration: underline; text-decoration-color: var(--border); }
 
-/* ── The first-run walk (js/walk.js; docs/onboarding.md) ────────────
-   Deets and Happy walk to the thing a step names and stand beside it; a
-   speech card in the toast material holds the sentence. z 9: over the page
-   and the ambient walkers (5), under the header (10), so the menus two
-   steps ask you to open always draw over the walk. The sprite frame sizes
-   are the art's (the walker block in chrome.css keeps the same ones). */
-.walk {
-  position: fixed;
-  inset: 0;
-  z-index: 9;
-  pointer-events: none;
-}
-.walk__stop {
-  position: absolute;
-  left: 0;
-  top: 0;
-  display: flex;
-  flex-direction: column;
-  align-items: flex-start;
-  gap: var(--walk-card-gap);
-  max-width: calc(100vw - 2 * var(--space-2));
-  transition: left var(--walk-travel) var(--ease-ui),
-              top var(--walk-travel) var(--ease-ui),
-              opacity var(--dur-med) var(--ease-ui);
-}
-.walk__stop.is-leaving { opacity: 0; }
-.walk__pair {
-  display: flex;
-  align-items: flex-end;
-  gap: var(--walk-pair-gap);
-}
-.walk__sprite {
-  flex: none;
-  width: var(--fw);
-  height: var(--fh);
-  background-repeat: no-repeat;
-  background-size: var(--fw) var(--fh);
-  image-rendering: pixelated;
-  transform-origin: 50% 100%;
-}
-.walk__deets {
-  --fw: calc(32px * var(--walk-scale));
-  --fh: calc(64px * var(--walk-scale));
-  background-image: url("../assets/sprites/deets/idle_down.png");
-}
-.walk__happy {
-  --fw: calc(32px * var(--walk-scale));
-  --fh: calc(32px * var(--walk-scale));
-  background-image: url("../assets/sprites/happy/sit_side.png");
-}
-/* Walking: the 4-frame side strips, on the walkers' own cycle. The strips
-   face LEFT, so rightward travel mirrors them; standing, Deets faces you
-   and Happy sits. */
-.walk__stop[data-move="walk"] .walk__sprite {
-  background-size: calc(var(--fw) * 4) var(--fh);
-  animation: walker-cycle var(--walk-cycle) steps(4) infinite;
-}
-.walk__stop[data-move="walk"] .walk__deets { background-image: url("../assets/sprites/deets/walk_side.png"); }
-.walk__stop[data-move="walk"] .walk__happy { background-image: url("../assets/sprites/happy/walk_side.png"); }
-.walk__stop[data-move="walk"][data-way="right"] .walk__sprite { transform: scaleX(-1); }
-
-.walk__card {
-  pointer-events: auto;
-  position: relative;
-  box-sizing: border-box;
-  width: var(--walk-card-w);
-  max-width: 100%;
-  background: var(--menu-surface);
-  -webkit-backdrop-filter: var(--menu-backdrop);
-  backdrop-filter: var(--menu-backdrop);
-  border: 1px solid var(--border);
-  border-left: var(--walk-stripe) solid var(--title);
-  border-radius: var(--radius-panel);
-  box-shadow: var(--shadow-panel);
-  padding: var(--walk-card-pad);
-  color: var(--text);
-  font-family: var(--font-body);
-  font-size: var(--walk-fs);
-  line-height: var(--lh-text);
-  animation: walk-card-in var(--pop-in) var(--pop-ease) both;
-}
-/* The arrow that names the target, on the card's top or bottom edge;
-   walk.js lines --walk-point-x up with the target's middle. */
-.walk__card::before {
-  content: "";
-  position: absolute;
-  left: var(--walk-point-x, var(--space-3));
-  width: 0;
-  height: 0;
-  border-left: calc(var(--walk-point) / 2) solid transparent;
-  border-right: calc(var(--walk-point) / 2) solid transparent;
-  transform: translateX(-50%);
-}
-.walk__stop[data-point="up"] .walk__card::before { bottom: 100%; border-bottom: var(--walk-point) solid var(--border); }
-.walk__stop[data-point="down"] .walk__card::before { top: 100%; border-top: var(--walk-point) solid var(--border); }
-.walk__stop[data-point="none"] .walk__card::before { content: none; }
-/* Pointing down means the card is above the target: the sprites go under it. */
-.walk__stop[data-point="down"] { flex-direction: column-reverse; }
-/* Tucked: a menu leaves no room for the card, so only the pair waits. */
-.walk__stop[data-tuck="1"] .walk__card { display: none; }
-
-.walk__step {
-  display: block;
-  margin-bottom: var(--space-1);
-  color: var(--subtext);
-  font-size: var(--walk-fs-small);
-  font-variant-numeric: tabular-nums;
-}
-.walk__text { margin: 0; overflow-wrap: break-word; }
-.walk__actions {
-  display: flex;
-  flex-wrap: wrap;
-  justify-content: flex-end;
-  gap: var(--space-2);
-  margin-top: var(--space-2);
-}
-/* The toast button idiom. */
-.walk__btn {
-  padding: var(--space-1) var(--space-2);
-  background: none;
-  border: 1px solid var(--border);
-  border-radius: var(--radius-control);
-  color: var(--text);
-  font-family: inherit;
-  font-size: var(--walk-fs-small);
-  cursor: pointer;
-  transition: background var(--dur-fast) var(--ease-ui);
-}
-.walk__btn:hover { background: var(--surface-hover); }
-.walk__btn:focus-visible { outline: var(--focus-ring-w) solid var(--title); outline-offset: var(--focus-ring-off); }
-/* Skip is the quiet one: leaving is not the action to dress up. */
-.walk__btn--skip { border-color: transparent; color: var(--subtext); }
-.walk__btn--skip:hover { color: var(--text); }
-
-/* The thing a step names, while that step waits: a ring that breathes. */
-.walk-target {
-  outline: var(--focus-ring-w) solid var(--title);
-  outline-offset: var(--focus-ring-off);
-  animation: walk-target var(--walk-cycle) var(--ease-ui) infinite alternate;
-}
-@keyframes walk-card-in {
-  from { opacity: 0; transform: translateY(var(--pop-shift)); }
-}
-@keyframes walk-target {
-  from { outline-color: transparent; }
-}
-/* Reduced motion: the sprites are placed, not walked, and nothing pulses.
-   The walk itself still runs. */
-@media (prefers-reduced-motion: reduce) {
-  .walk__stop { transition: none; }
-  .walk__stop[data-move="walk"] .walk__sprite { animation: none; }
-  .walk__card, .walk-target { animation: none; }
-}
-
 /* The left column: the DeetsMusic card, then the SOTD hub, which grows to
    meet the side stack's height. */
 .home__main {
diff --git a/styles/skin.css b/styles/skin.css
index 164d254..44538ad 100644
--- a/styles/skin.css
+++ b/styles/skin.css
@@ -229,24 +229,6 @@
   --cover-in-dur:   0.22s;
   --cover-in-ease:  cubic-bezier(0.4, 0, 1, 1);      /* eases in, so the cover lands softly */
 
-  /* -- first-run walk (js/walk.js; docs/onboarding.md) -------- */
-  /* Deets and Happy lead a first visitor round the home page. The speech
-     card wears the toast material; these are its geometry. The sprites'
-     own frame sizes are the art's, not a choice, and live with the walker
-     rules in main.css. Values match DeetsMusic's walk tokens. */
-  --walk-card-w:   19rem;             /* the toast host's width */
-  --walk-card-pad: var(--space-2) var(--space-3);
-  --walk-card-gap: var(--space-2);    /* between the sprites and the card */
-  --walk-pair-gap: var(--space-1);    /* between Deets and Happy */
-  --walk-gap:      10px;              /* clearance between the group and its target */
-  --walk-point:    14px;              /* the arrow that names the target */
-  --walk-scale:    2;                 /* pixel art doubled, like walkers.js */
-  --walk-cycle:    0.571s;            /* the walkers' rate: steps(4) at 7 fps */
-  --walk-travel:   0.75s;             /* one stop to the next */
-  --walk-fs:       0.9rem;
-  --walk-fs-small: 0.8rem;            /* the step count and the buttons */
-  --walk-stripe:   3px;               /* the card's left stripe, like a toast's */
-
   /* -- Portfolio --------------------------------------------- */
   --gate-dur:       0.9s;             /* the download gate: open, drop through, close */
 
```

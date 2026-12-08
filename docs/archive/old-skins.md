---
status: archived
sources: []
updated: 2026-12-08
---
# Retired skins: Vanilla, Glass, Metal

> **RETIRED 2026-11-24 (his call).** The first step of consolidating the look system.
> Saved picks go to their closest feel (Vanilla → Press, Glass → Ocean, Metal → Cyber)
> through `RETIRED` in `js/controls.js` and the mirrored `R` map in every pre-paint
> head script.

What left with them: their `skin.css` blocks, Glass's aurora layer, canvas dim and four
Settings rows, Metal's per-theme metals and paints (`palette.css`, `themes.css`), and
Vanilla's title underline.

## The removed code

Below is commit `aeb89d7`'s diff to `styles/` and `js/controls.js`, verbatim. Every `-`
line is retired code. The commit also touched the 18 pre-paint head scripts, `_headers`
(the CSP hash) and the docs. Those parts aren't kept here because they only mapped the
ids over.

(This doc was meant to land with that commit, but `docs/archive/` is gitignored, so it
was never committed. It was rebuilt from git on 2026-12-08.)

## Bringing one back

1. Re-add its `skin.css`, `palette.css`/`themes.css` and `chrome.css` blocks from the
   diff below, by hand. Don't reverse-apply the whole diff: the same commit also fixed the
   Vibe flyouts (`fitFlyout` and its CSS), and those `+` lines are live code to keep.
2. Put its entry back in the skin `options` in `controls.js` (and Glass's Settings rows,
   if it's Glass).
3. Take it **out** of `RETIRED` and out of the `R` map in every pre-paint head script
   (22 pages, `404.html` included). Those scripts must stay byte-identical, and the
   change needs a new hash in `_headers`' CSP. See
   [architecture.md](../architecture.md), "Renaming a theme or skin id".
4. Check every theme × skin combo (now 6 × 4 = 24).

```diff
diff --git a/js/controls.js b/js/controls.js
index ef1d3c2..8268f76 100644
--- a/js/controls.js
+++ b/js/controls.js
@@ -5,7 +5,7 @@
 
    The attributes are also set inline in each page's <head> (before CSS) to
    avoid a flash of the defaults on load; this script wires the picker,
-   keeps localStorage in sync, and injects the ocean + aurora + storm layers. */
+   keeps localStorage in sync, and injects the ocean + storm layers. */
 (function () {
   "use strict";
 
@@ -36,13 +36,12 @@
       // theme default above. Kept in sync with the inline pre-paint script in
       // each page's <head>.
       def: function () { return osPair().skin; },
+      // Three since 2026-11-24 (his call): Vanilla, Glass and Metal retired
+      // to their closest feel (RETIRED below).
       options: [
-        { id: "vanilla",      label: "Vanilla" },
         { id: "press",        label: "Press" },
         { id: "ocean",        label: "Ocean" },
-        { id: "glass",        label: "Glass" },
-        { id: "cyber", label: "Cyber" },
-        { id: "metal",        label: "Metal" },
+        { id: "cyber",        label: "Cyber" },
       ],
     },
   };
@@ -74,6 +73,10 @@
     viper:      "black-red",
     cyberstorm: "cyber",
     "retro-future": "cyber",
+    // 2026-11-24: three skins retired to their closest feel (his call)
+    vanilla:    "press",
+    glass:      "ocean",
+    metal:      "cyber",
   };
 
   function current(axis) {
@@ -127,6 +130,8 @@
     oceanCardsHint: "Ocean only. How solid the sunken cards are. Lower: the sea shows through",
     oceanLight: "Album light",       // DeetsMusic's row label
     oceanLightHint: "Ocean only. How strongly today's Song of the Day cover lights the sea. High: the waves glow like neon, and cost more on a PC without a graphics card",
+    // Glass's four rows: unused since Glass retired (2026-11-24). His
+    // words, so his call to delete them (and bgMotionHint still names Glass).
     glassCanvas: "Canvas glow",
     glassCanvasHint: "Glass only. How brightly the colors glow on the background. The cards do not change",
     glassDim: "Dim canvas",
@@ -170,8 +175,7 @@
      from storage. */
   var SETTINGS_KEY = "deets-settings";
   var FOLDS_KEY = "deets-settings-folds";
-  // The skins' tuned values (his call, 2026-09-15): Glass ships with his
-  // slider values (a first-visit look until 2026-10-23), Ocean (the dark
+  // The skins' tuned values (his call, 2026-09-15): Ocean (the dark
   // first-visit look, now with Black & Red) with
   // soft edges, cards at 60% and the album light at 80 (his calls,
   // 2026-10-11; 80 is his app's value). The CSS var() fallbacks and the sand selector mirror these, so
@@ -183,10 +187,6 @@
     oceanSand: 20,             // Ocean sand: 0–100 across --sand-reach-min…max
     oceanCardOpacity: 60,      // Ocean, 0–100: how solid the sunken cards are (100 = solid)
     oceanLight: 80,           // Ocean album light: 0 = the plain sea, 100 = neon crests (js/ocean.js)
-    glassCanvasGlow: 74,       // Glass, 0–100: aurora strength (50 = as the skin writes it)
-    glassCanvasDim: 21,        // Glass, 0–100: darkens the canvas; the cards undo it
-    glassBacklight: 65,        // Glass, 0–100: the light behind each card
-    glassTint: 26,             // Glass, 0–100: the card color over the backlight
     toasts: "all",             // "failures" = warn + error (+ questions) only
   };
   function readJSON(key) {
@@ -220,10 +220,6 @@
      blocks in skin.css read (other skins ignore them). Applied at once, so a
      returning visitor's values land as early as this deferred script runs. */
   var SKIN_PROPS = {
-    glassTint:       ["--glass-tint", "%"],
-    glassBacklight:  ["--glass-backlight", ""],
-    glassCanvasGlow: ["--glass-canvas", ""],
-    glassCanvasDim:  ["--glass-canvas-dim", ""],
     oceanSand:       ["--ocean-sand", ""],
     oceanCardOpacity: ["--ocean-card-opacity", ""],
     oceanLight:     ["--ocean-light", ""],
@@ -259,12 +255,9 @@
      the OS asks for reduced motion. Never on page load: navigations are full
      reloads, and a cover on every click would feel slow. */
   var SKIN_FONTS = {
-    vanilla: ['12px "Liberation Serif"'],
     press: ['12px "Anton"', '12px "IBM Plex Mono"'],
     ocean: ['12px "Cinzel"', '12px "Spectral"'],
-    glass: [],
-    "cyber": ['12px "Orbitron"', '12px "Rajdhani"'],
-    metal: ['12px "Bahnschrift"'],   // Windows' own face: nothing bundled, only warmed
+    cyber: ['12px "Orbitron"', '12px "Rajdhani"'],
   };
   var cover = { phase: null, jobs: [], timer: 0 };
   // A time token ("0.8s" / "70ms") in ms.
@@ -394,10 +387,42 @@
     if (willOpen) {
       group.classList.add("is-open");
       group.querySelector(".menu__row").setAttribute("aria-expanded", "true");
+      fitFlyout(group);
     }
     return willOpen;
   }
 
+  /* Keep an open flyout inside the window. It hangs down from its row, so
+     from the dock at the bottom left (the wide layout) the Skin list ran
+     off the screen (2026-11-24). Slide it up by whatever passes the
+     bottom edge; one taller than the window is capped and scrolls. Read
+     from offsetTop / offsetHeight, which ignore the pop's entry transform. */
+  function fitFlyout(group) {
+    var flyout = group.querySelector(".flyout");
+    if (!flyout) return;
+    flyout.style.top = "";
+    flyout.style.maxHeight = "";
+    flyout.style.overflowY = "";
+    var cs = getComputedStyle(flyout);
+    var edge = parseFloat(cs.marginLeft) || parseFloat(cs.marginRight) || 8;   // the gap it keeps from the menu
+    var room = window.innerHeight - 2 * edge;
+    var base = group.getBoundingClientRect().top;
+    var top = flyout.offsetTop;
+    var h = flyout.offsetHeight;
+    if (h > room) {
+      flyout.style.maxHeight = room + "px";
+      flyout.style.overflowY = "auto";
+      h = room;
+    }
+    var bottom = base + top + h;
+    if (bottom > window.innerHeight - edge) top -= bottom - (window.innerHeight - edge);
+    if (base + top < edge) top = edge - base;
+    if (top !== flyout.offsetTop) flyout.style.top = top + "px";
+  }
+  window.addEventListener("resize", function () {
+    document.querySelectorAll(".menu__group.is-open").forEach(fitFlyout);
+  });
+
   function make(tag, cls, text) {
     var node = document.createElement(tag);
     if (cls) node.className = cls;
@@ -431,7 +456,6 @@
      (no key; a button that calls `run`). A row with `when` shows only while
      it holds (the skin-only rows). */
   function skinIs(id) { return document.documentElement.getAttribute("data-skin") === id; }
-  function glass() { return skinIs("glass"); }
   var SECTIONS = [
     {
       title: S.look,
@@ -450,12 +474,6 @@
           when: function () { return skinIs("ocean"); } },
         { kind: "range", id: "oceansand", label: S.oceanSand, hint: S.oceanSandHint, key: "oceanSand", unit: "%",
           when: function () { return skinIs("ocean") && setting("oceanEdges") === "sand"; } },
-        // Glass: the layers in paint order, back to front — the background
-        // (glow, then its dim), then the card (its backlight, then the tint).
-        { kind: "range", id: "glasscanvas", label: S.glassCanvas, hint: S.glassCanvasHint, key: "glassCanvasGlow", unit: "%", when: glass },
-        { kind: "range", id: "glassdim", label: S.glassDim, hint: S.glassDimHint, key: "glassCanvasDim", unit: "%", when: glass },
-        { kind: "range", id: "glassbacklight", label: S.glassBacklight, hint: S.glassBacklightHint, key: "glassBacklight", unit: "%", when: glass },
-        { kind: "range", id: "glasstint", label: S.glassTint, hint: S.glassTintHint, key: "glassTint", unit: "%", when: glass },
         { kind: "choice", id: "toasts", label: S.toasts, hint: S.toastsHint, key: "toasts",
           options: [["all", S.everything], ["failures", S.failures]] },
       ],
@@ -920,7 +938,7 @@
     syncMode();
   }
 
-  /* The ambient layers (ocean / aurora / storm). Each is injected once and
+  /* The ambient layers (ocean / storm). Each is injected once and
      inert (CSS display:none) until the active skin opts in via its
      --*-display token. Motion is CSS (chrome.css + skin.css keyframes) and
      animates transform + opacity only, so the compositor moves already-
@@ -993,15 +1011,6 @@
     if (window.DeetsOcean) window.DeetsOcean.offer(songs);
   }
 
-  /* Aurora: three blobs, one gradient each (Glass's --aurora-* tokens). */
-  function buildAurora() {
-    var sky = layer("aurora");
-    [1, 2, 3].forEach(function (n) {
-      sky.appendChild(document.createElement("div")).className = "aurora__blob aurora__blob--" + n;
-    });
-    return sky;
-  }
-
   /* Storm: four bolts, two down each edge. A bolt is painted once (glow
      included) and revealed by a WIPE: the strike box slides down and clips
      it while the hold box counter-slides, so the bolt itself stays still.
@@ -1057,7 +1066,7 @@
   };
 
   function init() {
-    inject(buildOcean()); inject(buildAurora()); inject(buildStorm()); inject(layer("boot-cover"));
+    inject(buildOcean()); inject(buildStorm()); inject(layer("boot-cover"));
     watchVisibility(); watchOcean(); buildMenu(); buildNavMenu();
   }
 
diff --git a/styles/chrome.css b/styles/chrome.css
index cf34e35..6ad42a2 100644
--- a/styles/chrome.css
+++ b/styles/chrome.css
@@ -18,9 +18,9 @@
    "Token stamps"); a preload that misses its import downloads twice.
    ============================================================ */
 @import "./fonts.css?v=2026-11-24";
-@import "./palette.css?v=2026-10-23";
-@import "./themes.css?v=2026-10-23";
-@import "./skin.css?v=2026-11-24";
+@import "./palette.css?v=2026-11-24";
+@import "./themes.css?v=2026-11-24";
+@import "./skin.css?v=2026-11-24b";
 
 /* Structural site tokens — NOT skin-varied (page frame + spacing scale).
    Everything type / shape / material / motion lives in skin.css. */
@@ -119,14 +119,13 @@ body::before {
 }
 
 /* ── Ambient layers (injected by controls.js) ───────────────────
-   Ocean swell / Glass aurora / Cyber storm, each inert unless a
+   Ocean swell / Cyber storm, each inert unless a
    skin opts in via its --*-display token. Only transform + opacity
    animate, so the compositor moves rasterized boxes and an idle layer
    costs no main-thread paint. Loops are stepped at --ambient-fps (see
    the @supports block below), pause while the tab is hidden, and yield
    to prefers-reduced-motion. Ported from DeetsMusic e931c8c. */
 .ocean,
-.aurora,
 .storm {
   position: fixed;
   inset: 0;
@@ -219,20 +218,6 @@ body::before {
    only be painted and rolled out of sight. */
 :root[data-radio-shell] .ocean { display: none; }
 
-/* Aurora — each blob is oversized by --aurora-slack on every side so the
-   drift never drags a gradient's cut edge into view. */
-.aurora { display: var(--aurora-display, none); }
-.aurora__blob {
-  position: absolute;
-  inset: calc(-1 * var(--aurora-slack));
-  background-repeat: no-repeat;
-  animation: aurora-drift var(--aurora-dur) linear infinite;   /* ease sampled into the keyframes */
-  will-change: transform;
-}
-.aurora__blob--1 { background-image: var(--aurora-1); --drift-x: var(--aurora-drift-1-x); --drift-y: var(--aurora-drift-1-y); }
-.aurora__blob--2 { background-image: var(--aurora-2); --drift-x: var(--aurora-drift-2-x); --drift-y: var(--aurora-drift-2-y); }
-.aurora__blob--3 { background-image: var(--aurora-3); --drift-x: var(--aurora-drift-3-x); --drift-y: var(--aurora-drift-3-y); }
-
 /* Storm — a WIPE, not a stroke draw: the bolt (glow included) is painted
    once; the strike box slides down and clips it while the hold box
    counter-slides by the same amount, so the bolt stays still. Both run
@@ -281,23 +266,21 @@ body::before {
 .storm__strike--4 { --strike-cycle: var(--storm-cycle-1); --strike-path: var(--storm-path-2); --strike-at: translateX(98px) scaleX(-1); --strike-delay: 6.5s; }
 
 /* Stepped at --ambient-fps: one step per frame at that rate, per keyframe
-   segment (ocean-bob has 5, aurora-drift 10; the storm wipe is its 0→60%
+   segment (ocean-bob has 5; the storm wipe is its 0→60%
    segment). A browser without round() / unit division runs them smooth. */
 @supports (animation-timing-function: steps(round(1s * 30 / 1s))) {
   .ocean__bob    { animation-timing-function: steps(round(var(--bob-s) * var(--ambient-fps) / 5)); }
   .ocean__train  { animation-timing-function: steps(round(var(--roll-s) * var(--ambient-fps))); }
-  .aurora__blob  { animation-timing-function: steps(round(var(--aurora-dur) * var(--ambient-fps) / 10 / 1s)); }
   .storm__strike,
   .storm__hold   { animation-timing-function: steps(round(var(--strike-cycle) * 0.6 * var(--ambient-fps) / 1s)); }
 }
 
 /* Hidden tab (controls.js): hold still, keep position. */
-:root[data-ambient="paused"] :is(.ocean__bob, .ocean__train, .aurora__blob, .storm__strike, .storm__hold) {
+:root[data-ambient="paused"] :is(.ocean__bob, .ocean__train, .storm__strike, .storm__hold) {
   animation-play-state: paused;
 }
 
 @media (prefers-reduced-motion: reduce) {
-  .aurora__blob { animation: none; }           /* freeze the Glass aurora */
   /* Ocean stays VISIBLE, just still: a motionless sea is still a sea. */
   .ocean__train, .ocean__bob { animation: none; }
   .ocean__glow, .ocean__neon { transition: none; }
@@ -428,16 +411,12 @@ body::before {
   align-items: center;
 }
 
-/* Wordmark — the title-face signature, links home. The editorial
-   underline is a skin opt-in (Vanilla only), inked in currentColor. */
+/* Wordmark — the title-face signature, links home. */
 .wordmark {
   font-family: var(--font-title);
   font-weight: var(--fw-title);
   font-size: var(--fs-title);
   color: var(--title);
-  text-decoration-line: var(--title-underline);
-  text-decoration-thickness: var(--title-underline-w);
-  text-underline-offset: var(--title-underline-offset);
   letter-spacing: 0.01em;
   line-height: 1;
   padding: var(--space-1) var(--space-2);
@@ -704,7 +683,7 @@ body::before {
 }
 .settings__trigger:hover { background: var(--surface-hover); border-color: var(--title); transform: var(--hover-lift); }
 
-/* The menu + flyouts adopt the skin's material (Glass frosts them). */
+/* The menu + flyouts adopt the skin's material. */
 .menu {
   position: absolute;
   top: calc(100% + var(--space-2));
@@ -907,9 +886,6 @@ body::before {
   color: var(--title);
   line-height: 1.1;
   white-space: nowrap;
-  text-decoration-line: var(--title-underline);
-  text-decoration-thickness: var(--title-underline-w);
-  text-underline-offset: var(--title-underline-offset);
 }
 /* Phones: a long title ("Aditya Sundaram [AKA Deets]") outruns the screen
    on one line, so let it wrap. .sotd__title gets the same below. */
@@ -1038,9 +1014,6 @@ body::before {
   color: var(--title);
   line-height: 1.1;
   white-space: nowrap;
-  text-decoration-line: var(--title-underline);
-  text-decoration-thickness: var(--title-underline-w);
-  text-underline-offset: var(--title-underline-offset);
 }
 @media (max-width: 41rem) {
   .sotd__title { white-space: normal; min-width: 0; overflow-wrap: break-word; }
@@ -1404,21 +1377,9 @@ body::before {
 /* ── Animate backgrounds (Settings; data-bg-motion on <html>) ────
    Reduced halves the ambient rate (skin.css); Off holds the loops still
    and hides the storm (a frozen half-drawn bolt reads as a bug). */
-:root[data-bg-motion="off"] :is(.ocean__bob, .ocean__train, .aurora__blob) { animation-play-state: paused; }
+:root[data-bg-motion="off"] :is(.ocean__bob, .ocean__train) { animation-play-state: paused; }
 :root[data-bg-motion="off"] .storm { display: none; }
 
-/* ── Canvas dim (Glass › Dim canvas) ─────────────────────────────
-   Over the canvas texture and the ambient layers (all earlier at z ≤ 0),
-   under the content (z 1). Static: it never repaints on its own. */
-body::after {
-  content: "";
-  position: fixed;
-  inset: 0;
-  z-index: 0;
-  pointer-events: none;
-  background: var(--canvas-dim-layer);
-}
-
 /* ── Look-change cover (controls.js; DeetsMusic appearance.ts) ───
    A theme or skin change runs stages on <html data-boot>:
      veil = the cover fades in over the old look; the page stays in place.
@@ -1859,6 +1820,9 @@ select:focus-visible,
     margin-left: var(--space-2);
     transform-origin: top left;
   }
+  /* the flyout opens to the RIGHT here, so the caret turns to it
+     (controls.js keeps it inside the window: fitFlyout) */
+  .site-dock .menu__chev { display: inline-block; transform: scaleX(-1); }
 
   .site-main {
     grid-column: 2;
diff --git a/styles/main.css b/styles/main.css
index bd55775..afcbb2f 100644
--- a/styles/main.css
+++ b/styles/main.css
@@ -2403,9 +2403,6 @@ html:has(.section-nav) { scroll-behavior: smooth; }
   font-size: var(--fs-title);
   color: var(--title);
   margin: 0 0 var(--space-2);
-  text-decoration-line: var(--title-underline);
-  text-decoration-thickness: var(--title-underline-w);
-  text-underline-offset: var(--title-underline-offset);
 }
 /* Column bodies scroll on their own (DeetsMusic panels), themed thin
    scrollbar (same recipe as .vibe__list). Cards are LOCKED at full height
diff --git a/styles/palette.css b/styles/palette.css
index dbd3876..ea2a8a9 100644
--- a/styles/palette.css
+++ b/styles/palette.css
@@ -68,31 +68,4 @@
   --paint-amber-wax:           #E0B100; /* deep amber (pause) */
   --paint-straw:               #D8C97A; /* muted yellow (text-dim / stop) */
   --paint-paper-warm:          #ECE6CF; /* warm off-white (body text) */
-
-  /* Metal (the sixth skin, ported from DeetsMusic 0.31.0's palette.css): each theme's metal and
-     the floor under it. Dark themes are steels, light themes aluminum, Sepia a dark brass. */
-  --paint-dark-steel:          #242426; /* Black & Yellow's cards under Metal */
-  --paint-dark-steel-floor:    #161617;
-  --paint-gold-leaf:           #E8C773; /* Black & Yellow's titles under Metal: gold, not hi-vis */
-  --paint-blackened-steel:     #231F20; /* Black & Red */
-  --paint-blackened-floor:     #141213;
-  --paint-blue-steel:          #2B3340; /* Moonlight */
-  --paint-blue-steel-floor:    #1A202A;
-  --paint-lilac-aluminum:      #DEDCE6; /* Lilac */
-  --paint-lilac-aluminum-floor:#C4C1CF;
-  --paint-green-aluminum:      #DBDFD6; /* Green */
-  --paint-green-aluminum-floor:#C3C9BD;
-  --paint-brass:               #3A3019; /* Sepia's cards under Metal: brushed brass */
-  --paint-brass-floor:         #2C2414;
-  --paint-brass-gold:          #F2D488; /* its titles */
-  --paint-brass-cream:         #F7EED8; /* its text */
-  --paint-brass-sand:          #E8DBB6; /* its subtext */
-  /* Metal's text roles where a theme's own fall short on the brushed plates */
-  --paint-moon-steel-text:     #E4ECF7; /* Moonlight */
-  --paint-moon-steel-subtext:  #C8D4E6;
-  --paint-anodized-red:        #FF8A80; /* Black & Red: red anodized, light enough on steel */
-  --paint-anodized-red-subtext:#E9A79F;
-  --paint-lilac-metal-subtext: #484260; /* Lilac */
-  --paint-green-metal-text:    #32412A; /* Green */
-  --paint-green-metal-subtext: #3E4B34;
 }
diff --git a/styles/skin.css b/styles/skin.css
index 08e65bd..b51d012 100644
--- a/styles/skin.css
+++ b/styles/skin.css
@@ -10,9 +10,11 @@
    are dropped; the type / shape / material / canvas / motion slice
    that a document actually uses is kept, one-to-one in spirit.
 
-   A shared [data-skin] BASE holds every token constant across skins
-   (these ARE the "Vanilla" values). Each named skin overrides only
-   what it changes. A skin NEVER names a color — where it restyles a
+   Three skins since 2026-11-24: Press, Ocean, Cyber (Vanilla, Glass and
+   Metal retired; controls.js RETIRED sends their saved picks to Press,
+   Ocean and Cyber). A shared [data-skin] BASE holds every token constant
+   across skins; it was once the "Vanilla" skin and no skin shows it
+   bare now. Each named skin overrides only what it changes. A skin NEVER names a color — where it restyles a
    surface it points at a theme ROLE (var(--surface)) or DERIVES one
    (color-mix); the theme still owns the hex.
    ============================================================ */
@@ -30,22 +32,14 @@
   --fw-nav:   600;   /* the header nav labels — bolder than body text (his call, 2026-09-14) */
   --lh-text:  1.6;
 
-  /* Editorial title rule — an underline under the wordmark / headings.
-     Ink is currentColor (--title), so the theme owns the color; these
-     knobs are pure geometry. Base is a NO-OP so a new skin never inherits
-     it by accident — a skin opts in (Vanilla does). */
-  --title-underline:        none;
-  --title-underline-w:      auto;
-  --title-underline-offset: auto;
-
   /* -- shape ------------------------------------------------- */
   --radius-control: 8px;   /* nav links, chips, buttons */
   --radius-panel:   10px;  /* floating menus */
   --radius-card:    12px;  /* future content cards */
 
   /* -- floating panels (the settings menu / flyouts) --------- */
-  /* Menu material — base is opaque theme surface + no frost; Glass opts
-     into a translucent mix + blur. Points at roles, never a hex. */
+  /* Menu material — base is opaque theme surface + no frost; a skin may
+     opt into a translucent mix + blur. Points at roles, never a hex. */
   --menu-surface:  var(--surface);
   --menu-backdrop: none;
   --shadow-panel:  0 8px 24px rgba(0, 0, 0, 0.18);
@@ -59,32 +53,15 @@
 
   /* -- canvas pattern (Press halftone / Cyber grid) ---- */
   /* A STILL background-image painted on <body>, BEHIND the content. Its
-     color comes from theme roles; the pattern is skin. Vanilla = none. A
-     canvas that MOVES draws on an ambient layer instead (Glass → aurora),
-     because a moving background repaints every frame. */
+     color comes from theme roles; the pattern is skin. Base = none. A
+     canvas that MOVES draws on an ambient layer instead (Ocean's sea,
+     Cyber's storm), because a moving background repaints every frame. */
   --canvas-bg:        none;
   --canvas-bg-size:   auto;
   --canvas-bg-repeat: repeat;
 
-  /* -- aurora layer (drifting blobs behind content) ----------- */
-  /* Three <div>s injected by controls.js that a skin opts into; each
-     carries one gradient and drifts by its own vector (transform only).
-     Base is inert. */
-  --aurora-display: none;             /* glass opts in */
-  --aurora-1:       none;
-  --aurora-2:       none;
-  --aurora-3:       none;
-  --aurora-drift-1-x: 0px;            /* offset at the loop's midpoint */
-  --aurora-drift-1-y: 0px;
-  --aurora-drift-2-x: 0px;
-  --aurora-drift-2-y: 0px;
-  --aurora-drift-3-x: 0px;
-  --aurora-drift-3-y: 0px;
-  --aurora-slack:   0px;              /* oversize per side; ≥ the largest drift */
-  --aurora-dur:     60s;
-
   /* -- ambient motion rate ------------------------------------ */
-  /* The endless decorative loops (ocean / aurora / storm) step at this
+  /* The endless decorative loops (ocean / storm) step at this
      rate instead of the display's, so the compositor draws a new frame
      only when a layer moves (DeetsMusic measured Ocean at 36% → 15% of a
      core, 60 → 30 fps). A unitless integer. */
@@ -237,12 +214,6 @@
   --scrubber-handle:      url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Ccircle cx='12' cy='12' r='10' fill='%23000'/%3E%3C/svg%3E");
   --scrubber-handle-size: 12px;
 
-  /* -- canvas dim (Glass › Dim canvas) ------------------------ */
-  /* A black layer over the canvas and ambient layers, under the content
-     (body::after in chrome.css), as an alpha 0–1. Base 0; Glass drives it. */
-  --canvas-dim:       0;
-  --canvas-dim-layer: rgb(0 0 0 / var(--canvas-dim));
-
   /* -- look-change cover (controls.js; DeetsMusic appearance.ts) -- */
   /* A theme or skin change: an opaque --canvas cover fades in over the old
      look (--cover-in-*, the OUTGOING skin's), the look swaps under it, then
@@ -284,16 +255,6 @@
   --focus-ring-off: 2px;
 }
 
-/* Vanilla — the reference skin. It IS the base, so this holds almost
-   nothing. Exception, by design: a VANILLA-ONLY expression other skins
-   shouldn't inherit lives here — the editorial underline under the
-   wordmark, the one line vanilla keeps. */
-[data-skin="vanilla"] {
-  --title-underline:        underline;
-  --title-underline-w:      1px;
-  --title-underline-offset: 5px;
-}
-
 /* ============================================================
    PRESS — a risograph print shop. Ink on stock, not light on
    glass: a poster grotesque over a spec-sheet mono, every corner
@@ -463,120 +424,6 @@
   100% { transform: translateY(var(--bob-amp, 0px)); }
 }
 
-/* ============================================================
-   GLASS — frosted glassmorphism. A crisp light sans over soft
-   accent "aurora" blobs the frost refracts. The frost is the one
-   new primitive; every color is still a theme role.
-   ============================================================ */
-[data-skin="glass"] {
-  --font-title: var(--font-body);   /* drop the serif for a modern sans */
-  --fw-title:   600;
-  --fs-title:   1.55rem;
-
-  --radius-control: 12px;
-  --radius-panel:   16px;
-  --radius-card:    18px;
-
-  /* frosted menus — translucent theme surface + a real backdrop blur. Kept
-     fairly opaque (85%) since menus carry dense text and must stay readable
-     over the busy content behind them. */
-  --menu-surface:  color-mix(in srgb, var(--surface) 85%, transparent);
-  --menu-backdrop: blur(16px) saturate(1.4);
-  --shadow-panel:  0 8px 32px rgba(0, 0, 0, 0.18);
-
-  /* ── the layers, back to front ──────────────────────────────
-     Four Settings sliders (Look and feel, shown only under Glass;
-     controls.js writes each as a custom property on <html>, and each
-     fallback below is its default). They read in the same order as the rows:
-       1. Canvas glow  --glass-canvas      the aurora's strength (--aurora-* stops)
-       2. Dim canvas   --glass-canvas-dim  black over the background, undone inside cards
-       3. Backlight    --glass-backlight   a light inside each card, under its tint
-       4. Tint cards   --glass-tint        the card color, over the backlight
-     No hex is named anywhere: every color is a theme role or an alpha of one. */
-
-  /* 1. canvas glow — scales every aurora stop: 50 = the values as written,
-     0 = no glow, 100 = double, each stop capped at 100%. */
-  --glass-glow: calc(var(--glass-canvas, 74) / 50);
-
-  /* 2. dim canvas — 0–100 maps to a 0–0.9 dim (body::after). The frost sees
-     that dim too, so its brightness() multiplies it back out (1 / (1 − dim)):
-     only the gaps get darker. The 0.9 cap keeps the ×10 restore inside 8-bit
-     precision. */
-  --glass-dim:         calc(var(--glass-canvas-dim, 21) / 100 * 0.9);
-  --canvas-dim:        var(--glass-dim);
-  --card-backdrop:     blur(14px) saturate(1.5) brightness(calc(1 / (1 - var(--glass-dim))));
-  --card-border-width: 1px;
-
-  /* 3 + 4. The card paints two background layers, top first: the tint (an
-     alpha of --surface) over the backlight (a soft glow of the theme's accent
-     roles). At tint 0 the backlight shows fully. A faint halo of the same
-     light leaks past the edge (the first --shadow-card entry). */
-  --glass-light: calc(var(--glass-backlight, 65) / 100);
-  --glass-tint-ink: color-mix(in srgb, var(--surface) var(--glass-tint, 26%), transparent);
-  --card:
-    linear-gradient(var(--glass-tint-ink), var(--glass-tint-ink)),
-    radial-gradient(140% 100% at 50% 0%,
-      color-mix(in srgb, var(--go) calc(60% * var(--glass-light)), transparent),
-      color-mix(in srgb, var(--stop) calc(40% * var(--glass-light)), transparent) 55%,
-      color-mix(in srgb, var(--pause) calc(30% * var(--glass-light)), transparent));
-  --shadow-card:
-    0 0 28px color-mix(in srgb, var(--go) calc(30% * var(--glass-light)), transparent),
-    0 8px 32px rgba(0, 0, 0, 0.18),
-    inset 0 1px 0 color-mix(in srgb, var(--surface) 70%, transparent);
-
-  /* look change — panes settle forward into place: soft and slow, a slight scale */
-  --boot-dur:     0.9s;
-  --boot-ease:    cubic-bezier(0.4, 0, 0.2, 1);
-  --boot-rise:    translateY(6px) scale(0.985);
-  --boot-stagger: 60ms;
-  --cover-in-dur: 0.26s;
-
-  /* slider handle — a glass ring (evenodd hollow): the track shows through */
-  --scrubber-handle: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill-rule='evenodd' d='M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 4.5a5.5 5.5 0 1 1 0 11 5.5 5.5 0 0 1 0-11z' fill='%23000'/%3E%3C/svg%3E");
-
-  /* aurora — soft accent blobs the frost refracts, drawn on the injected
-     .aurora layer (chrome.css). Hues are the theme's OWN accent roles
-     (go / stop / pause) at low alpha, so Glass recolors per theme while
-     naming no color. Each blob is OVERSIZED by --aurora-slack per side so
-     its drift never drags a gradient's cut edge into view. */
-  --aurora-display: block;
-  --aurora-1:
-    radial-gradient(42% 52% at 16% 10%,
-      color-mix(in srgb, var(--go) min(100%, 50% * var(--glass-glow)), transparent),
-      color-mix(in srgb, var(--go) min(100%, 20% * var(--glass-glow)), transparent) 45%, transparent 80%);
-  --aurora-2:
-    radial-gradient(46% 56% at 86% 22%,
-      color-mix(in srgb, var(--stop) min(100%, 44% * var(--glass-glow)), transparent),
-      color-mix(in srgb, var(--stop) min(100%, 18% * var(--glass-glow)), transparent) 45%, transparent 80%);
-  --aurora-3:
-    radial-gradient(52% 52% at 60% 96%,
-      color-mix(in srgb, var(--pause) min(100%, 38% * var(--glass-glow)), transparent),
-      color-mix(in srgb, var(--pause) min(100%, 15% * var(--glass-glow)), transparent) 45%, transparent 82%);
-  --aurora-slack: 64px;               /* every drift below stays within ±64 */
-  /* each blob wanders a different way and returns */
-  --aurora-drift-1-x:  48px;  --aurora-drift-1-y:  32px;
-  --aurora-drift-2-x: -56px;  --aurora-drift-2-y:  24px;
-  --aurora-drift-3-x:  36px;  --aurora-drift-3-y: -44px;
-  --aurora-dur:   60s;
-
-  --dur-fast:   0.2s;
-  --hover-lift: translateY(-1px);
-}
-/* Glass's aurora blobs wander and return: each blob drifts by its own
-   --drift-x / --drift-y (--aurora-drift-N-*) at the midpoint and comes
-   back, so the loop is seamless. Every vector stays within --aurora-slack,
-   so a blob's cut edge never enters the viewport. The ease is sampled into
-   the keyframes — (1 − cos 2πt) / 2 at tenths — because the stepped timing
-   (--ambient-fps) replaces any easing. */
-@keyframes aurora-drift {
-  0%, 100% { transform: translate(0, 0); }
-  10%, 90% { transform: translate(calc(var(--drift-x) * 0.0955), calc(var(--drift-y) * 0.0955)); }
-  20%, 80% { transform: translate(calc(var(--drift-x) * 0.3455), calc(var(--drift-y) * 0.3455)); }
-  30%, 70% { transform: translate(calc(var(--drift-x) * 0.6545), calc(var(--drift-y) * 0.6545)); }
-  40%, 60% { transform: translate(calc(var(--drift-x) * 0.9045), calc(var(--drift-y) * 0.9045)); }
-  50%      { transform: translate(var(--drift-x), var(--drift-y)); }
-}
-
 /* ============================================================
    CYBER — electric/futuristic. Machined sci-fi type, every
    corner cut square, lightning bolts slow-drawing down a circuit
@@ -632,76 +479,6 @@
   --set-pill-radius:      2px;
 }
 
-/* ============================================================
-   METAL — finely brushed steel (ported from DeetsMusic 0.31.0's
-   sixth skin, docs/features/metal.md there). Sharp machined
-   corners, Bahnschrift titles, plates lit a little at the top
-   with a crisp contact shadow. Each theme names its metal and
-   floor (themes.css, "Metal"): steels on the dark themes,
-   aluminum on the light ones, brass on Sepia. The app draws its
-   grain in a canvas; here it is a static SVG noise stretched
-   along the brush, white and black streaks at low alpha over the
-   theme's metal, so it recolors per theme while naming no color.
-   ============================================================ */
-[data-skin="metal"] {
-  --font-title: "Bahnschrift", "DIN Alternate", "Segoe UI", system-ui, sans-serif;
-  --font-body:  "Segoe UI Variable Text", "Segoe UI", system-ui, -apple-system, sans-serif;
-  --fw-title:   600;
-  --fs-title:   1.5rem;
-
-  /* shape: sharp, a machined corner barely broken */
-  --radius-control: 2px;
-  --radius-panel:   4px;
-  --radius-card:    4px;
-
-  /* the material: the floor under the plates, controls a step lighter than the metal */
-  --canvas:        var(--metal-floor);
-  --surface:       light-dark(color-mix(in srgb, var(--metal), white 40%), color-mix(in srgb, var(--metal), white 3%));
-  --surface-hover: light-dark(color-mix(in srgb, var(--metal), white 62%), color-mix(in srgb, var(--metal), white 9%));
-  --border:        var(--metal-edge);
-  --menu-surface:  var(--surface);
-
-  /* the brush: one tile of each grain, stretched along x */
-  --metal-grain-hi: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='480' height='480'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.003 0.9' numOctaves='3' seed='7' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 0.3 -0.12'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23g)'/%3E%3C/svg%3E");
-  --metal-grain-lo: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='480' height='480'%3E%3Cfilter id='g'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.004 0.7' numOctaves='3' seed='19' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.26 -0.1'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23g)'/%3E%3C/svg%3E");
-
-  /* cards: the grain over a plate lit a little at the top (no diagonal reflection: the
-     app's "old school app design" call); a lit top edge, a shaded bottom one, a short cast */
-  --card:
-    var(--metal-grain-hi),
-    var(--metal-grain-lo),
-    linear-gradient(180deg, color-mix(in srgb, var(--metal), white 5%), var(--metal) 45%, color-mix(in srgb, var(--metal), black 5%));
-  --card-border-width: 1px;
-  --card-border:       var(--metal-edge);
-  --shadow-card:
-    inset 0 1px 0 var(--metal-edge-hi),
-    inset 0 -1px 0 var(--metal-edge-lo),
-    0 1px 0 var(--metal-contact),
-    0 4px 10px var(--metal-contact);
-  --shadow-panel: 0 1px 0 var(--metal-contact), 0 6px 14px var(--metal-contact), inset 0 1px 0 var(--metal-edge-hi);
-
-  /* canvas: the floor brushed at the same grain, so a card reads as its own plate on it */
-  --canvas-bg:        var(--metal-grain-hi), var(--metal-grain-lo);
-  --canvas-bg-size:   480px 480px;
-  --canvas-bg-repeat: repeat;
-
-  /* micro-motion — short and firm */
-  --dur-fast:   0.12s;
-  --hover-lift: translateY(-1px);
-
-  /* look change — the plates slide a few px into place on the app's drum curve */
-  --boot-dur:     0.56s;
-  --boot-ease:    cubic-bezier(0.65, 0, 0.35, 1);
-  --boot-rise:    translateY(4px);
-  --boot-stagger: 40ms;
-  --cover-in-dur: 0.16s;
-
-  /* slider handle — the app's thumbwheel: a small knurled wheel (evenodd ridges) */
-  --scrubber-handle: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill-rule='evenodd' d='M7 2h10v20H7z M9 5.5h6v1.3H9z M9 9h6v1.3H9z M9 12.5h6v1.3H9z M9 16h6v1.3H9z' fill='%23000'/%3E%3C/svg%3E");
-  --scrubber-handle-size: 16px;
-  --set-pill-radius:      2px;
-}
-
 /* Settings › Animate backgrounds: Reduced halves the ambient rate for every
    skin. A user choice, so it outranks the skin's --ambient-fps. */
 :root[data-bg-motion="reduced"] { --ambient-fps: 15; }
diff --git a/styles/themes.css b/styles/themes.css
index de5cfd8..9ec7d8e 100644
--- a/styles/themes.css
+++ b/styles/themes.css
@@ -208,42 +208,3 @@
   --scrollbar:       rgba(255, 43, 43, 0.22);
   --scrollbar-hover: rgba(255, 43, 43, 0.40);
 }
-
-/* ── Metal (the sixth skin; ported from DeetsMusic 0.31.0's themes.css) ─────────────
-   Light and shade on the metal are the same in every theme (light is white, shade is
-   black), stronger on the light aluminums. Each theme names its metal and the floor
-   under it. Only the Metal skin reads these. */
-:root {
-  --metal-edge:     light-dark(rgba(0, 0, 0, 0.22), rgba(255, 255, 255, 0.12));
-  --metal-edge-hi:  light-dark(rgba(255, 255, 255, 1), rgba(255, 255, 255, 0.16));
-  --metal-edge-lo:  light-dark(rgba(0, 0, 0, 0.14), rgba(0, 0, 0, 0.6));
-  --metal-contact:  rgba(0, 0, 0, 0.3);    /* a card's crisp contact shadow */
-  --metal-cast:     rgba(0, 0, 0, 0.16);   /* its short cast shadow */
-}
-[data-theme="lilac"]        { --metal: var(--paint-lilac-aluminum); --metal-floor: var(--paint-lilac-aluminum-floor); }
-[data-theme="green"]        { --metal: var(--paint-green-aluminum); --metal-floor: var(--paint-green-aluminum-floor); }
-[data-theme="sepia"]        { --metal: var(--paint-brass);          --metal-floor: var(--paint-brass-floor); }
-[data-theme="moonlight"]    { --metal: var(--paint-blue-steel);     --metal-floor: var(--paint-blue-steel-floor); }
-[data-theme="black-yellow"] { --metal: var(--paint-dark-steel);     --metal-floor: var(--paint-dark-steel-floor); }
-[data-theme="black-red"]    { --metal: var(--paint-blackened-steel); --metal-floor: var(--paint-blackened-floor); }
-
-/* Metal's text roles where a theme's own fall short on the brushed plates. Each theme
-   keeps its own hue; only the lightness moves. */
-[data-skin="metal"][data-theme="black-yellow"] { --title: var(--paint-gold-leaf); }
-[data-skin="metal"][data-theme="moonlight"] { --text: var(--paint-moon-steel-text); --subtext: var(--paint-moon-steel-subtext); }
-[data-skin="metal"][data-theme="black-red"] { --title: var(--paint-anodized-red); --subtext: var(--paint-anodized-red-subtext); }
-[data-skin="metal"][data-theme="lilac"] { --subtext: var(--paint-lilac-metal-subtext); }
-[data-skin="metal"][data-theme="green"] { --text: var(--paint-green-metal-text); --subtext: var(--paint-green-metal-subtext); }
-/* Metal over Sepia: brushed brass (his call in the app, 2026-10-20). Under Metal only,
-   Sepia turns dark: the scheme, the plate and floor, and the text roles. */
-[data-skin="metal"][data-theme="sepia"] {
-  color-scheme: dark;
-  --title:   var(--paint-brass-gold);
-  --text:    var(--paint-brass-cream);
-  --subtext: var(--paint-brass-sand);
-  --border:        rgba(243, 231, 201, 0.14);   /* cream @ low alpha */
-  --panel-border:  rgba(243, 231, 201, 0.28);
-  --scrollbar:       rgba(233, 196, 106, 0.26);  /* brass gold @ low alpha */
-  --scrollbar-hover: rgba(233, 196, 106, 0.46);
-  --traffic-glyph: rgba(0, 0, 0, 0.6);
-}
```

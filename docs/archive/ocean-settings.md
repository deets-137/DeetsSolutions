---
status: archived
sources: []
updated: 2026-12-14
---
# Retired: Ocean's settings rows, Sand edges, and the slider row

> **RETIRED 2026-12-14 (his call).** The Settings panel's four Ocean-only rows went:
> Card opacity, Album light, Draw card edges (Sand / Soft) and Sand width. Ocean keeps
> its tuned look, fixed: cards at 95% (`--ocean-card-opacity` in `skin.css`), album light
> 80 (`--ocean-light`), soft edges. Visitors' stored values are pruned on load
> (`RETIRED_SETTINGS` in `js/controls.js`).

What left with them:

- **Sand edges**, the only way to reach them: the `[data-ocean-edges="sand"]` token block
  in `skin.css` (the grain and speck SVG tiles), the "Ocean sand edges" section of
  `main.css` (the `::before` fill and `::after` specks over every card), and the
  `data-ocean-edges` attribute `controls.js` set.
- **The slider row kind** (`range`) of the Settings panel, which only these rows used:
  `wireRange` and the range branch of `rowEl` in `controls.js`, the `.set__range*` rules
  in `chrome.css`, the `--set-range-*` tokens and every skin's `--scrubber-*` handle
  tokens in `skin.css` (Press's trimmed block, Ocean's lens swell, Cyber's lightning bolt).
- **Skin-only rows** (`when`), and the re-render on a skin change that showed and hid them.
- **`DeetsOcean.setLight`** in `js/ocean.js`: the neon is always painted now.
- **Ten strings** in `controls.js`'s `S` (the Ocean rows' labels and hints, plus Sand /
  Soft), the four unused Glass row strings, and Glass's name in `bgMotionHint`, on his
  go-ahead in chat.

Why it was safe for a slow PC: the neon is painted once and then only moves with its
band, so its ongoing cost is compositing while the sea animates. Settings › Animate
backgrounds still covers that (Off pauses the sea, Reduced steps it at 15 fps).

## Bringing one back

1. A slider row: restore `wireRange`, the range branch of `rowEl`, the `.set__range*`
   rules and the `--set-range-*` / `--scrubber-*` tokens from the diff below.
2. A setting: add its key to `DEFAULTS` and **take it out of `RETIRED_SETTINGS`**, or the
   store drops it on every load.
3. Sand: restore the `skin.css` block and the `main.css` section below. Its card list
   must match `chrome.css` "Card material" (every page card) plus any box that paints
   `--card`: under Sand `--card` is transparent, so a card missing from the list has no
   fill at all. Leave out the wide layout's dock and nav panel: below 82rem they are
   `display: contents` and the header's nav, where a `::before` would draw sand over the
   header.

## The removed code

Below: the diff of `js/controls.js`, `js/ocean.js`, `styles/skin.css` and
`styles/chrome.css` from the retiring commit (stamp bumps included), then `main.css`'s
"Ocean sand edges" section as it was. Every `-` line is retired code.

```diff
diff --git a/js/controls.js b/js/controls.js
index 5754140..6d5d0ad 100644
--- a/js/controls.js
+++ b/js/controls.js
@@ -116,30 +116,12 @@
     motion: "Animate look changes",
     motionHint: "Theme and skin changes fade the page out and back in. Off: they change at once",
     bgMotion: "Animate backgrounds",
-    bgMotionHint: "The moving Ocean, Glass, and Cyber backgrounds. Reduced: fewer updates, less CPU. Off: they hold still",
+    // Glass dropped from this hint, and the Ocean and Glass rows' strings
+    // deleted with their rows: his call in chat, 2026-12-14.
+    bgMotionHint: "The moving Ocean and Cyber backgrounds. Reduced: fewer updates, less CPU. Off: they hold still",
     on: "On",
     reduced: "Reduced",
     off: "Off",
-    oceanEdges: "Draw card edges",
-    oceanEdgesHint: "Ocean only. Sand: the card edges break into grains, like a dark beach",
-    sand: "Sand",
-    soft: "Soft",
-    oceanSand: "Sand width",
-    oceanSandHint: "Ocean only. How far the sand reaches into each card",
-    oceanCards: "Card opacity",      // DeetsMusic's row label and hint
-    oceanCardsHint: "Ocean only. How solid the sunken cards are. Lower: the sea shows through",
-    oceanLight: "Album light",       // DeetsMusic's row label
-    oceanLightHint: "Ocean only. How strongly today's Song of the Day cover lights the sea. High: the waves glow like neon, and cost more on a PC without a graphics card",
-    // Glass's four rows: unused since Glass retired (2026-11-24). His
-    // words, so his call to delete them (and bgMotionHint still names Glass).
-    glassCanvas: "Canvas glow",
-    glassCanvasHint: "Glass only. How brightly the colors glow on the background. The cards do not change",
-    glassDim: "Dim canvas",
-    glassDimHint: "Glass only. Darkens the space between the cards. The cards stay as bright",
-    glassBacklight: "Backlight",
-    glassBacklightHint: "Glass only. A light behind each card, under its tint",
-    glassTint: "Tint cards",
-    glassTintHint: "Glass only. The card color over the backlight. Less tint: more glow",
     toasts: "Show notices",
     toastsHint: "Everything: confirmations too. Failures: only when an action couldn't do what it said",
     everything: "Everything",
@@ -157,13 +139,11 @@
      (dark), his call 2026-10-23 (Glass × Lilac and Ocean × Moonlight before).
      The OS light/dark default (AXES) and the Vibe menu's sun / moon row both
      read this table; the inline pre-paint script in each page's <head>
-     mirrors it. `keys` are the settings that belong to the pair's skin: a
-     sun / moon click puts them back to DEFAULTS, so one click lands exactly
-     on the default look (Press has none). */
+     mirrors it. (No skin has settings of its own since 2026-12-14, so a
+     sun / moon click is just the theme and the skin.) */
   var LOOK_PAIRS = [
-    { theme: "lilac", skin: "press", label: S.lightLook, icon: "sun", keys: [] },
-    { theme: "black-red", skin: "ocean", label: S.darkLook, icon: "moon",
-      keys: ["oceanCardOpacity", "oceanEdges", "oceanSand", "oceanLight"] },
+    { theme: "lilac", skin: "press", label: S.lightLook, icon: "sun" },
+    { theme: "black-red", skin: "ocean", label: S.darkLook, icon: "moon" },
   ];
   function osPair() { return LOOK_PAIRS[prefersDark() ? 1 : 0]; }
 
@@ -175,28 +155,28 @@
      from storage. */
   var SETTINGS_KEY = "deets-settings";
   var FOLDS_KEY = "deets-settings-folds";
-  // The skins' tuned values (his call, 2026-09-15): Ocean (the dark
-  // first-visit look, now with Black & Red) with
-  // soft edges, cards at 95% (his call, 2026-11-30; 60 before) and the
-  // album light at 80 (his calls, 2026-10-11; 80 is his app's value). The CSS var() fallbacks and the sand selector mirror these, so
-  // the first frame (before this deferred script runs) already matches.
   var DEFAULTS = {
     appearanceMotion: true,    // theme/skin changes play the cover; OS reduced motion still wins
     backgroundMotion: "on",    // ambient layers: on = 30 fps, reduced = 15, off = still (storm hides)
-    oceanEdges: "soft",        // Ocean: "sand" breaks the card edges into grains; "soft" is the glow
-    oceanSand: 20,             // Ocean sand: 0–100 across --sand-reach-min…max
-    oceanCardOpacity: 95,      // Ocean, 0–100: how solid the sunken cards are (100 = solid)
-    oceanLight: 80,           // Ocean album light: 0 = the plain sea, 100 = neon crests (js/ocean.js)
     toasts: "all",             // "failures" = warn + error (+ questions) only
   };
+  /* Settings that no longer exist: dropped from a visitor's store on load, so
+     they don't sit in localStorage for good. Ocean's four rows went on
+     2026-12-14 (his call); Ocean now always has its tuned look, fixed in
+     skin.css and ocean.js (cards 95%, album light 80, soft edges). */
+  var RETIRED_SETTINGS = ["oceanEdges", "oceanSand", "oceanCardOpacity", "oceanLight"];
   function readJSON(key) {
     try { return JSON.parse(localStorage.getItem(key) || "{}") || {}; }
     catch (e) { return {}; }
   }
   var store = (function () {
-    var saved = readJSON(SETTINGS_KEY), out = {}, k;
-    for (k in saved) out[k] = saved[k];          // keep keys a later version added
+    var saved = readJSON(SETTINGS_KEY), out = {}, k, pruned = false;
+    for (k in saved) {
+      if (RETIRED_SETTINGS.indexOf(k) >= 0) { pruned = true; continue; }
+      out[k] = saved[k];                         // keep keys a later version added
+    }
     for (k in DEFAULTS) if (!(k in out)) out[k] = DEFAULTS[k];
+    if (pruned) { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(out)); } catch (e) {} }
     return out;
   })();
   var settingListeners = [];
@@ -215,30 +195,12 @@
     };
   }
 
-  /* Settings that restyle the page, published on <html>: data-bg-motion,
-     data-ocean-edges, and the skin sliders as custom properties the skin
-     blocks in skin.css read (other skins ignore them). Applied at once, so a
-     returning visitor's values land as early as this deferred script runs. */
-  var SKIN_PROPS = {
-    oceanSand:       ["--ocean-sand", ""],
-    oceanCardOpacity: ["--ocean-card-opacity", ""],
-    oceanLight:     ["--ocean-light", ""],
-  };
-  function clamp100(v) { return Math.max(0, Math.min(100, Math.round(Number(v) || 0))); }
-  // Show a slider value without writing the store (a drag). The album light
-  // also tells the sea, whose first move above 0 paints the neon.
-  function previewSkin(key, v) {
-    var p = SKIN_PROPS[key];
-    document.documentElement.style.setProperty(p[0], clamp100(v) + p[1]);
-    if (key === "oceanLight" && window.DeetsOcean) DeetsOcean.setLight(clamp100(v));
-  }
+  /* The one setting that restyles the page, published on <html> as
+     data-bg-motion. Applied at once, so a returning visitor's value lands
+     as early as this deferred script runs. */
   function applySettings(key) {
-    var root = document.documentElement;
-    if (!key || key === "backgroundMotion") root.setAttribute("data-bg-motion", setting("backgroundMotion"));
-    if (!key || key === "oceanEdges") root.setAttribute("data-ocean-edges", setting("oceanEdges"));
-    Object.keys(SKIN_PROPS).forEach(function (k) {
-      if (!key || key === k) previewSkin(k, setting(k));
-    });
+    if (!key || key === "backgroundMotion")
+      document.documentElement.setAttribute("data-bg-motion", setting("backgroundMotion"));
   }
   applySettings();
   onSettingsChange(applySettings);
@@ -450,10 +412,11 @@
   /* ── The Settings panel (the Vibe menu's last row) ─────────────────
      Ported from DeetsMusic's settings card. A control lives in exactly one
      place: theme and skin stay in their flyouts above. Everything applies
-     live; there is no Save. Row kinds: toggle (key: boolean), choice (key +
-     up to three [value, label] options, a split pill), range (key 0–100; a
-     drag previews through previewSkin, the release writes the store). A row
-     with `when` shows only while it holds (the skin-only rows). */
+     live; there is no Save. Row kinds: toggle (key: boolean) and choice (key +
+     up to three [value, label] options, a split pill). No row belongs to one
+     skin: Ocean's four (card opacity, album light, card edges, sand width)
+     and the slider row kind they used went on 2026-12-14 (his call; the code
+     is in docs/archive/ocean-settings.md). */
   function skinIs(id) { return document.documentElement.getAttribute("data-skin") === id; }
   var SECTIONS = [
     {
@@ -463,61 +426,12 @@
         { kind: "toggle", id: "motion", label: S.motion, hint: S.motionHint, key: "appearanceMotion" },
         { kind: "choice", id: "bgmotion", label: S.bgMotion, hint: S.bgMotionHint, key: "backgroundMotion",
           options: [["on", S.on], ["reduced", S.reduced], ["off", S.off]] },
-        // Ocean: the app's order (its settings-card.ts): cards, light, edges.
-        { kind: "range", id: "oceancards", label: S.oceanCards, hint: S.oceanCardsHint, key: "oceanCardOpacity", unit: "%",
-          when: function () { return skinIs("ocean"); } },
-        { kind: "range", id: "oceanlight", label: S.oceanLight, hint: S.oceanLightHint, key: "oceanLight", unit: "%",
-          when: function () { return skinIs("ocean"); } },
-        { kind: "choice", id: "oceanedges", label: S.oceanEdges, hint: S.oceanEdgesHint, key: "oceanEdges",
-          options: [["sand", S.sand], ["soft", S.soft]],
-          when: function () { return skinIs("ocean"); } },
-        { kind: "range", id: "oceansand", label: S.oceanSand, hint: S.oceanSandHint, key: "oceanSand", unit: "%",
-          when: function () { return skinIs("ocean") && setting("oceanEdges") === "sand"; } },
         { kind: "choice", id: "toasts", label: S.toasts, hint: S.toastsHint, key: "toasts",
           options: [["all", S.everything], ["failures", S.failures]] },
       ],
     },
   ];
 
-  // A range row's slider: pointer drag previews, release commits; arrows step
-  // 1 (Shift 10), Home / End jump to the ends.
-  function wireRange(el, out, r) {
-    var dragging = false, last = clamp100(setting(r.key));
-    function valueAt(x) {
-      var b = el.getBoundingClientRect();
-      return b.width > 0 ? clamp100((x - b.left) / b.width * 100) : last;
-    }
-    function show(v) {
-      last = v;
-      el.style.setProperty("--slider-fill", v + "%");
-      el.setAttribute("aria-valuenow", String(v));
-      out.textContent = v + r.unit;
-      previewSkin(r.key, v);
-    }
-    el.addEventListener("pointerdown", function (e) {
-      dragging = true;
-      try { el.setPointerCapture(e.pointerId); } catch (x) {}
-      el.focus({ preventScroll: true });
-      show(valueAt(e.clientX));
-    });
-    el.addEventListener("pointermove", function (e) { if (dragging) show(valueAt(e.clientX)); });
-    function end() {
-      if (!dragging) return;
-      dragging = false;
-      setSetting(r.key, last);
-    }
-    el.addEventListener("pointerup", end);
-    el.addEventListener("pointercancel", end);
-    el.addEventListener("keydown", function (e) {
-      var step = e.shiftKey ? 10 : 1;
-      var delta = { ArrowRight: step, ArrowUp: step, ArrowLeft: -step, ArrowDown: -step }[e.key];
-      var to = e.key === "Home" ? 0 : e.key === "End" ? 100
-             : delta === undefined ? null : clamp100(setting(r.key)) + delta;
-      if (to === null) return;
-      e.preventDefault();
-      setSetting(r.key, clamp100(to));
-    });
-  }
 
   function buildSettings(groups) {
     var NS = "http://www.w3.org/2000/svg";
@@ -544,7 +458,6 @@
     function saveFolds() {
       try { localStorage.setItem(FOLDS_KEY, JSON.stringify(folds)); } catch (e) {}
     }
-    function shownRows(s) { return s.rows.filter(function (r) { return !r.when || r.when(); }); }
     function opened() { return group.classList.contains("is-open"); }
 
     // The row a request() opened fades a wash; a negative delay keeps its
@@ -585,7 +498,7 @@
         node.appendChild(label);
         node.appendChild(make("span", "set__dot")).setAttribute("aria-hidden", "true");
         node.addEventListener("click", function () { setSetting(r.key, !setting(r.key)); });
-      } else if (r.kind === "choice") {
+      } else {   // choice
         node = make("div", "set__row set__row--choice");
         node.appendChild(label);
         var split = node.appendChild(make("div", "set__split"));
@@ -598,23 +511,6 @@
           half.setAttribute("data-focus", "row:" + r.id + ":" + o[0]);
           half.addEventListener("click", function () { setSetting(r.key, o[0]); });
         });
-      } else {
-        var v = clamp100(setting(r.key));
-        node = make("div", "set__row set__row--range");
-        node.appendChild(label);
-        var slider = node.appendChild(make("div", "set__range"));
-        slider.tabIndex = 0;
-        slider.setAttribute("role", "slider");
-        slider.setAttribute("aria-label", r.label);
-        slider.setAttribute("aria-valuemin", "0");
-        slider.setAttribute("aria-valuemax", "100");
-        slider.setAttribute("aria-valuenow", String(v));
-        slider.setAttribute("data-focus", "row:" + r.id);
-        slider.style.setProperty("--slider-fill", v + "%");
-        slider.appendChild(make("div", "set__range-track")).appendChild(make("div", "set__range-fill"));
-        slider.appendChild(make("span", "set__range-handle")).setAttribute("aria-hidden", "true");
-        var out = node.appendChild(make("span", "set__range-val", v + r.unit));
-        wireRange(slider, out, r);
       }
       node.setAttribute("data-set-row", r.id);
       if (r.hint) node.title = r.hint;   // hints are a tooltip only; labels stand alone
@@ -666,7 +562,7 @@
       var top = body.scrollTop;
       body.textContent = "";
       SECTIONS.forEach(function (s, i) {
-        var rows = shownRows(s), open = isOpen(s);
+        var rows = s.rows, open = isOpen(s);
         var sec = body.appendChild(make("section", "set__section"));
         sec.setAttribute("data-section", String(i));
         sec.appendChild(headEl(s, rows.length, open, i));
@@ -696,8 +592,6 @@
       }
     });
     onSettingsChange(function () { if (opened()) render(); });
-    // Skin-only rows come and go with the skin.
-    document.addEventListener("deets:appearance", function () { if (opened()) render(); });
 
     // Deep link: open Settings, unfold the row's section, bring the row into
     // view, and flash it. The caller opens the menu first.
@@ -719,8 +613,8 @@
   }
 
   /* The Vibe menu's top row: a sun and a moon split by a hairline. Each is
-     one click to its default look (LOOK_PAIRS) — theme, skin, and that skin's
-     tuned settings — saved like a chip pick, under the look-change cover.
+     one click to its default look (LOOK_PAIRS), theme and skin, saved like a
+     chip pick, under the look-change cover.
      The half whose pair is showing reads as pressed. */
   var LOOK_ICONS = {
     sun: [["circle", { cx: 12, cy: 12, r: 4 }],
@@ -746,7 +640,6 @@
       });
       b.addEventListener("click", function () {
         lookChange(function () {
-          pair.keys.forEach(function (k) { setSetting(k, DEFAULTS[k]); });
           apply(AXES.theme, pair.theme);
           apply(AXES.skin, pair.skin);
         }, pair.skin);
diff --git a/js/ocean.js b/js/ocean.js
index b3570e1..edaf5c9 100644
--- a/js/ocean.js
+++ b/js/ocean.js
@@ -13,10 +13,10 @@
      background. A theme change, a new sea height or a new display scale repaints them.
    - The glow from the deep, in the color of today's Song of the Day cover, set as
      --ocean-glow-color on .ocean (transparent with no cover, the app's "no album").
-   - The album light (Settings › Album light, default 80). Above 0, the worker also
-     paints each band's crest lines alone, as neon in the cover's color, onto a layer
-     inside the band. CSS sets how bright (--ocean-light) and raises the glow. At 0
-     nothing is painted.
+   - The album light (fixed at the app's 80 since 2026-12-14; it was a Settings
+     row). The worker also paints each band's crest lines alone, as neon in the
+     cover's color, onto a layer inside the band. CSS sets how bright (--ocean-light
+     in skin.css) and raises the glow.
 
    The glow's source. The newest song in sotd/songs.json that has artwork is "today's".
    songs.json is large, so it is not fetched on every view: the derived color, the art
@@ -275,11 +275,9 @@
   }
 
   // ── the album light ────────────────────────────────────────────────────────────
-  /* Settings › Album light, 0–100 (controls.js; its default is 80). */
-  var lightLevel = (function () {
-    var v = window.DeetsSettings && DeetsSettings.get("oceanLight");
-    return typeof v === "number" ? v : 80;
-  })();
+  /* Always on: Settings › Album light (0–100) went on 2026-12-14 with Ocean's other
+     rows (his call), and the look stays at its default of 80. How bright the neon
+     shows is CSS (--ocean-light in skin.css); this file only paints it. */
   /* What the lit neon layers show (colors, height, scale); "" = nothing current. */
   var neonPainted = "", neonSeq = 0;
 
@@ -289,9 +287,9 @@
 
   /* Paint the crest lines in the cover's color and crossfade to them: the new lines
      go on the unlit layer of each band, then all three bands swap at once. No cover:
-     the neon fades out. At 0 nothing is painted. */
+     the neon fades out. */
   function paintNeon() {
-    if (!active() || lightLevel <= 0 || !paintedHeight) return;
+    if (!active() || !paintedHeight) return;
     if (!glowSource) {
       Array.prototype.forEach.call(sea.querySelectorAll(".ocean__neon[data-on]"), function (n) { n.removeAttribute("data-on"); });
       neonPainted = "";
@@ -339,12 +337,6 @@
     });
   }
 
-  function setLight(v) {
-    var was = lightLevel;
-    lightLevel = v;
-    if (v > 0 && was <= 0) paintNeon();
-  }
-
   // ── the glow from the deep ─────────────────────────────────────────────────────
   var glowSource = null;   // [r, g, b] 0–1, the cover's color; null = no cover
 
@@ -481,8 +473,6 @@
     offer: function (songs) {
       if (active()) useSong(latest(songs));
     },
-    /* Settings › Album light, 0–100: each step of a drag and each stored value. */
-    setLight: setLight,
   };
 
   if (active()) enter();
diff --git a/styles/chrome.css b/styles/chrome.css
index 20854ad..f19884e 100644
--- a/styles/chrome.css
+++ b/styles/chrome.css
@@ -20,7 +20,7 @@
 @import "./fonts.css?v=2026-11-24";
 @import "./palette.css?v=2026-11-24";
 @import "./themes.css?v=2026-11-24";
-@import "./skin.css?v=2026-11-24b";
+@import "./skin.css?v=2026-12-14";
 
 /* Structural site tokens — NOT skin-varied (page frame + spacing scale).
    Everything type / shape / material / motion lives in skin.css. */
@@ -183,14 +183,14 @@ body::before {
 .ocean__train--far  { --roll-s: var(--ocean-roll-far); }
 .ocean__train--mid  { --roll-s: var(--ocean-roll-mid); }
 .ocean__train--near { --roll-s: var(--ocean-roll-near); }
-/* The album light (Settings › Album light; the app's OCEAN.md §7): the band's
-   crest lines in the cover's color, with a bloom. ocean.js paints them only
-   while Album light is above 0. Two per band: a new cover's lines fade in on
+/* The album light (the app's OCEAN.md §7; --ocean-light in skin.css): the band's
+   crest lines in the cover's color, with a bloom, painted by ocean.js. Two
+   per band: a new cover's lines fade in on
    one while the old one fades out. Each is its own layer (will-change), so a
    fade never re-rasters the band; it rolls with the band because it sits
    inside it. No heave, so no pulse (the app's --ocean-neon-pulse). */
 .ocean {
-  --ocean-lit: calc(var(--ocean-light, 80) / 100);
+  --ocean-lit: calc(var(--ocean-light) / 100);
 }
 .ocean__neon {
   position: absolute;
@@ -396,10 +396,9 @@ body::before {
    left edge), and wins over this list because it comes later.
 
    A NEW KIND OF CARD: add its selector here, in its page's group, and
-   leave the five properties out of its own rule. Add it as well to the
-   one other list, main.css §Ocean sand edges: under Ocean's Sand edges
-   --card is transparent and that section draws the card, so a card
-   missing there has no fill at all. Don't copy the properties: when
+   leave the five properties out of its own rule. This is the only list
+   (Ocean's Sand edges, which kept a second one, retired 2026-12-14).
+   Don't copy the properties: when
    they were copied, six cards hardcoded a 1px border and drifted from
    the skin (a line on Ocean, which has none; the wrong ink on Press).
 
@@ -1313,9 +1312,10 @@ body::before {
    Ported from DeetsMusic's settings card (settings.css). The "Settings"
    row expands IN PLACE: the menu grows wider and taller (--pop-grow) and
    the rows slide in. One scrolling column with section headers. Row kinds:
-   a TOGGLE (label + dot, the chips' idiom), a CHOICE (label + a split
-   pill), a RANGE (label + a slider + its value). Color through theme
-   roles, geometry through skin tokens. */
+   a TOGGLE (label + dot, the chips' idiom) and a CHOICE (label + a split
+   pill). (The RANGE slider row went with Ocean's rows on 2026-12-14:
+   docs/archive/ocean-settings.md.) Color through theme roles, geometry
+   through skin tokens. */
 .menu__group--settings {
   margin-top: var(--space-1);
   padding-top: var(--space-1);
@@ -1474,55 +1474,6 @@ body::before {
 .set__row--action:hover { background: var(--surface-hover); }
 .set__row--action.is-armed { color: var(--stop); }
 
-/* Range: a track + fill + a --title box masked by the skin's
-   --scrubber-handle, then the value. --slider-fill is set by controls.js. */
-.set__range {
-  position: relative;
-  display: flex;
-  align-items: center;
-  flex: 0 1 var(--set-range-w);
-  min-width: 0;
-  height: var(--scrubber-handle-size);
-  cursor: pointer;
-  touch-action: none;
-}
-.set__range:focus-visible { border-radius: var(--set-pill-radius); }
-.set__range-track {
-  position: relative;
-  width: 100%;
-  height: var(--scrubber-track-h);
-  border-radius: var(--set-pill-radius);
-  background: var(--panel-border);
-}
-.set__range-fill {
-  position: absolute;
-  top: 0;
-  left: 0;
-  width: var(--slider-fill, 0%);
-  height: 100%;
-  border-radius: inherit;
-  background: var(--title);
-}
-.set__range-handle {
-  position: absolute;
-  top: 50%;
-  left: var(--slider-fill, 0%);
-  width: var(--scrubber-handle-size);
-  height: var(--scrubber-handle-size);
-  transform: translate(-50%, -50%);
-  background: var(--title);
-  -webkit-mask: var(--scrubber-handle) center / contain no-repeat;
-  mask: var(--scrubber-handle) center / contain no-repeat;
-  pointer-events: none;
-}
-.set__range-val {
-  flex: 0 0 var(--set-range-val-w);
-  text-align: right;
-  font-size: 0.8rem;
-  color: var(--subtext);
-  font-variant-numeric: tabular-nums;
-}
-
 /* A row opened from elsewhere (DeetsSettings.request, e.g. a toast's
    [Settings] button): one wash and ring that fade. A negative
    animation-delay keeps the clock across re-renders. Reduced motion: the
diff --git a/styles/skin.css b/styles/skin.css
index 27a59d7..4e835db 100644
--- a/styles/skin.css
+++ b/styles/skin.css
@@ -97,8 +97,9 @@
   --ocean-glow-h:       75%;
   --ocean-glow-at:      50% 108%;
   --ocean-glow-reach:   85%;              /* where the glow has faded out */
-  /* The album light (Settings › Album light; the app's OCEAN.md §7): controls.js
-     sets --ocean-light (0–100) on <html>, and the fallback is its default. */
+  /* The album light (the app's OCEAN.md §7), 0–100: 0 is the plain sea, 100 neon
+     crests. Fixed at the app's 80 since 2026-12-14, when its Settings row went. */
+  --ocean-light:        80;
   --ocean-light-glow:   0.7;              /* the glow at full Album light (--ocean-glow at 0) */
   --ocean-light-reach:  35%;              /* how much taller the glow rises at full Album light */
   --ocean-neon-fade:    1.1s;             /* the neon crossfades to a new cover's color */
@@ -197,8 +198,6 @@
   /* -- settings panel (docs/ui-direction.md; not built yet) --- */
   --set-section-gap: var(--space-3);
   --set-row-h:       1.5rem;          /* one consistent row height */
-  --set-range-w:     7.5rem;          /* a range row's slider */
-  --set-range-val-w: 3.5em;           /* its value, "100%" fits */
   --set-pill-pad:    var(--space-1) var(--space-2);
   --set-pill-radius: 999px;           /* the split pill's outer radius */
   --set-menu-min-w:  7.5rem;          /* the small menu behind a menu half */
@@ -207,13 +206,6 @@
   --set-panel-w:     20rem;           /* the Vibe menu's width while Settings is open */
   --set-clearance:   9rem;            /* viewport height the open panel leaves for the header + menu rows */
 
-  /* -- range slider (settings rows; handle is a skin-swappable SVG mask) -- */
-  /* The handle is a --title-filled box masked by this SVG, so the shape is
-     arbitrary and still themes via --title. Skins override the url() only. */
-  --scrubber-track-h:     3px;
-  --scrubber-handle:      url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Ccircle cx='12' cy='12' r='10' fill='%23000'/%3E%3C/svg%3E");
-  --scrubber-handle-size: 12px;
-
   /* -- look-change cover (controls.js; DeetsMusic appearance.ts) -- */
   /* A theme or skin change: an opaque --canvas cover fades in over the old
      look (--cover-in-*, the OUTGOING skin's), the look swaps under it, then
@@ -300,10 +292,6 @@
   --tile-beat:    50ms;
   --cover-in-dur: 0.16s;
 
-  /* slider handle — a trimmed block riding the rail, corners square */
-  --scrubber-handle:      url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Crect x='6' y='2' width='12' height='20' fill='%23000'/%3E%3C/svg%3E");
-  --scrubber-handle-size: 12px;
-  --scrubber-track-h:     4px;
   --set-pill-radius:      0;
 }
 
@@ -318,11 +306,11 @@
   --fs-title:   1.5rem;      /* all-caps reads large; size down */
 
   --radius-card: 14px;       /* softer, water-smoothed corners */
-  /* the recessed card, also the sand fill. Settings › Card opacity sets
-     --ocean-card-opacity (0–100) on <html>; the fallback is the default.
-     100 is the solid sunken card, lower lets the swell through (the app's
-     --panel). */
-  --ocean-card:  color-mix(in srgb, color-mix(in srgb, var(--surface), black 18%) calc(var(--ocean-card-opacity, 95) * 1%), transparent);
+  /* the recessed card (the app's --panel). --ocean-card-opacity, 0–100: 100
+     is the solid sunken card, lower lets the swell through. 95 is his call
+     (2026-11-30); fixed since 2026-12-14, when its Settings row went. */
+  --ocean-card-opacity: 95;
+  --ocean-card:  color-mix(in srgb, color-mix(in srgb, var(--surface), black 18%) calc(var(--ocean-card-opacity) * 1%), transparent);
   --card:        var(--ocean-card);
 
   /* look change — cards come up from beneath the surface: long, deep, unhurried */
@@ -337,9 +325,6 @@
   --cover-in-dur:  0.3s;
   --cover-in-ease: cubic-bezier(0.37, 0, 0.63, 1);
 
-  /* slider handle — a lens swell: the rail bulges to a fat middle and tapers
-     back at the pointed tips */
-  --scrubber-handle: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M1 12Q12 5 23 12Q12 19 1 12Z' fill='%23000'/%3E%3C/svg%3E");
   --shadow-card: 0 0 8px 1px var(--border), 0 12px 32px rgba(0, 0, 0, 0.16);
 
   /* surface — the sea (.ocean in chrome.css, painted by js/ocean.js).
@@ -362,28 +347,6 @@
   /* micro-motion — cards float on the surface; a touch buoys them up */
   --hover-lift: translateY(-1px);
 }
-/* Ocean's sand edges (Settings › Draw card edges: Sand; controls.js sets
-   data-ocean-edges; Soft is the default, so a first frame without the
-   attribute is soft) — a dark beach: each card's edge breaks into grains over
-   --sand-reach, and light specks (--border ink) scatter through that band.
-   The card box paints nothing; the fill moves to its ::before (main.css
-   §Ocean sand edges). No glow ring or drop shadow: an outer shadow would
-   trace the hard box edge the grains remove. The grain tiles are SVG noise
-   thresholded to hard 0/1 alpha, so each grain is a crisp ~1px dot. */
-:root[data-skin="ocean"][data-ocean-edges="sand"] {
-  --card:         transparent;
-  --shadow-card:  none;
-  --sand-fill:    var(--ocean-card);
-  /* Settings › Sand width sets --ocean-sand (0–100) on <html>; the fallback
-     is the default. It maps onto the min…max reach. */
-  --sand-reach-min: 4px;
-  --sand-reach-max: 40px;
-  --sand-reach:   calc(var(--sand-reach-min) + (var(--sand-reach-max) - var(--sand-reach-min)) * var(--ocean-sand, 20) / 100);
-  --sand-ink:     color-mix(in srgb, var(--border) 70%, transparent);
-  --sand-tile:    128px 128px;
-  --sand-grain: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='128' height='128'%3E%3Cfilter id='g' x='0' y='0' width='100%25' height='100%25' color-interpolation-filters='sRGB'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0'/%3E%3CfeComponentTransfer%3E%3CfeFuncA type='discrete' tableValues='0 0 1 1 1 1 1'/%3E%3C/feComponentTransfer%3E%3C/filter%3E%3Crect width='128' height='128' filter='url(%23g)'/%3E%3C/svg%3E");
-  --sand-speck: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='128' height='128'%3E%3Cfilter id='s' x='0' y='0' width='100%25' height='100%25' color-interpolation-filters='sRGB'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.75' seed='7' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0 0 0 0'/%3E%3CfeComponentTransfer%3E%3CfeFuncA type='discrete' tableValues='0 0 1'/%3E%3C/feComponentTransfer%3E%3C/filter%3E%3Crect width='128' height='128' filter='url(%23s)'/%3E%3C/svg%3E");
-}
 
 /* Ocean's swell — motion for the injected layer. Roll owns the horizontal
    drift (linear, on .ocean__train), bob the
@@ -455,9 +418,6 @@
   --boot-stagger:   50ms;
   --cover-in-dur:   0.1s;
 
-  /* slider handle — the thumb is a lightning bolt */
-  --scrubber-handle: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M14 2 L6 14 h5 l-2 8 L18 9 h-5 l3 -7 Z' fill='%23000'/%3E%3C/svg%3E");
-  --scrubber-handle-size: 14px;
   --set-pill-radius:      2px;
 }
 
```

### main.css, "Ocean sand edges" (as of `467e8d3`)

```css
/* ── Ocean sand edges (Settings › Draw card edges: Sand) ─────────
   Ported from DeetsMusic (styles.css §Sand edges). Under Ocean with sand edges (opt-in:
   data-ocean-edges="sand"; Soft is the default), every card material box paints nothing
   (skin.css sets --card: transparent) and two static layers under its
   content draw the card instead:
   ::before — the card fill (--sand-fill). Mask layers bottom up: the x and
     y edge ramps intersect into a rim fade; the dense grain tile intersects
     it, so the grains thin toward the edge; the solid core rect (inset
     --sand-reach) is added on top.
   ::after — light sand specks (--sand-ink) in the rim band only.
   The grain tiles and reach are skin tokens. z-index −1 puts the layers
   under the card's content; nothing here animates.

   THE LIST is every page card in chrome.css's card-material list, plus
   League's mastery chips and match rows (they paint --card too, so sand
   is all they have). A new card goes in both lists. Not here: the wide
   layout's dock and nav panel (chrome), which are display: contents or the
   top header's nav below 82rem, where a ::before would draw sand over the
   header; under Sand they paint nothing yet (docs/ui.md, "Skin sliders").
   Written once with nesting (2026-12-14; it was four copies, and it had
   lost .section-nav and the DeetsBall panels, which then had no fill at
   all under Sand). position: relative sits in :where(&), so it counts for
   nothing: a sticky card (.section-nav) stays sticky, and sticky is
   already a containing block for the layers. */
:root[data-skin="ocean"][data-ocean-edges="sand"] :is(
  .song, .project, .feature, .home-card, .sotd-hub,
  .section-nav, .resume__sheet, .profile-box, .dm-box, .dm-notice,
  .ball-panel, .draft-team, .draft-gm__panel,
  .lol-scroll, .lol-mchip, .lol-match,
  .radio-np, .radio-col, .radio-desk, .radio-crew
) {
  :where(&) { position: relative; }
  &::before,
  &::after {
    content: "";
    position: absolute;
    inset: 0;
    z-index: -1;
    border-radius: inherit;
    pointer-events: none;
    --sand-core: calc(100% - 2 * var(--sand-reach)) calc(100% - 2 * var(--sand-reach));
  }
  &::before {
    background: var(--sand-fill);
    mask-image:
      linear-gradient(#000 0 0),
      var(--sand-grain),
      linear-gradient(to right, transparent, #000 var(--sand-reach), #000 calc(100% - var(--sand-reach)), transparent),
      linear-gradient(to bottom, transparent, #000 var(--sand-reach), #000 calc(100% - var(--sand-reach)), transparent);
    mask-size: var(--sand-core), var(--sand-tile), 100% 100%, 100% 100%;
    mask-position: center, 0 0, 0 0, 0 0;
    mask-repeat: no-repeat, repeat, no-repeat, no-repeat;
    mask-composite: add, intersect, intersect, add;
  }
  &::after {
    background: var(--sand-ink);
    mask-image: var(--sand-speck), linear-gradient(#000 0 0), linear-gradient(#000 0 0);
    mask-size: var(--sand-tile), 100% 100%, var(--sand-core);
    mask-position: 0 0, 0 0, center;
    mask-repeat: repeat, no-repeat, no-repeat;
    mask-composite: intersect, subtract, add;
  }
}
```

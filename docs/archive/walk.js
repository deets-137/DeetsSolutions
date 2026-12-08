/* The first-run walk (docs/archive/onboarding.md) — how the home page explains the
   site to a stranger, most often someone arriving from a job application.

   Ported from DeetsMusic's walk (DeetsMusic repo: src/walk.ts,
   docs/features/ONBOARDING.md §4). Deets (32×64) and Happy (32×32), the
   same sprites that stroll along the bottom of the page (walkers.js), walk
   to the thing each step names and stand beside it, and a speech card holds
   the sentence. Six steps (his picks, 2026-09-24): hello, DeetsMusic,
   Cool Stuff, Resume, Vibe, the send-off.

   One rule changed from the app, and why. In DeetsMusic the GESTURE moves a
   step on: the menu opening, the picker opening. Here almost every gesture
   is a link, and following a link leaves the page and the walk with it. So
   every card carries Next from the start. A step whose thing to try does
   not navigate (hovering the DeetsMusic menu, opening Vibe) also moves on
   by itself when the visitor does it, and waits for the menu to close
   before it walks off.

   When it runs: once, on a first visit to the home page, and whenever the
   URL carries ?tour (the link for job applications). A visitor who has
   used the site before (any `deets-*` key in storage) is never shown it
   unprompted. Settings › Tips › Show the tour again opens /?tour from any
   page. `deets-tour` holds the NEXT step (0 = over), so a visitor who
   follows a link mid-walk picks it up again on the way back.

   Layer: z 9 — above the page (1) and the ambient walkers (5), BELOW the
   header (10). The header's menus are what two steps ask you to open; the
   walk must never cover them, or catch the pointer on its way down into
   one. Reduced motion: the sprites are placed, not walked, and nothing
   pulses. */
(function () {
  "use strict";

  /* ── Copy ───────────────────────────────────────────────────────────
     All [ph]: placeholders awaiting his pass. */
  var W = {
    label: "[ph] Getting started",
    stepOf: "[ph] Step {n} of {total}",
    next: "[ph] Next",
    skip: "[ph] Skip the tour",
    go: "[ph] Let's go",
    hello: "[ph] Hi, I'm Aditya. This is where I put the things I build. Here's the quick tour.",
    music: "[ph] DeetsMusic is my Apple Music player for Windows. Hover it: App is the download page, and Demo runs the real thing in your browser.",
    musicCard: "[ph] DeetsMusic is my Apple Music player for Windows. This card has the latest release.",
    musicOpen: "[ph] Demo runs it right here, no install.",
    cool: "[ph] Cool Stuff is the portfolio: every project, from shipped apps to sketches.",
    resume: "[ph] The resume, if you want the short version.",
    vibe: "[ph] Click Vibe to change how the whole site looks. Every page follows.",
    vibeOpen: "[ph] Pick a theme and a skin. Click Vibe again to close.",
    bye: "[ph] That's it. Look around, and the games are under Games.",
  };

  var KEY = "deets-tour";
  var TOUR_PARAM = "tour";
  // A target that has not appeared yet (home.js fills cards after a fetch)
  // is retried this often, and given up on after the cap — never trap anyone.
  var FIND_MS = 200;
  var FIND_CAP_MS = 4000;
  // How often to check that a menu the visitor opened has closed again.
  var CLEAR_MS = 150;
  // Let the page settle (fonts, home.js cards) before the first placement.
  var START_DELAY_MS = 900;

  function reducedMotion() {
    try { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; }
    catch (e) { return false; }
  }

  // A thing you can see: in the layout and not display:none.
  function shown(el) {
    if (!el || el.hidden) return null;
    var r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 ? el : null;
  }

  function musicGroup() {
    var label = document.querySelector('.site-nav .nav-group__label[href="deetsmusic/"]');
    return label ? label.closest(".nav-group") : null;
  }

  /* The steps. `target` returns the element to stand by (null: centred,
     no pointer). `gesture(done)` subscribes to the safe thing to try and
     returns its unsubscribe. `openText` replaces the sentence while the
     step's own menu is open. */
  var STOPS = [
    { text: W.hello, target: function () { return shown(document.querySelector(".page-bar__title")); } },
    {
      // Desktop: the nav's DeetsMusic menu (App + Demo). Narrow screens fold
      // the nav away, so the home card stands in.
      text: function () { return shown(musicGroup()) ? W.music : W.musicCard; },
      target: function () {
        var g = shown(musicGroup());
        return g ? g.querySelector(".nav-group__label") : shown(document.querySelector("[data-dm-card]"));
      },
      gesture: function (done) {
        var g = shown(musicGroup());
        if (!g) return function () {};
        g.addEventListener("pointerenter", done);
        g.addEventListener("focusin", done);
        return function () {
          g.removeEventListener("pointerenter", done);
          g.removeEventListener("focusin", done);
        };
      },
      openText: W.musicOpen,
    },
    { text: W.cool, target: function () { return shown(document.querySelector("#cool-card-title")); } },
    { text: W.resume, target: function () { return shown(document.querySelector('.page-bar__actions a[href="resume/"]')); } },
    {
      text: W.vibe,
      target: function () { return shown(document.querySelector(".settings__trigger")); },
      gesture: function (done) {
        var t = document.querySelector(".settings__trigger");
        if (!t) return function () {};
        var o = new MutationObserver(function () {
          if (t.getAttribute("aria-expanded") === "true") done();
        });
        o.observe(t, { attributes: true, attributeFilter: ["aria-expanded"] });
        return function () { o.disconnect(); };
      },
      openText: W.vibeOpen,
    },
    { text: W.bye, finish: W.go },
  ];

  function textOf(s) { return typeof s.text === "function" ? s.text() : s.text; }

  /* ── State ─────────────────────────────────────────────────────── */
  function readStep() {
    try {
      var v = localStorage.getItem(KEY);
      return v === null ? null : parseInt(v, 10) || 0;
    } catch (e) { return 0; }   // no storage: never nag
  }
  function writeStep(n) {
    try { localStorage.setItem(KEY, String(n)); } catch (e) {}
  }
  // Has this browser used the site before? Any deets-* key says so: a theme
  // or skin pick, a setting, a journal view, a signed-in account.
  function returning() {
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k !== KEY && k.indexOf("deets") === 0) return true;
      }
    } catch (e) {}
    return false;
  }

  /* Where to start, or 0 for no walk. ?tour always starts at 1 and is taken
     off the URL, so a reload resumes rather than restarts. */
  function startStep() {
    var params = new URLSearchParams(location.search);
    if (params.has(TOUR_PARAM)) {
      params.delete(TOUR_PARAM);
      var q = params.toString();
      try { history.replaceState(null, "", location.pathname + (q ? "?" + q : "") + location.hash); } catch (e) {}
      return 1;
    }
    var at = readStep();
    if (at === null) {
      if (returning()) { writeStep(0); return 0; }
      return 1;
    }
    return at >= 1 && at <= STOPS.length ? at : 0;
  }

  var live = false;

  /* The open header menu — the Vibe menu or a hovered nav menu — or null
     when the screen is clear. Returned, not just tested, because the walk
     steps aside AROUND it. */
  function busyEl() {
    var vibe = document.querySelector(".settings .menu:not([hidden])");
    if (vibe) return vibe;
    var groups = document.querySelectorAll(".site-nav .nav-group");
    for (var i = 0; i < groups.length; i++) {
      if (groups[i].matches(":hover, :focus-within")) {
        var m = groups[i].querySelector(".nav-group__menu");
        if (shown(m)) return m;
      }
    }
    return null;
  }

  function tokenPx(name, fallback) {
    // A length token resolved through a probe, so rem and calc() come out in px.
    var probe = document.createElement("div");
    probe.style.cssText = "position:absolute;visibility:hidden;width:var(" + name + ")";
    document.body.appendChild(probe);
    var v = probe.getBoundingClientRect().width;
    probe.remove();
    return v > 0 ? v : fallback;
  }
  function tokenMs(name, fallback) {
    var v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    var n = parseFloat(v);
    if (!isFinite(n)) return fallback;
    return /ms$/.test(v) ? n : n * 1000;
  }

  function button(label, cls, run) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = cls;
    b.textContent = label;
    b.addEventListener("click", run);
    return b;
  }

  // The next frame, or 100 ms when the tab is hidden and frames stop
  // (controls.js nextFrame). Runs `fn` once either way.
  function soon(fn) {
    var run = once(fn);
    requestAnimationFrame(run);
    setTimeout(run, 100);
  }

  function once(fn) {
    var spent = false;
    return function () {
      if (spent) return;
      spent = true;
      fn();
    };
  }

  function run(from) {
    live = true;
    writeStep(from);

    var layer = document.createElement("div");
    layer.className = "walk";
    var stop = document.createElement("div");
    stop.className = "walk__stop";
    stop.innerHTML =
      '<div class="walk__pair">' +
      '<div class="walk__sprite walk__deets" aria-hidden="true"></div>' +
      '<div class="walk__sprite walk__happy" aria-hidden="true"></div>' +
      "</div>" +
      '<div class="walk__card" role="dialog" aria-live="polite">' +
      '<span class="walk__step"></span>' +
      '<p class="walk__text"></p>' +
      '<div class="walk__actions"></div>' +
      "</div>";
    layer.appendChild(stop);
    document.body.appendChild(layer);

    var card = stop.querySelector(".walk__card");
    card.setAttribute("aria-label", W.label);
    var stepEl = stop.querySelector(".walk__step");
    var textEl = stop.querySelector(".walk__text");
    var actions = stop.querySelector(".walk__actions");

    var at = from;
    var lastX = null;
    var marked = null;
    var cleanup = null;
    // The gesture has fired and we are only waiting for the menu to close.
    // Without this the sprites walk BACK to the old target when it shuts.
    var advancing = false;
    var timers = [];
    function clearTimers() { while (timers.length) clearTimeout(timers.pop()); }
    function later(fn, ms) { timers.push(setTimeout(fn, ms)); }

    function unmark() {
      if (marked) marked.classList.remove("walk-target");
      marked = null;
    }

    function end() {
      if (!live) return;
      live = false;
      clearTimers();
      if (cleanup) cleanup();
      cleanup = null;
      unmark();
      unwatch();
      writeStep(0);
      stop.classList.add("is-leaving");
      setTimeout(function () { layer.remove(); }, tokenMs("--dur-med", 180) + 50);
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("resize", onMove);
      window.removeEventListener("scroll", onMove, true);
    }

    // Escape skips — except while a header menu is open: that Escape closes
    // the menu the step just asked for. Capture phase, so the menu is still
    // open when we look (DeetsMusic measured the same trap, 2026-09-18).
    function onKey(e) {
      if (e.key === "Escape" && !busyEl()) end();
    }

    function place(x, y) {
      stop.setAttribute("data-way", lastX === null || x >= lastX ? "right" : "left");
      lastX = x;
      stop.style.left = x + "px";
      stop.style.top = y + "px";
    }

    /* Stand under the target (over it when there is no room below), with
       the card's pointer lined up on the target's middle. */
    function reposition() {
      stop.removeAttribute("data-tuck");
      textEl.textContent = textOf(STOPS[at - 1]);
      var vw = document.documentElement.clientWidth;
      var vh = document.documentElement.clientHeight;
      var w = stop.offsetWidth, h = stop.offsetHeight;
      var edge = tokenPx("--space-2", 8);
      if (!marked) {
        stop.setAttribute("data-point", "none");
        place(Math.round((vw - w) / 2), Math.round(Math.max(edge, (vh - h) / 2)));
        return;
      }
      var r = marked.getBoundingClientRect();
      var gap = tokenPx("--walk-gap", 10);
      var below = r.bottom + gap + h <= vh;
      stop.setAttribute("data-point", below ? "up" : "down");
      var y = below ? r.bottom + gap : Math.max(edge, r.top - gap - h);
      var want = r.left + r.width / 2 - w / 2;
      var x = Math.max(edge, Math.min(want, vw - w - edge));
      var point = Math.max(tokenPx("--space-3", 12), r.left + r.width / 2 - x);
      stop.style.setProperty("--walk-point-x", Math.round(point) + "px");
      place(Math.round(x), Math.round(y));
    }

    /* Somewhere clear of `r` at the group's current size, or null. Tried in
       order: under the menu, beside it (right, then left), over it. */
    function spot(r) {
      var vw = document.documentElement.clientWidth;
      var vh = document.documentElement.clientHeight;
      var w = stop.offsetWidth, h = stop.offsetHeight;
      var gap = tokenPx("--walk-gap", 10);
      var edge = tokenPx("--space-2", 8);
      function cx(x) { return Math.max(edge, Math.min(x, vw - w - edge)); }
      function cy(y) { return Math.max(edge, Math.min(y, vh - h - edge)); }
      var mid = r.left + r.width / 2 - w / 2;
      if (vh - r.bottom >= h + gap + edge) return { x: cx(mid), y: r.bottom + gap };
      if (vw - r.right >= w + gap + edge) return { x: r.right + gap, y: cy(r.top) };
      if (r.left >= w + gap + edge) return { x: r.left - gap - w, y: cy(r.top) };
      if (r.top >= h + gap + edge) return { x: cx(mid), y: r.top - gap - h };
      return null;
    }

    /* A menu is open: get out of its way. The card says the step's
       openText if it has one; when nothing fits at full size the card
       stands down and the pair alone looks again; failing that, the
       bottom corner away from the menu. */
    function aside(panel) {
      var r = panel.getBoundingClientRect();
      var s = STOPS[at - 1];
      stop.removeAttribute("data-tuck");
      if (s.openText) textEl.textContent = s.openText;
      stop.setAttribute("data-point", "none");
      var p = spot(r);
      if (!p) {
        stop.setAttribute("data-tuck", "1");
        p = spot(r);
      }
      if (!p) {
        var vw = document.documentElement.clientWidth;
        var vh = document.documentElement.clientHeight;
        var edge = tokenPx("--space-2", 8);
        p = { x: r.left + r.width / 2 > vw / 2 ? edge : vw - stop.offsetWidth - edge,
              y: vh - stop.offsetHeight - edge };
      }
      stepAway(function () { place(Math.round(p.x), Math.round(p.y)); });
    }

    // Move with the legs running, then stand still again.
    function stepAway(move) {
      stop.setAttribute("data-move", "walk");
      move();
      later(function () { stop.removeAttribute("data-move"); }, tokenMs("--walk-travel", 750));
    }

    /* Follow the screen: step aside while a menu is open, come back when it
       closes. Hover opens the nav menus without touching the DOM, so pointer
       and focus events are watched as well as mutations. */
    var wasBusy = null, queued = false;
    function react() {
      queued = false;
      if (!live) return;
      var panel = busyEl();
      if (panel === wasBusy) return;
      wasBusy = panel;
      if (panel) aside(panel);
      else if (!advancing) stepAway(reposition);
    }
    function queue() {
      if (queued) return;
      queued = true;
      soon(react);
    }
    var mo = new MutationObserver(queue);
    mo.observe(document.body, { subtree: true, attributes: true, attributeFilter: ["hidden", "aria-expanded"] });
    document.addEventListener("pointerover", queue, true);
    document.addEventListener("focusin", queue, true);
    document.addEventListener("focusout", queue, true);
    function unwatch() {
      mo.disconnect();
      document.removeEventListener("pointerover", queue, true);
      document.removeEventListener("focusin", queue, true);
      document.removeEventListener("focusout", queue, true);
    }

    // Scroll and resize re-place the group without a walk.
    var moveQueued = false;
    function onMove() {
      if (moveQueued) return;
      moveQueued = true;
      soon(function () {
        moveQueued = false;
        if (!live) return;
        var panel = busyEl();
        if (panel) return;
        if (!advancing) reposition();
      });
    }

    function findTarget(s, then) {
      if (!s.target) return then(null);
      var t0 = Date.now();
      (function look() {
        var el = s.target();
        if (el) return then(el);
        if (Date.now() - t0 > FIND_CAP_MS) return then(null);
        later(look, FIND_MS);
      })();
    }

    // Do not walk off while a menu the visitor just opened is on screen.
    function whenClear(then) {
      (function tick() {
        if (!live) return;
        if (busyEl()) return later(tick, CLEAR_MS);
        then();
      })();
    }

    function show(n) {
      at = n;
      advancing = false;
      var s = STOPS[n - 1];
      clearTimers();
      if (cleanup) cleanup();
      cleanup = null;
      unmark();

      stepEl.textContent = W.stepOf.replace("{n}", n).replace("{total}", STOPS.length);
      textEl.textContent = textOf(s);
      actions.textContent = "";
      actions.appendChild(button(W.skip, "walk__btn walk__btn--skip", end));
      if (s.finish) actions.appendChild(button(s.finish, "walk__btn", end));
      else actions.appendChild(button(W.next, "walk__btn", function () { step(n + 1); }));

      findTarget(s, function (el) {
        if (!live || at !== n) return;
        marked = el;
        if (el) {
          el.classList.add("walk-target");
          var r = el.getBoundingClientRect();
          if (r.top < 0 || r.bottom > document.documentElement.clientHeight) {
            el.scrollIntoView({ block: "center", behavior: reducedMotion() ? "auto" : "smooth" });
          }
        }
        // Replay the card's arrival for the new sentence.
        card.style.animation = "none";
        void card.offsetWidth;
        card.style.animation = "";
        wasBusy = busyEl();
        if (wasBusy) aside(wasBusy);
        else reposition();
        if (!s.gesture) return;
        cleanup = s.gesture(once(function () {
          advancing = true;
          whenClear(function () { step(n + 1); });
        }));
      });
    }

    function step(n) {
      if (!live) return;
      if (n > STOPS.length) return end();
      writeStep(n);
      stepAway(function () { show(n); });
    }

    window.addEventListener("keydown", onKey, true);
    window.addEventListener("resize", onMove);
    window.addEventListener("scroll", onMove, true);
    show(at);
  }

  function init() {
    var at = startStep();
    if (!at) return;
    setTimeout(function () { if (!live) run(at); }, START_DELAY_MS);
  }

  // walkers.js asks before each ambient stroll: none while the tour is on.
  window.DeetsWalk = { active: function () { return live; } };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

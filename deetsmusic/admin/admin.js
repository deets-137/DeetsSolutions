/* DeetsMusic admin page (deets.solutions/deetsmusic/admin/) — the owner's own page (his call,
   2026-10-14: the usage numbers moved here from the DeetsMusic page; moderation stays inline on
   the boards). DeetsSolutions docs/support.md, "The admin page".

   - Who the owner is stays the worker's call: the page asks GET /admin/me with the ds_sess
     cookie and shows nothing until the answer is yes. Every /admin/* route checks again.
   - Strings come from ../strings.js (DM_STRINGS); ?mock answers from ../mock.js (DM_MOCK),
     where a signed-in mock account is the owner.
   - A self-contained copy of the few helpers and the pill kit deetsmusic.js uses, so neither
     page loads the other's code. A fix to the pill kit there is mirrored here. */
(function () {
  "use strict";

  var ROOT = document.querySelector("[data-dm-admin]");
  var S = window.DM_STRINGS;
  if (!ROOT || !S) return;

  var HOSTS = { support: "https://support.deets.solutions" };
  // A local DeetsSupport run (deetsmusic.js has the same lines; support.md, "Local testing").
  var LOCAL_SUPPORT = window.DEETS_SUPPORT_LOCAL && window.DEETS_SUPPORT_LOCAL.base;
  if (LOCAL_SUPPORT && /^(localhost|127\.0\.0\.1)$/.test(location.hostname) &&
      /^http:\/\/localhost:\d+$/.test(LOCAL_SUPPORT)) HOSTS.support = LOCAL_SUPPORT;
  var MOCK = window.DM_MOCK || null;

  // ── Helpers (deetsmusic.js's, the parts this page needs) ────────
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function s(key, vars) {
    var v = S[key];
    if (v == null) return key;
    if (!vars) return v;
    return v.replace(/\{(\w+)\}/g, function (m, k) { return vars[k] != null ? String(vars[k]) : m; });
  }
  function fmtDay(iso) {
    var d = new Date(iso);
    return isNaN(d) ? "" : d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
  }
  var cmpVersionDesc = DeetsFlags.cmpVersionDesc;
  // Resolves (never rejects) to { ok, status, data }; a network failure is status 0.
  function ownerApi(method, path, body) {
    if (MOCK) return MOCK.request("support", method, path, body);
    var init = { method: method, credentials: "include" };
    if (body !== undefined) {
      init.headers = { "Content-Type": "application/json" };
      init.body = JSON.stringify(body);
    }
    return fetch(HOSTS.support + path, init).then(function (r) {
      return r.json().catch(function () { return null; }).then(function (data) {
        return { ok: r.ok, status: r.status, data: data };
      });
    }, function () {
      return { ok: false, status: 0, data: { error: "network" } };
    });
  }

  // ── The pill kit (deetsmusic.js's makePill / optButton / togglePop) ──
  var openEntry = null;
  function closePop() {
    if (!openEntry) return;
    openEntry.pop.hidden = true;
    openEntry.pill.setAttribute("aria-expanded", "false");
    openEntry = null;
    document.removeEventListener("click", onDocClick, true);
    document.removeEventListener("keydown", onDocKey);
  }
  function onDocClick(e) { if (openEntry && !openEntry.ctrl.contains(e.target)) closePop(); }
  function onDocKey(e) { if (e.key === "Escape") { var p = openEntry; closePop(); if (p) p.pill.focus(); } }
  function togglePop(entry) {
    if (openEntry === entry) { closePop(); return; }
    closePop();
    entry.fill(entry.pop);
    entry.pop.hidden = false;
    entry.pill.setAttribute("aria-expanded", "true");
    openEntry = entry;
    document.addEventListener("click", onDocClick, true);
    document.addEventListener("keydown", onDocKey);
  }
  function makePill(host, label, fill) {
    var ctrl = el("div", "tb-ctrl");
    var pill = el("button", "tb-pill");
    pill.type = "button";
    pill.setAttribute("aria-haspopup", "true");
    pill.setAttribute("aria-expanded", "false");
    pill.appendChild(el("span", "tb-pill__label", label));
    pill.appendChild(el("span", "tb-pill__caret", "▾"));
    var pop = el("div", "tb-pop");
    pop.hidden = true;
    pop.setAttribute("role", "menu");
    var entry = { ctrl: ctrl, pill: pill, pop: pop, fill: fill };
    pill.addEventListener("click", function () { togglePop(entry); });
    ctrl.appendChild(pill);
    ctrl.appendChild(pop);
    host.appendChild(ctrl);
    return entry;
  }
  function optButton(label, key, isActive, onPick) {
    var b = el("button", "tb-pop__opt", label);
    b.type = "button";
    b.setAttribute("role", "menuitemradio");
    b.dataset.key = key;
    b.setAttribute("aria-checked", String(isActive));
    if (isActive) b.classList.add("is-active");
    b.addEventListener("click", onPick);
    return b;
  }

  // ── The gate: the worker says who the owner is ─────────────────
  function gate(key) {
    var g = $("[data-dm-admin-gate]");
    g.hidden = !key;
    if (key) g.textContent = s(key);
  }
  var isPrimary = false;
  function watchOwner() {
    if (!window.DeetsAccount) { gate("adminSignedOut"); return; }
    var asked = null;
    window.DeetsAccount.onChange(function (u) {
      if (u === null) return;                       // not known yet
      if (asked && (!u || asked !== u.id)) {
        asked = null;
        showUsage(false); showInbox(false); showHistory(false);
        $("#dm-request-area").hidden = true;
        location.reload();
        return;
      }
      if (!u) { gate("adminSignedOut"); showUsage(false); showInbox(false); return; }
      if (asked === u.id) return;
      asked = u.id;
      gate("adminChecking");
      ownerApi("GET", "/admin/me").then(function (res) {
        if (asked !== u.id) return;
        var yes = !!(res.ok && res.data && res.data.owner);
        isPrimary = yes && res.data.primary !== false;
        gate(yes ? null : "adminNotOwner");
        showInbox(yes);
        showUsage(yes);
        showHistory(yes);
        if (res.ok && res.data && res.data.uid && Array.isArray(res.data.keys)) {
          void wireOwners(res.data);
        } else if (yes) {
          // Older Workers only answer {owner}. Keep key setup available before deployment.
          $("#dm-device-request").hidden = true;
          $("#dm-device-state").textContent = $("#dm-publish-state").textContent = s("publishingLegacy");
          wireDonate(false);
          wireNews(false,false);
        }
      });
    });
  }
  // ── Inbox (support.md, "The admin page" › The Inbox) ─────────────
  // Every post of both kinds, hidden ones too, newest activity first, each with its
  // whole text, its thread, a reply box and its status. No route of its own (his ask,
  // 2026-10-26: no worker change while the app is live): GET /admin/posts gives the
  // list, then one GET /t/<code> per post gives the thread, with the hidden rows
  // because the request carries his cookie. The writes are the boards' owner routes.
  var INBOX_BOX = $("[data-dm-inbox]");
  var LS_INBOX = "deets-dm-inbox";   // { show, kind } — this browser's last choice
  var DONE = DeetsFlags.DONE;        // flags.js: one set of rules with the MCP (LIVE-MCP.md §3.5)
  var STATES = ["new", "open", "planned", "fixed", "wontfix", "closed"];
  var THREAD_REQS = 4;               // threads read at once
  /* `sel` the post in the reading pane (its code; a saved one comes back only if it still
     matches the filters), `pin` the post he just replied to or set a status on, kept listed
     though it may no longer match (this visit only; any pick, pill or search lets it go), `q`
     the search words, `drafts` the half-typed replies by code: the pane holds one post's reply
     box at a time, so a draft lives here, not in the DOM, and survives moving between posts. */
  var inbox = { show: "waiting", kind: "", posts: null, threads: {}, seq: 0, pills: null, sel: null, pin: null, q: "", drafts: {} };
  try {
    var savedInbox = JSON.parse(localStorage.getItem(LS_INBOX)) || {};
    if (["waiting", "open", "all"].indexOf(savedInbox.show) >= 0) inbox.show = savedInbox.show;
    if (["", "suggestion", "issue"].indexOf(savedInbox.kind) >= 0) inbox.kind = savedInbox.kind;
    if (typeof savedInbox.sel === "string") inbox.sel = savedInbox.sel;
  } catch (e) {}
  // The "Needs a look" fold (support.md, "The dashboard"): shut unless he left it open, and the
  // flags this browser has already shown him. `fresh` is the ones newly shown since it opened.
  var LS_FLAGS = "deets-dm-flags";   // { open, seen: [flag keys] }
  var FLAGS_SEEN_MAX = 500;
  var flagsView = { open: false, seen: [], fresh: {} };
  try {
    var savedFlags = JSON.parse(localStorage.getItem(LS_FLAGS)) || {};
    flagsView.open = savedFlags.open === true;
    if (Array.isArray(savedFlags.seen)) flagsView.seen = savedFlags.seen;
  } catch (e) {}

  function toast(kind, text) { if (window.DeetsToast) window.DeetsToast.push({ kind: kind, text: text }); }
  function errText(res) {
    var code = res && res.data && res.data.error;
    return S["err_" + code] ? s("err_" + code) : s("err_generic");
  }
  function fmtUnix(t) {
    return new Date(t * 1000).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  }
  function chip(text, tone) {
    var c = el("span", "dm-chip", text);
    if (tone) c.setAttribute("data-tone", tone);
    return c;
  }

  // Waiting on him: the rule is in flags.js (shared with the MCP).
  function isWaiting(p) { return DeetsFlags.isWaiting(p, inbox.threads[p.code]); }
  // meta is whatever string the sender wrote: JSON from the app and the form, but read leniently.
  function parseMeta(meta) {
    if (!meta) return null;
    try {
      var m = typeof meta === "string" ? JSON.parse(meta) : meta;
      return m && typeof m === "object" ? m : null;
    } catch (e) { return null; }
  }
  function lastActivity(p) {
    var t = inbox.threads[p.code] || [];
    return t.reduce(function (m, r) { return Math.max(m, r.created_at); }, p.created_at);
  }

  // The box is a dashboard tab now: the tabs show and hide it, the gate shows the dashboard.
  function showInbox(yes) {
    if (!INBOX_BOX || !yes) return;
    wireInboxTools();
    loadInbox();
  }
  function saveInbox() {
    try { localStorage.setItem(LS_INBOX, JSON.stringify({ show: inbox.show, kind: inbox.kind, sel: inbox.sel })); } catch (e) {}
  }
  function showCount(k) {
    if (!inbox.posts) return null;
    return inbox.posts.filter(function (p) {
      if (inbox.kind && p.kind !== inbox.kind) return false;
      return k === "waiting" ? isWaiting(p) : k === "open" ? !DONE[p.state] : true;
    }).length;
  }
  function wireInboxTools() {
    if (inbox.pills) return;
    var host = $("[data-dm-inbox-tools]");
    var search = $("[data-dm-inbox-search]", host);
    search.placeholder = s("inboxSearch");
    search.setAttribute("aria-label", s("inboxSearch"));
    search.addEventListener("input", function () { inbox.q = search.value.trim().toLowerCase(); inbox.pin = null; renderInbox(); });
    inbox.pills = [
      // Each choice carries its count, so the pill says how much is behind it.
      usagePill(host, s("inboxShowPill"), function () { return inbox.show; },
        function () {
          return ["waiting", "open", "all"].map(function (k) {
            var n = showCount(k);
            return [k, n == null ? s("inboxShow_" + k) : s("inboxShowCount", { label: s("inboxShow_" + k), n: n })];
          });
        },
        function (k) { inbox.show = k; inbox.pin = null; saveInbox(); renderInbox(); }),
      usagePill(host, s("inboxKindPill"), function () { return inbox.kind; },
        function () { return [["", s("inboxKind_all")], ["suggestion", s("inboxKind_suggestion")], ["issue", s("inboxKind_issue")]]; },
        function (k) { inbox.kind = k; inbox.pin = null; saveInbox(); renderInbox(); }),
    ];
    inbox.pills.forEach(function (p) { p.paint(); });
  }

  function inboxState(text) {
    var p = $("[data-dm-inbox-state]");
    p.hidden = !text;
    p.textContent = text || "";
  }

  function loadInbox() {
    var seq = ++inbox.seq;
    if (!inbox.posts) inboxState(s("inboxLoading"));
    ownerApi("GET", "/admin/posts?app=deetsmusic").then(function (res) {
      if (seq !== inbox.seq) return;
      var posts = res.ok && res.data && res.data.posts;
      if (!Array.isArray(posts)) { inbox.posts = null; inboxState(s("inboxFailed")); $("[data-dm-inbox-list]").textContent = ""; $("[data-dm-inbox-pane]").textContent = ""; return; }
      inbox.posts = posts;
      renderInbox();
      // The threads, a few at a time; the list repaints as each one lands.
      var queue = posts.slice();
      var next = function () {
        var p = queue.shift();
        if (!p || seq !== inbox.seq) return;
        return loadThread(p).then(next);
      };
      for (var i = 0; i < THREAD_REQS; i++) next();
    });
  }
  function loadThread(p) {
    return ownerApi("GET", "/t/" + p.code).then(function (res) {
      if (!res.ok || !res.data) return;
      inbox.threads[p.code] = Array.isArray(res.data.replies) ? res.data.replies : [];
      if (res.data.post && res.data.post.state) p.state = res.data.post.state;
      if (res.data.post && typeof res.data.post.public === "boolean") p.public = res.data.post.public;
      // Only the thread read carries these (the list does not): where the post came from,
      // and what it sent with it — the version, and an app bug's log tail.
      if (res.data.post) {
        p.source = res.data.post.source;
        p.meta = parseMeta(res.data.post.meta);
        p.read_at = res.data.post.read_at || null;   // the filer's last read ("Read marks")
      }
      renderInbox();
    });
  }

  /* The list beside the reading pane (his pick, 2026-12-07). The list is the filters' posts,
     newest activity first, one row each; the pane is the selected post whole. A post he just
     replied to or set a status on (`pin`) stays listed even when that takes it out of the
     filter, so the pane never jumps away from what he is working on; the next pick, pill or
     search lets it go. Nothing else outside the filters is listed. A repaint keeps the focus:
     on the reply box, or on the selected row. */
  function inboxMatches(p) {
    if (inbox.kind && p.kind !== inbox.kind) return false;
    if (inbox.q && (p.title + "\n" + p.body).toLowerCase().indexOf(inbox.q) < 0) return false;
    if (inbox.show === "waiting") return isWaiting(p);
    if (inbox.show === "open") return !DONE[p.state];
    return true;
  }
  function renderInbox() {
    if (!inbox.posts) return;
    var list = $("[data-dm-inbox-list]"), pane = $("[data-dm-inbox-pane]");
    var active = document.activeElement;
    var focusReply = active && active.getAttribute && active.getAttribute("data-inbox-reply");
    var focusRow = active && list.contains(active);
    closePop();

    var waiting = inbox.posts.filter(isWaiting).length;
    var pending = inbox.posts.filter(function (p) { return !inbox.threads[p.code]; }).length;
    inboxState(pending ? s("inboxReading", { n: pending }) : s(waiting === 1 ? "inboxWaitingOne" : "inboxWaitingMany", { n: waiting }));
    paintInboxSummary();
    paintDash();
    (inbox.pills || []).forEach(function (p) { p.paint(); });

    var shown = inbox.posts.filter(function (p) { return inboxMatches(p) || p.code === inbox.pin; })
      .sort(function (a, b) { return lastActivity(b) - lastActivity(a); });
    if (!shown.some(function (p) { return p.code === inbox.sel; })) inbox.sel = shown.length ? shown[0].code : null;

    list.textContent = "";
    list.setAttribute("aria-label", s("dashPosts"));
    if (!shown.length) {
      list.appendChild(el("p", "dm-empty", s(inbox.show === "waiting" && !pending && !inbox.q ? "inboxEmptyWaiting" : "inboxEmpty")));
    }
    shown.forEach(function (p, i) { list.appendChild(inboxRow(p, shown, i)); });

    pane.textContent = "";
    var sel = shown.filter(function (p) { return p.code === inbox.sel; })[0];
    if (sel) pane.appendChild(renderInboxPost(sel, inbox.drafts[sel.code] || ""));
    else if (shown.length) pane.appendChild(el("p", "dm-empty", s("inboxPick")));

    if (focusReply) {
      var back = $('[data-inbox-reply="' + focusReply + '"]', pane);
      if (back) back.focus({ preventScroll: true });
    } else if (focusRow) {
      var row = $(".dm-inbox__row.is-on", list);
      if (row) row.focus({ preventScroll: true });
    }
  }
  function selectPost(code, focusRow) {
    inbox.sel = code;
    inbox.pin = null;
    saveInbox();
    renderInbox();
    var row = $(".dm-inbox__row.is-on", $("[data-dm-inbox-list]"));
    if (row) {
      if (focusRow) row.focus({ preventScroll: true });
      row.scrollIntoView({ block: "nearest" });
    }
    // Stacked (narrow), the pane is under the list: bring it into view on a click.
    var pane = $("[data-dm-inbox-pane]");
    if (!focusRow && pane && pane.getBoundingClientRect().top > window.innerHeight) pane.scrollIntoView({ block: "start", behavior: "smooth" });
  }
  /* One row: a dot when it waits on him, the title, then kind · state · version · replies, and
     the last activity's date on the right. ↑/↓ (and Home/End) move the selection; Enter takes
     the focus to the reply box. */
  function inboxRow(p, shown, i) {
    var on = p.code === inbox.sel;
    var row = el("button", "dm-inbox__row" + (on ? " is-on" : "") + (p.public === false ? " is-hidden-post" : ""));
    row.type = "button";
    row.setAttribute("role", "option");
    row.setAttribute("aria-selected", String(on));
    row.tabIndex = on ? 0 : -1;
    var w = isWaiting(p);
    var dot = el("span", "dm-inbox__dot" + (w ? " is-waiting" : ""));
    if (w) { dot.setAttribute("role", "img"); dot.setAttribute("aria-label", s("inboxWaiting")); dot.title = s("inboxWaiting"); }
    row.appendChild(dot);
    var mid = el("span", "dm-inbox__rowmid");
    mid.appendChild(el("span", "dm-inbox__rowtitle", p.title));
    var facts = [s("ticketKind_" + p.kind), s("state_" + p.state)];
    var version = (p.meta && p.meta.version) || p.version;
    if (version) facts.push(version === "all" ? s("ticketVersionAll") : "v" + version);
    var t = inbox.threads[p.code];
    if (t) facts.push(s(t.length === 1 ? "inboxRepliesOne" : "inboxRepliesMany", { n: t.length }));
    if (p.public === false) facts.push(s("tagHidden"));
    mid.appendChild(el("span", "dm-inbox__rowfacts", facts.join(" · ")));
    row.appendChild(mid);
    row.appendChild(el("span", "dm-inbox__rowwhen", fmtUnix(lastActivity(p))));
    row.addEventListener("click", function () { if (inbox.sel !== p.code) selectPost(p.code, false); });
    row.addEventListener("keydown", function (e) {
      var to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: shown.length - 1 }[e.key];
      if (to != null) {
        e.preventDefault();
        var next = shown[Math.max(0, Math.min(shown.length - 1, to))];
        if (next && next.code !== inbox.sel) selectPost(next.code, true);
        return;
      }
      if (e.key === "Enter") {
        e.preventDefault();
        if (inbox.sel !== p.code) selectPost(p.code, false);
        var area = $('[data-inbox-reply="' + p.code + '"]');
        if (area) area.focus();
      }
    });
    return row;
  }

  function renderInboxPost(p, draft) {
    var item = el("article", "dm-post dm-inbox__post");
    if (p.public === false) item.classList.add("is-hidden-post");
    var main = el("div", "dm-post__main");

    var head = el("div", "dm-post__head");
    var h = el("h3", "dm-post__title");
    var link = el("a", "dm-post__link", p.title);
    link.href = "../#t=" + p.code;                 // the thread page, as the owner sees it
    link.target = "_blank";
    link.rel = "noopener";
    h.appendChild(link);
    head.appendChild(h);
    head.appendChild(chip(s("ticketKind_" + p.kind)));
    if (p.source === "app" || p.source === "web") head.appendChild(chip(s("inboxFrom_" + p.source)));
    head.appendChild(chip(s("state_" + p.state), p.state));
    if (isWaiting(p)) head.appendChild(chip(s("inboxWaiting"), "waiting"));
    if (p.public === false) head.appendChild(chip(s("tagHidden"), "hidden"));
    main.appendChild(head);

    main.appendChild(el("p", "dm-inbox__body", p.body));

    var foot = el("div", "dm-post__foot");
    foot.appendChild(el("span", null, fmtUnix(p.created_at)));
    var version = (p.meta && p.meta.version) || p.version;
    if (version) foot.appendChild(el("span", null, version === "all" ? s("ticketVersionAll") : "v" + version));
    foot.appendChild(el("span", null, s("inboxInterest", { n: p.interest || 0 })));
    if (p.read_at) foot.appendChild(el("span", null, s("inboxReadAt", { date: fmtUnix(p.read_at) })));
    main.appendChild(foot);

    // An app bug's log tail (report.rs: the area the user picked, scrubbed). Folded: it is long.
    if (p.meta && typeof p.meta.log === "string" && p.meta.log) {
      var lines = p.meta.log.split("\n").length;
      var det = el("details", "dm-inbox__log");
      det.appendChild(el("summary", null, s(lines === 1 ? "inboxLogOne" : "inboxLogMany", { n: lines })));
      det.appendChild(el("pre", "dm-inbox__logtext", p.meta.log));
      main.appendChild(det);
    }

    var t = inbox.threads[p.code];
    if (t && t.length) {
      var ol = el("ol", "dm-replies dm-inbox__thread");
      t.forEach(function (r) {
        var li = el("li", "dm-reply" + (r.author === "owner" ? " is-owner" : ""));
        if (r.hidden) li.classList.add("is-hidden-reply");
        var who = el("div", "dm-reply__who");
        var label = r.author === "owner" ? s(r.support ? "authorSupport" : "authorOwner") : r.author === "member" ? (r.name || s("authorPoster")) : s("authorPoster");
        var nameEl = el("span", "dm-reply__name", label);
        if (r.author === "member" && r.color) nameEl.style.setProperty("--dm-who", r.color);
        who.appendChild(nameEl);
        who.appendChild(el("span", null, fmtUnix(r.created_at)));
        if (r.hidden) who.appendChild(chip(s("tagHidden"), "hidden"));
        // Did it reach the filer (support.md, "Read marks")? A hidden reply never shows to them.
        if (r.author === "owner" && !r.hidden) {
          who.appendChild(el("span", "dm-reply__mark", r.seen_at
            ? s(r.seen_via === "app" ? "inboxSeen_app" : "inboxSeen_web", { date: fmtUnix(r.seen_at) })
            : s("inboxNotSeen")));
          if (r.opened_at) who.appendChild(el("span", "dm-reply__mark", s("inboxOpened", { date: fmtUnix(r.opened_at) })));
        }
        li.appendChild(who);
        li.appendChild(el("p", "dm-reply__body", r.body));
        ol.appendChild(li);
      });
      main.appendChild(ol);
    }

    // Reply as Aditya, and the status, side by side under the thread.
    var form = el("form", "dm-inbox__reply");
    form.noValidate = true;
    var area = el("textarea", "dm-field__input dm-field__area");
    area.name = "body";
    area.rows = 3;
    area.maxLength = 4000;
    area.value = draft;
    area.setAttribute("data-inbox-reply", p.code);
    area.setAttribute("aria-label", s("inboxReplyAria", { title: p.title }));
    area.placeholder = s(isPrimary ? "inboxReplyLabel" : "inboxReplySupport");
    area.addEventListener("input", function () {
      if (area.value) inbox.drafts[p.code] = area.value;
      else delete inbox.drafts[p.code];
    });
    form.appendChild(area);
    var actions = el("div", "dm-form__actions");
    var send = el("button", "home__cta", s("replySend"));
    send.type = "submit";
    actions.appendChild(send);
    var statusHost = el("div", "dm-board__tools dm-inbox__status");
    actions.appendChild(statusHost);
    form.appendChild(actions);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var b = area.value.trim();
      if (!b) { toast("error", s("err_body")); return; }
      send.disabled = true;
      ownerApi("POST", "/admin/posts/" + p.code + "/replies", { body: b }).then(function (res) {
        send.disabled = false;
        if (!res.ok) { toast("error", errText(res)); return; }
        area.value = "";
        delete inbox.drafts[p.code];
        inbox.pin = p.code;            // a reply may take it out of Waiting: keep it in hand
        toast("success", s("replySent"));
        loadThread(p);
      });
    });
    main.appendChild(form);
    var status = usagePill(statusHost, s("inboxStatusPill"), function () { return p.state; },
      function () { return STATES.map(function (st) { return [st, s("state_" + st)]; }); },
      function (st) {
        ownerApi("PATCH", "/admin/posts/" + p.code, { state: st }).then(function (res) {
          if (!res.ok) { toast("error", errText(res)); return; }
          p.state = st;
          inbox.pin = p.code;          // a status may take it out of the filter: keep it in hand
          renderInbox();
        });
      });
    status.paint();

    item.appendChild(main);
    return item;
  }

  // ── Usage (DeetsMusic docs/features/USAGE-COUNTS.md §6) ──────────
  // GET /admin/usage?channel=&week= answers the active-install counters (day,
  // ISO week and month rows, per version), the weeks that hold settings rows,
  // and one week's setting shares and health counters. The cross-check is its
  // own call (&a=&b=&from=&to=). Counts only: the worker never sends a raw
  // settings row. Real numbers, no small-group limit (his call, 2026-10-13).
  var USAGE_BOX = $("[data-dm-usage]");
  /* `hw` the health reports of the chosen week and the HEALTH_WEEKS - 1 before it, newest
     first ([{ week, rows }]); `hweek` the week the Health tab shows (the newest with a report
     unless picked). The worker stores a week's report under the week it covers, and it
     arrives during the week after, so the chosen week alone is nearly always empty. */
  var usage = { channel: "live", week: null, data: null, setting: "skin", a: "skin", b: "surface", v: "", seq: 0, crossSeq: 0, pills: null, hw: null, hweek: null, hpicked: false };
  var HEALTH_WEEKS = DeetsFlags.HEALTH_WEEKS;
  var USAGE_CHANNELS = ["live", "beta", "owner", "dev"];
  /* The first version whose counts move on an update (USAGE-COUNTS.md §12.2): a week that
     holds an older one may show an updated install under its old version. */
  var USAGE_MOVES_FROM = "1.2.0";
  var USAGE_INSTALL_DAYS = 14;
  var USAGE_BUCKETS = ["0", "1-9", "10-99", "100-999", "1000+"];
  /* The health metrics every report can carry (usage.rs): shown even when no
     install counted one this week, so "all zero" reads as a row, not a gap. */
  var USAGE_PLAIN = ["panics", "freezes", "dbWriteFails", "backoffArms"];
  var USAGE_GROUPS = ["library", "me", "catalog", "search", "write", "probe"];
  var USAGE_CLASSES = ["2xx", "401", "403", "404", "429", "4xx", "5xx", "net"];
  var USAGE_DAYS = 90;

  function usageDay(d) { return d.toISOString().slice(0, 10); }
  function fmtCount(n) { return Math.round(n).toLocaleString("en-US"); }
  function usageWear(entry) {
    var v = el("span", "tb-pill__value");
    entry.pill.insertBefore(v, entry.pill.querySelector(".tb-pill__caret"));
    return v;
  }
  /* One single-choice pill: `get` the current value, `list` the choices
     ([value, label]), `pick` a new value. The pop closes on a pick. */
  function usagePill(host, label, get, list, pick) {
    var entry = makePill(host, label, function (pop) {
      pop.textContent = "";
      list().forEach(function (o) {
        pop.appendChild(optButton(o[1], o[0], get() === o[0], function () {
          closePop();
          if (get() !== o[0]) pick(o[0]);
        }));
      });
    });
    entry.value = usageWear(entry);
    entry.paint = function () {
      var hit = list().filter(function (o) { return o[0] === get(); })[0];
      entry.value.textContent = hit ? hit[1] : get();
    };
    return entry;
  }

  // ── History (support.md, "The archive" › History) ───────────────
  // Posts filed per month, the deleted ones included (GET /admin/history), and every deleted
  // post (GET /admin/archive), each read whole on open (GET /admin/archive/<code>). A first
  // draft for his design; the strings are [ph].
  var hist = { loaded: false, posts: {} };
  function showHistory(yes) {
    if (!yes || hist.loaded || !$("[data-dm-history]")) return;
    hist.loaded = true;
    ownerApi("GET", "/admin/history?app=deetsmusic").then(renderHistoryTable);
    ownerApi("GET", "/admin/archive?app=deetsmusic").then(renderArchive);
  }
  function monthLabel(m) {
    return new Date(m + "-01T00:00:00Z").toLocaleDateString("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
  }
  // The last `n` months as "YYYY-MM", oldest first, ending with this one (UTC).
  function lastMonths(n) {
    var d = new Date(), out = [];
    for (var k = n - 1; k >= 0; k--) {
      out.push(new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - k, 1)).toISOString().slice(0, 7));
    }
    return out;
  }
  /* The tiles (all time, deleted, this month), the 12-month chart (bugs and suggestions
     stacked, the Inbox's weekly chart) and, under Table, every month with its split. */
  function renderHistoryTable(res) {
    var host = $("[data-dm-history-months]");
    var tiles = $("[data-dm-history-tiles]");
    var chart = $("[data-dm-history-chart]");
    host.textContent = ""; tiles.textContent = "";
    if (!res.ok || !res.data) { chart.textContent = ""; chart.appendChild(el("p", "dm-empty", s("historyFailed"))); return; }
    var by = {}, all = { filed: 0, issue: 0, suggestion: 0, app: 0, web: 0, deleted: 0 };
    function month(m) {
      return by[m] = by[m] || { filed: 0, issue: 0, suggestion: 0, app: 0, web: 0, deleted: 0 };
    }
    (res.data.filed || []).forEach(function (r) {
      var x = month(r.month), n = r.live + r.archived;
      [x, all].forEach(function (t) {
        t.filed += n;
        if (r.kind === "issue" || r.kind === "suggestion") t[r.kind] += n;
        if (r.source === "app" || r.source === "web") t[r.source] += n;
      });
    });
    (res.data.deleted || []).forEach(function (r) { month(r.month).deleted += r.n; all.deleted += r.n; });
    var now = lastMonths(1)[0], cur = by[now] || month(now);

    tile(tiles, s("historyTileFiled"), fmtCount(all.filed), { sub: s("historyKinds", { bugs: all.issue, ideas: all.suggestion }) });
    tile(tiles, s("historyTileDeleted"), fmtCount(all.deleted), { sub: all.filed ? pct(all.deleted / all.filed) : "" });
    tile(tiles, s("historyTileMonth"), fmtCount(cur.filed), { sub: s("historySources", { app: cur.app, web: cur.web }) });

    var span = lastMonths(12);
    columns(chart, span.map(monthLabel), [
      { label: s("inboxKind_issue"), cls: "dm-ser-0", values: span.map(function (m) { return (by[m] || {}).issue || 0; }) },
      { label: s("inboxKind_suggestion"), cls: "dm-ser-2", values: span.map(function (m) { return (by[m] || {}).suggestion || 0; }) },
    ], null, s("historyMonthsTitle"));

    var months = Object.keys(by).filter(function (m) { return by[m].filed || by[m].deleted; }).sort().reverse();
    if (!months.length) { host.appendChild(el("p", "dm-empty", s("historyNone"))); return; }
    host.appendChild(usageTable(
      [s("historyMonth"), s("historyFiled"), s("historyBugs"), s("historySuggestions"), s("historyApp"), s("historyWeb"), s("historyDeleted")],
      months.map(function (m) {
        var x = by[m];
        return [monthLabel(m), x.filed, x.issue, x.suggestion, x.app, x.web, x.deleted];
      })));
  }
  function renderArchive(res) {
    var host = $("[data-dm-history-archive]");
    host.textContent = "";
    var posts = res.ok && res.data && res.data.posts;
    if (!Array.isArray(posts)) { host.appendChild(el("p", "dm-empty", s("historyFailed"))); return; }
    if (!posts.length) { host.appendChild(el("p", "dm-empty", s("historyNone"))); return; }
    posts.forEach(function (p) { host.appendChild(renderArchived(p)); });
  }
  /* One deleted post, in DeetsLeague's match-row style (his ask, 2026-10-30: "the same style
     we use for DeetsLeague matches"; League retired 2026-12-14, and its .lol-match rules moved
     to main.css as .dm-archive__*): a card whose whole top row is the button, the title and
     its facts on the left, the state and the delete date on the right. A click opens the
     post's text and its thread under a hairline, read once from /admin/archive/<code>. */
  function renderArchived(p) {
    var row = el("article", "dm-archive");
    var btn = el("button", "dm-archive__row");
    btn.type = "button";
    btn.setAttribute("aria-expanded", "false");
    var mid = el("span", "dm-archive__mid");
    var head = el("span", "dm-archive__head");
    head.appendChild(el("span", "dm-archive__title", p.title));
    var from = p.source === "app" || p.source === "web" ? " · " + s("inboxFrom_" + p.source) : "";
    head.appendChild(el("span", "dm-archive__kind", s("ticketKind_" + p.kind) + from));
    mid.appendChild(head);
    var nums = [s("historyFiledOn", { date: fmtUnix(p.created_at) })];
    if (p.version) nums.push("v" + p.version);
    nums.push(s(p.replies === 1 ? "historyThreadOne" : "historyThreadMany", { n: p.replies }));
    nums.push(s("inboxInterest", { n: p.interest || 0 }));
    mid.appendChild(el("span", "dm-archive__nums", nums.join(" · ")));
    btn.appendChild(mid);
    var side = el("span", "dm-archive__side");
    side.appendChild(chip(s("state_" + p.state), p.state));
    side.appendChild(el("span", "dm-archive__when", s("historyDeletedOn", { date: fmtUnix(p.deleted_at) })));
    btn.appendChild(side);
    row.appendChild(btn);
    var body = el("div", "dm-archive__body");
    body.hidden = true;
    row.appendChild(body);
    btn.addEventListener("click", function () {
      var open = body.hidden;
      body.hidden = !open;
      btn.setAttribute("aria-expanded", String(open));
      if (!open || body.getAttribute("data-read")) return;
      body.setAttribute("data-read", "1");
      body.appendChild(el("p", "dm-lead", s("inboxLoading")));
      ownerApi("GET", "/admin/archive/" + p.code).then(function (r) {
        body.textContent = "";
        if (!r.ok || !r.data || !r.data.post) {
          body.removeAttribute("data-read");
          body.appendChild(el("p", "dm-empty", s("historyFailed")));
          return;
        }
        body.appendChild(el("p", "dm-inbox__body", r.data.post.body));
        var rows = (r.data.thread && r.data.thread.replies) || [];
        if (!rows.length) { body.appendChild(el("p", "dm-hint", s("historyThreadNone"))); return; }
        var ol = el("ol", "dm-replies dm-inbox__thread");
        rows.forEach(function (x) {
          var li = el("li", "dm-reply" + (x.author === "owner" ? " is-owner" : ""));
          if (x.hidden) li.classList.add("is-hidden-reply");
          var who = el("div", "dm-reply__who");
          var label = x.author === "owner" ? s(x.support ? "authorSupport" : "authorOwner") : x.author === "member" ? (x.name || s("authorPoster")) : s("authorPoster");
          var nameEl = el("span", "dm-reply__name", label);
          if (x.author === "member" && x.color) nameEl.style.setProperty("--dm-who", x.color);
          who.appendChild(nameEl);
          who.appendChild(el("span", null, fmtUnix(x.created_at)));
          if (x.hidden) who.appendChild(chip(s("tagHidden"), "hidden"));
          li.appendChild(who);
          li.appendChild(el("p", "dm-reply__body", x.body));
          ol.appendChild(li);
        });
        body.appendChild(ol);
      });
    });
    return row;
  }

  // The whole dashboard: the overview, the tabs and their panels (the Inbox among them).
  function showUsage(yes) {
    if (!USAGE_BOX) return;
    USAGE_BOX.hidden = !yes;
    if (!yes) return;
    wireTabs();
    wireUsageTools();
    loadUsage();
  }
  var publisher = (function() {
    // WebCrypto stores the non-exportable signing key in this profile. Mock and live never share one.
    function publishingKey(create) {
      return new Promise(function(resolve,reject) {
        var req = indexedDB.open(MOCK ? "dm-news-mock" : "dm-news-signing",1);
        req.onupgradeneeded = function() { req.result.createObjectStore("keys"); };
        req.onerror = function() { reject(req.error); };
        req.onsuccess = function() {
          var db = req.result;
          var get = db.transaction("keys").objectStore("keys").get("publisher");
          get.onerror = function() { db.close(); reject(get.error); };
          get.onsuccess = function() {
            if (get.result) { db.close(); resolve(get.result); return; }
            if (!create) { db.close(); reject(new Error("missing key")); return; }
            crypto.subtle.generateKey({name:"ECDSA",namedCurve:"P-256"},false,["sign","verify"]).then(function(pair) {
              var tx = db.transaction("keys","readwrite");
              tx.oncomplete = function() { db.close(); resolve(pair); };
              tx.onabort = function() { db.close(); reject(tx.error); };
              tx.objectStore("keys").add(pair,"publisher");
            }).catch(function(e){db.close();reject(e);});
          };
        };
      });
    }
    function base64(buf) { return btoa(String.fromCharCode.apply(null,new Uint8Array(buf))); }
    function publicKey(pair) {
      return crypto.subtle.exportKey("raw",pair.publicKey).then(base64);
    }
    function sign(fields) {
      return publishingKey(!!MOCK).then(function(pair) {
        return Promise.all([publicKey(pair),crypto.subtle.sign({name:"ECDSA",hash:"SHA-256"},
          pair.privateKey,new TextEncoder().encode(JSON.stringify(fields)))]);
      }).then(function(result){return {signer:result[0],signature:base64(result[1])};});
    }
    async function checkRoster(key, roster) {
      if (!roster.revision) return !roster.devices.length && !roster.owners.length;
      try {
        var raw = function(b64){return Uint8Array.from(atob(b64),function(c){return c.charCodeAt(0);});};
        var publicPart = await crypto.subtle.importKey("raw",raw(key),{name:"ECDSA",namedCurve:"P-256"},false,["verify"]);
        var fields = ["deetsmusic.publishers.v1",roster.revision,roster.devices.map(function(d){return d.key;}),roster.retained];
        return await crypto.subtle.verify({name:"ECDSA",hash:"SHA-256"},publicPart,raw(roster.signature),
          new TextEncoder().encode(JSON.stringify(fields)));
      } catch (_) { return false; }
    }
    return { key:function(){return publishingKey(true).then(publicKey);},sign:sign,
      current:function(){return publishingKey(false).then(publicKey);},checkRoster:checkRoster };
  })();
  async function wireOwners(me) {
    var request = $("#dm-device-request"), state = $("#dm-device-state"), output = $("#dm-device-code");
    var manage = $("#dm-manage"), status = $("#dm-owners-status"), list = $("#dm-owners-list");
    var lookup = $("#dm-lookup"), approve = $("#dm-approve"), code = $("#dm-invite-code"), label = $("#dm-device-label");
    var pending, roster, busy = false;
    if (!me.owner) {
      $("#dm-request-area").appendChild($("#dm-this-device"));
      $("#dm-request-area").hidden = false;
    }
    var key = await publisher.current().catch(function(){return "";});
    var first = me.primary && (MOCK || (key && key === me.root));
    var approved = first || (key && me.keys.indexOf(key) >= 0);
    request.hidden = !!approved || (me.primary && !me.root);
    state.textContent = s(first ? "devicePrimary" : approved ? "deviceKnown" :
      me.primary && !me.root ? "deviceNew" : "devicePending");
    if (me.primary && !first && me.root) state.textContent += " " + s("deviceOther");
    $("#dm-publish-state").textContent = state.textContent;
    if (me.owner) {
      wireDonate(!!approved);
      wireNews(true,!!approved);
    }
    request.onclick = async function() {
      request.disabled = true;
      output.hidden = true;
      try {
        var k = await publisher.key();
        var proof = await publisher.sign(["deetsmusic.request.v1",me.uid,k]);
        var r = await ownerApi("POST","/admin/device-request",proof);
        if (!r.ok) throw Error("request");
        state.textContent = s("deviceCodeReady",{uid:me.uid,key:k});
        output.value = r.data.code;
        output.hidden = false;
        output.select();
      } catch (_) { state.textContent = s("deviceError"); }
      finally { request.disabled = false; }
    };
    if (!first) return;
    manage.hidden = false;
    function button(box,text,fn) {
      var wrap = el("div"), b = el("button","home__cta",s(text));
      b.type = "button"; b.onclick = fn;
      wrap.appendChild(b); box.appendChild(wrap);
    }
    function known(uid) { return uid === me.uid || roster.owners.some(function(o){return o.uid === uid;}); }
    async function load() {
      pending = null;
      approve.hidden = true;
      var r = await ownerApi("GET","/admin/owners");
      if (!r.ok || (!MOCK && !await publisher.checkRoster(key,r.data))) {
        status.textContent=s("deviceError"); roster=null; return;
      }
      roster = r.data;
      list.textContent = "";
      [{uid:me.uid,label:s("primaryOwner")}].concat(roster.owners).forEach(function(o) {
        var box = el("article");
        box.appendChild(el("strong","",o.label));
        box.appendChild(el("p","dm-hint",o.uid));
        if (o.uid === me.uid) box.appendChild(el("p","",s("ownersFirst")));
        roster.devices.filter(function(d){return d.uid === o.uid;}).forEach(function(d) {
          box.appendChild(el("p","",d.label+" · "+d.key.slice(0,12)+"…"+d.key.slice(-8)));
          button(box,"deviceRevoke",function(){
            if (window.confirm(s("deviceRevokeConfirm",{label:d.label}))) change("revoke",d.uid,d.key);
          });
        });
        if (o.uid !== me.uid) button(box,"deviceRemove",function(){
          if (window.confirm(s("deviceRemoveConfirm",{label:o.label}))) change("remove",o.uid);
        });
        list.appendChild(box);
      });
    }
    async function change(action,uid,device,name,token) {
      if (busy || !roster) return;
      busy = true;
      status.textContent=s("newsSaving");
      try {
        var rev=roster.revision+1;
        var keys=roster.devices.filter(function(d){
          return action === "remove" ? d.uid !== uid : action !== "revoke" || d.key !== device;
        }).map(function(d){return d.key;});
        if (action === "approve") keys.push(device);
        var keep = roster.proofs.filter(function(p){
          return keys.indexOf(p[0]) < 0 && (roster.devices.some(function(d){return d.key===p[0];}) ||
            roster.retained.some(function(x){return x[0]===p[0] && x[1]===p[1];}));
        });
        var auth = await publisher.sign(["deetsmusic.owners.v1",rev,action,uid,device,name,token]);
        var proof = await publisher.sign(["deetsmusic.publishers.v1",rev,keys,keep]);
        var r = await ownerApi("POST","/admin/owners",{action:action,uid:uid,key:device,label:name,code:token,
          revision:rev,signature:proof.signature,authorization:auth.signature});
        status.textContent=s(r.ok ? "deviceSuccess" : r.status===409 ? "deviceConflict" : "deviceError");
        if (r.ok) { code.value=""; label.value=""; }
        await load();
      } catch (_) { status.textContent=s("deviceError"); }
      finally { busy=false; }
    }
    code.oninput = function(){ pending=null; approve.hidden=true; };
    lookup.onsubmit = async function(e) {
      e.preventDefault();
      if (busy || !roster) return;
      var token = code.value.trim();
      pending=null; approve.hidden=true;
      var r = await ownerApi("POST","/admin/owners",{action:"lookup",code:token});
      if (token !== code.value.trim()) return;
      if (!r.ok) {status.textContent=s("deviceExpired");return;}
      status.textContent="";
      pending={uid:r.data.uid,key:r.data.key,token:token};
      var action=s(known(pending.uid) ? "deviceApprove" : "deviceAdd");
      $("#dm-review").textContent=s("deviceCheck",{scope:action,uid:pending.uid,key:pending.key});
      $("button",approve).textContent=action;
      approve.hidden=false;
      label.value="";
      label.focus();
    };
    approve.onsubmit = function(e){
      e.preventDefault();
      if (pending && code.value.trim()===pending.token && label.value.trim())
        change("approve",pending.uid,pending.key,label.value.trim(),pending.token);
    };
    await load();
  }
  function wireNews(available,canPublish) {
    if ($("#dm-news").onsubmit) return;
    var form = $("#dm-news"), field = form.elements.message, expiry = form.elements.expires;
    var status = $("#dm-news-status"), log = $("#dm-news-log"), preview = $("#dm-news-preview");
    var editing = null, busy = false, serial = 0;
    $("#dm-news-key").onclick = function() {
      publisher.key()
        .then(function(key){ var out = $("#dm-news-public"); out.value=key; out.select(); })
        .catch(function(){status.textContent=s("newsKeyError");});
    };
    function sign(body) {
      if (!body.id) { body.id=crypto.randomUUID(); body.created=Date.now(); }
      return publisher.sign(["deetsmusic.announcement.v1", body.id, body.created, body.revision+1,
        body.withdraw === true, body.text, body.toast, body.expires])
        .then(function(proof){return Object.assign(body,proof);});
    }
    function localTime(ms) {
      var d = new Date(ms);
      return new Date(ms - d.getTimezoneOffset() * 60000).toISOString().slice(0,16);
    }
    function paint() {
      preview.textContent = field.value.trim() || s("newsPlaceholder");
      $("#dm-news-send").disabled = !canPublish || busy || !field.value.trim();
      $("#dm-news-send").textContent = s(editing ? "newsSave" : "newsPublish");
      $("#dm-news-reset").hidden = !editing;
    }
    function edit(item) {
      if (busy) return;
      editing = item;
      var last = item && item.history[item.history.length-1];
      field.value = last ? last.text : "";
      expiry.value = last && last.expires ? localTime(last.expires) : "";
      form.elements.toast.checked = !last || last.toast;
      paint();
      field.focus();
    }
    function action(box, label, fn) {
      var btn = el("button","home__cta",s(label));
      btn.type = "button";
      btn.onclick = fn;
      box.appendChild(btn);
    }
    function load() {
      var seq = ++serial;
      ownerApi("GET","/admin/announcements").then(function(r) {
        if (seq !== serial) return;
        if (!r.ok) { status.textContent = s("newsUnread"); return; }
        log.textContent = "";
        if (!r.data.items.length) log.appendChild(el("p","dm-hint",s("newsEmpty")));
        r.data.items.forEach(function(item) {
          var revisions = item.history, last = revisions[revisions.length-1];
          var card = el("article","dm-field"), details = el("details");
          var state = last.withdrawn ? "newsWithdrawn" : last.expires && last.expires <= Date.now() ? "newsExpired" : "newsActive";
          card.appendChild(el("h3","dm-field__label",s(state) + " · " + new Date(item.created).toLocaleString()));
          card.appendChild(el("p","dm-news-copy",(last.withdrawn ? revisions[revisions.length-2] : last).text));
          function n(k) { return r.data.counts["news."+k+"."+item.id] || 0; }
          card.appendChild(el("p","dm-hint",s("newsStats",{shown:n("shown"),opened:n("opened"),panel:n("panel")})));
          details.appendChild(el("summary","",s("newsHistory",{n:revisions.length})));
          revisions.slice().reverse().forEach(function(x) {
            details.appendChild(el("p","dm-hint",new Date(x.at).toLocaleString() + " · " +
              (x.withdrawn ? s("newsWithdrawn") : s(x.toast ? "newsToast" : "newsQuiet") +
                (x.expires ? " · "+s("newsUntil")+" "+new Date(x.expires).toLocaleString() : ""))));
            if (!x.withdrawn) details.appendChild(el("p","dm-news-copy",x.text));
          });
          card.appendChild(details);
          if (canPublish && !last.withdrawn) {
            var actions = el("div");
            action(actions,"newsEdit",function() {
              if (!field.value || window.confirm(s("newsReplace"))) edit(item);
            });
            action(actions,"newsWithdraw",function() {
              if (!busy && window.confirm(s("newsConfirm"))) send({ id:item.id, created:item.created, revision:revisions.length, withdraw:true });
            });
            card.appendChild(actions);
          }
          log.appendChild(card);
        });
      });
    }
    function send(body) {
      if (busy || !canPublish) return;
      busy = true;
      form.querySelector("fieldset").disabled = true;
      status.textContent = s("newsSaving");
      sign(body).then(function(signed) { return ownerApi("POST","/admin/announcements",signed); })
      .catch(function(){return {ok:false,status:0,keyFailed:true};}).then(function(r) {
        busy = false;
        form.querySelector("fieldset").disabled = false;
        if (r.ok && (!body.withdraw || (editing && editing.id === body.id))) edit(null);
        status.textContent = s(r.ok ? "newsDone" : r.status === 409 ? "newsConflict" :
          r.keyFailed || r.status === 403 ? "newsKeyError" : r.data && r.data.error === "signing_key" ? "newsKeyMissing" : "newsFailed");
        load();
      });
    }
    form.oninput = paint;
    form.onsubmit = function(e) {
      e.preventDefault();
      var until = expiry.value ? new Date(expiry.value).getTime() : null;
      if (until !== null && !(until > Date.now())) { status.textContent = s("newsFuture"); return; }
      if (!field.value.trim()) return;
      send({id:editing ? editing.id : null,created:editing ? editing.created : null,revision:editing ? editing.history.length : 0,
        text:field.value.trim(),toast:form.elements.toast.checked,expires:until});
    };
    $("#dm-news-reset").onclick = function() { edit(null); };
    $("#dm-news-refresh").disabled = !available;
    if (available) $("#dm-news-refresh").onclick = load;
    form.querySelector("fieldset").disabled = !canPublish;
    paint();
    if (available) load();
  }
  // Publishing uses separate signed message types for donations and announcements.
  var donateWired = false;
  function wireDonate(canPublish) {
    if (donateWired) return;
    donateWired = true;
    var form = $("[data-dm-donate]");
    var input = $("#dm-donate-total");
    var status = $("[data-dm-donate-status]");
    var save = $("button", form);
    // Nothing can be saved until the total is read: an unknown total must never read as 0 and be
    // saved over the real one. The owner route, not /config, which hides a database fault.
    input.disabled = save.disabled = true;
    var revision = 0;
    ownerApi("GET", "/admin/donated").then(function (res) {
      if (!res.ok) { status.textContent = s("donateUnread"); return; }
      revision = res.data.revision || 0;
      input.value = String(res.data.dollars == null ? 0 : res.data.dollars);
      input.disabled = save.disabled = !canPublish || !Number.isSafeInteger(res.data.revision);
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      status.textContent = "";
      if (!canPublish || save.disabled) return;
      input.disabled = save.disabled = true;
      var dollars = Number(input.value);
      publisher.sign(["deetsmusic.donation.v1",revision+1,dollars]).then(function(proof) {
        // A rollback to a legacy Worker must not accept a signed write as an unsigned one.
        return ownerApi("POST", "/admin/publishing/donated", Object.assign({ dollars:dollars, revision:revision+1 },proof));
      }).then(function (res) {
        if (res.ok) revision = res.data.revision;
        status.textContent = res.ok ? s("donateSaved", { n: res.data.dollars }) :
          s(res.status === 409 ? "donateConflict" : res.status === 403 ? "newsKeyError" : "donateFailed");
        if (res.status !== 409) input.disabled = save.disabled = false;
      }).catch(function(){
        status.textContent = s("newsKeyError");
        input.disabled = save.disabled = false;
      });
    });
  }
  function wireUsageTools() {
    if (usage.pills) return;
    var keys = function () { return usageKeys().map(function (k) { return [k, k]; }); };
    usage.pills = [
      usagePill($("[data-dm-usage-tools]"), s("usageChannelPill"), function () { return usage.channel; },
        function () { return USAGE_CHANNELS.map(function (c) { return [c, s("usageCh_" + c)]; }); },
        function (c) { usage.channel = c; usage.week = null; loadUsage(); }),
      usagePill($("[data-dm-usage-tools]"), s("usageWeekPill"), function () { return usage.week || ""; },
        function () { return usageWeeks().map(function (w) { return [w, weekName(w)]; }); },
        function (w) { usage.week = w; loadUsage(); }),
      usagePill($("[data-dm-usage-healthtool]"), s("hWeekPill"), function () { return usage.hweek || ""; },
        function () { return reportWeeks().map(function (w) { return [w, weekName(w)]; }); },
        function (w) { usage.hweek = w; usage.hpicked = true; renderHealthTab(); paintDash(); }),
      usagePill($("[data-dm-usage-crosstools]"), s("usageCrossA"), function () { return usage.a; }, keys,
        function (k) { usage.a = k; loadCross(); paintUsagePills(); }),
      usagePill($("[data-dm-usage-crosstools]"), s("usageCrossB"), function () { return usage.b; }, keys,
        function (k) { usage.b = k; loadCross(); paintUsagePills(); }),
      usagePill($("[data-dm-usage-healthtool]"), s("usageVersionPill"), function () { return usage.v; },
        function () { return [["", s("usageAllVersions")]].concat(usageVersions().map(function (v) { return [v, v]; })); },
        function (v) { usage.v = v; renderHealthTab(); }),
    ];
    paintUsagePills();
  }
  function paintUsagePills() { (usage.pills || []).forEach(function (p) { p.paint(); }); }

  function loadUsage() {
    var seq = ++usage.seq;
    var state = $("[data-dm-usage-state]");
    state.hidden = false;
    state.textContent = s("usageLoading");
    var q = "/admin/usage?channel=" + encodeURIComponent(usage.channel) + (usage.week ? "&week=" + encodeURIComponent(usage.week) : "");
    ownerApi("GET", q).then(function (res) {
      if (seq !== usage.seq) return;
      if (!res.ok || !res.data) {
        state.textContent = s("usageFailed");
        return;
      }
      usage.data = res.data;
      usage.week = res.data.week;
      usage.hw = null;
      usage.hpicked = false;
      state.hidden = true;
      renderUsage();
      loadCross();
      loadPrev();
      loadHealth();
    });
  }

  /* The health reports of the chosen week (already in hand) and the weeks before it. Each is
     the same read with &week=: the worker answers one week's health per call. */
  function loadHealth() {
    var seq = usage.seq, weeks = [];
    for (var k = 0; k < HEALTH_WEEKS; k++) weeks.push(weekShift(usage.week, -k));
    Promise.all(weeks.map(function (w, k) {
      if (!k) return Promise.resolve(usage.data.health);
      return ownerApi("GET", "/admin/usage?channel=" + encodeURIComponent(usage.channel) + "&week=" + encodeURIComponent(w))
        .then(function (res) { return res.ok && res.data && res.data.week === w ? res.data.health || [] : null; });
    })).then(function (all) {
      if (seq !== usage.seq) return;
      usage.hw = weeks.map(function (w, k) { return { week: w, rows: all[k], failed: all[k] == null }; });
      if (!usage.hpicked || reportWeeks().indexOf(usage.hweek) < 0) usage.hweek = reportWeeks()[0] || null;
      renderHealthTab();
      renderAgents();               // its shares are of a week's health reports
      paintDash();
    });
  }
  // The weeks in hand that hold at least one report, newest first.
  function reportWeeks() {
    return (usage.hw || []).filter(function (x) { return summarize(x.rows || []).reports; }).map(function (x) { return x.week; });
  }
  function reportRows() {
    var x = (usage.hw || []).filter(function (w) { return w.week === usage.hweek; })[0];
    return x && x.rows ? x.rows : [];
  }

  // ── ISO weeks: "2026-W43" ⇄ its Monday (UTC), and a name a person reads ──
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function weekMonday(w) {
    var m = /^(\d{4})-W(\d{2})$/.exec(w || "");
    if (!m) return null;
    var jan4 = Date.UTC(+m[1], 0, 4), dow = (new Date(jan4).getUTCDay() + 6) % 7;
    return new Date(jan4 - dow * 864e5 + (+m[2] - 1) * 7 * 864e5);
  }
  function isoWeekOf(d) {
    var t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
    t.setUTCDate(t.getUTCDate() - (t.getUTCDay() + 6) % 7 + 3);   // the week's Thursday names its year
    var y = t.getUTCFullYear();
    return y + "-W" + pad2(1 + Math.floor((t - Date.UTC(y, 0, 4)) / 864e5 / 7 + ((new Date(Date.UTC(y, 0, 4)).getUTCDay() + 6) % 7) / 7));
  }
  function weekShift(w, k) {
    var m = weekMonday(w);
    return m ? isoWeekOf(new Date(m.getTime() + k * 7 * 864e5)) : w;
  }
  // "Oct 19 – 25", "Oct 26 – Nov 1"; the year only when it is not this year.
  function weekSpan(w) {
    var a = weekMonday(w);
    if (!a) return w || "";
    var b = new Date(a.getTime() + 6 * 864e5), yr = new Date().getUTCFullYear();
    var o = { month: "short", day: "numeric", timeZone: "UTC" };
    var from = a.toLocaleDateString("en-US", o);
    var to = b.getUTCMonth() === a.getUTCMonth() ? String(b.getUTCDate()) : b.toLocaleDateString("en-US", o);
    return from + " – " + to + (b.getUTCFullYear() !== yr ? ", " + b.getUTCFullYear() : "");
  }
  function weekName(w) {
    return w === isoWeekOf(new Date()) ? s("weekNow", { span: weekSpan(w) }) : weekSpan(w);
  }

  function usageWeeks() {
    var d = usage.data, seen = {};
    if (!d) return [];
    d.weeks.forEach(function (w) { seen[w.week] = 1; });
    d.active.forEach(function (r) { if (r.period.indexOf("-W") > 0) seen[r.period] = 1; });
    if (usage.week) seen[usage.week] = 1;
    return Object.keys(seen).sort().reverse();
  }
  function usageKeys() {
    var seen = {};
    ((usage.data && usage.data.shares) || []).forEach(function (r) { seen[r.key] = 1; });
    [usage.setting, usage.a, usage.b].forEach(function (k) { seen[k] = 1; });
    return Object.keys(seen).sort();
  }
  function usageVersions() {
    var seen = {};
    reportRows().forEach(function (r) { seen[r.v] = 1; });
    if (usage.v) seen[usage.v] = 1;
    return Object.keys(seen).sort(cmpVersionDesc);
  }
  function sumActive(period) {
    return usage.data.active.reduce(function (n, r) { return r.period === period ? n + r.n : n; }, 0);
  }
  function weekReports() {
    var w = usage.data.weeks.filter(function (x) { return x.week === usage.week; })[0];
    return w ? w.n : 0;
  }

  function renderUsage() {
    if (!usage.data) return;
    paintUsagePills();
    paintDash();
    renderDaily();
    renderActivity();
    renderListenTiles();
    renderLibrary();
    renderSyncs();
    renderReach();
    renderAgents();
    renderUses();
    var byV = weekByVersion(), weekTotal = sumActive(usage.week);
    statTable($("[data-dm-usage-versions]"), {
      id: "versions",
      head: [s("usageVersion"), s("usageShare"), s("usageInstallsCol")],
      rows: Object.keys(byV).sort(cmpVersionDesc).map(function (v) { return ["v" + v, shareCell(byV[v], weekTotal), byV[v]]; }),
      foot: s("usageVersionsOf", { n: fmtCount(weekTotal), span: weekName(usage.week) }),
    });
    $("[data-dm-usage-lag]").hidden = !Object.keys(byV).some(function (v) { return cmpVersionDesc(v, USAGE_MOVES_FROM) > 0; });
    renderInstalls(new Date());
    renderFunnel();
    renderInstallsChart();
    renderUpdates();
    renderReleases();
    renderHealthTab();
    renderShares();
    renderRaw();
  }
  function weekByVersion() {
    var byV = {};
    usage.data.active.forEach(function (r) { if (r.period === usage.week) byV[r.v] = (byV[r.v] || 0) + r.n; });
    return byV;
  }

  /* Active installs per UTC day as a stacked area by version: the newest on top, the
     SERIES newest named, the rest summed as Older. A missing day is 0; the empty days
     before the first count are trimmed. Hovering reads one day out. */
  function renderActivity() {
    var days = {}, starts = {}, cohort = {}, by = listenByDay();
    (usage.data.events || []).forEach(function(r) {
      var k = r.metric.split(".");
      if (k[0] === "cohort" && r.period >= dayAgo(90)) {
        var c = cohort[r.period] || (cohort[r.period] = {});
        c[k[1]] = (c[k[1]] || 0) + r.n;
      }
      if (k[0] !== "activity") return;
      var d = days[r.period] || (days[r.period] = {});
      d[k[1]] = (d[k[1]] || 0) + r.n;
      if (r.period >= dayAgo(7) && r.period <= dayAgo(1)) {
        var v = starts[r.v] || (starts[r.v] = {});
        v[k[1]] = (v[k[1]] || 0) + r.n;
      }
    });
    var rows = [];
    for (var i=1; i<=14; i++) {
      var day = dayAgo(i), a = days[day], n = sumActive(day), l = listenStats(by[day]);
      if (a || n || l) rows.push([fmtDay(day), n, l ? l.n + " / " + n : "–", a ? a.reports : "–",
        a ? a.engaged || 0 : "–", a ? a.listening || 0 : "–"]);
    }
    statTable($("#dm-activity"), {id:"activity",head:s("activityCols").split("|"),rows:rows});
    statTable($("#dm-starts"), {id:"starts",head:s("startsCols").split("|"),rows:Object.keys(starts).sort(cmpVersionDesc).map(function(v) {
      return [v].concat(["attempt","started","failed","under1","under5","over5","stall","recovered"].map(function(k){return starts[v][k] || 0;}));
    })});
    statTable($("#dm-retention"), {id:"returns",head:s("returnCols").split("|"),rows:Object.keys(cohort).sort().reverse().filter(function(day){return cohort[day].first;}).map(function(day) {
      var c = cohort[day];
      function share(k,n) { return day >= dayAgo(n) ? "–" : (c[k] || 0) + " · " + pct((c[k] || 0)/c.first); }
      return [fmtDay(day),c.first,share("next",1),share("week",7),share("month",30)];
    })});
  }
  function renderDaily() {
    var host = $("[data-dm-usage-daily]");
    host.textContent = "";
    var days = [], cell = {}, seen = {};
    for (var i = USAGE_DAYS - 1; i >= 0; i--) days.push(dayAgo(i));
    usage.data.active.forEach(function (r) {
      if (r.period.length !== 10 || r.period < days[0]) return;     // a day row, in the window
      var c = cell[r.period] = cell[r.period] || {};
      c[r.v] = (c[r.v] || 0) + r.n;
      seen[r.v] = 1;
    });
    while (days.length > 2 && !cell[days[0]]) days.shift();
    var vs = Object.keys(seen).sort(cmpVersionDesc);
    var series = vs.slice(0, SERIES).map(function (v, k) {
      return { label: "v" + v, cls: "dm-ser-" + k, get: function (d) { return (cell[d] || {})[v] || 0; } };
    });
    if (vs.length > SERIES) {
      var rest = vs.slice(SERIES);
      series.push({ label: s("dashOlder"), cls: "dm-ser-" + SERIES, get: function (d) {
        return rest.reduce(function (n, v) { return n + ((cell[d] || {})[v] || 0); }, 0);
      } });
    }
    var totals = days.map(function (d) { return series.reduce(function (n, se) { return n + se.get(d); }, 0); });
    var max = Math.max.apply(null, totals);
    if (!max) { host.appendChild(el("p", "dm-empty", s("usageNone"))); return; }

    var W = 600, H = 160, step = W / (days.length - 1);
    var x = function (k) { return (k * step).toFixed(1); };
    var y = function (n) { return (H - (n / max) * (H - 4)).toFixed(1); };
    var svg = svgEl("svg", { viewBox: "0 0 " + W + " " + H, preserveAspectRatio: "none", "class": "dm-usage__svg dm-dash__area", role: "img", "aria-label": s("usageDaily") });
    var base = days.map(function () { return 0; });
    series.slice().reverse().forEach(function (se) {             // Older at the bottom
      var top = days.map(function (d, k) { return base[k] + se.get(d); });
      var up = top.map(function (n, k) { return x(k) + "," + y(n); });
      var down = base.map(function (n, k) { return x(k) + "," + y(n); }).reverse();
      svgEl("polygon", { points: up.concat(down).join(" "), "class": "dm-dash__band " + se.cls }, svg);
      base = top;
    });
    svgEl("polyline", { points: totals.map(function (n, k) { return x(k) + "," + y(n); }).join(" "), "class": "dm-usage__line", "vector-effect": "non-scaling-stroke" }, svg);
    var cross = svgEl("line", { x1: 0, x2: 0, y1: 0, y2: H, "class": "dm-dash__cross", "vector-effect": "non-scaling-stroke" }, svg);
    cross.style.display = "none";

    var plot = el("div", "dm-dash__plot");
    plot.appendChild(svg);
    var tip = el("div", "dm-dash__tip");
    tip.hidden = true;
    plot.appendChild(tip);
    svg.addEventListener("pointermove", function (e) {
      var r = svg.getBoundingClientRect();
      var k = Math.max(0, Math.min(days.length - 1, Math.round((e.clientX - r.left) / r.width * (days.length - 1))));
      cross.setAttribute("x1", x(k));
      cross.setAttribute("x2", x(k));
      cross.style.display = "";
      tip.textContent = "";
      tip.appendChild(el("strong", null, fmtDay(days[k])));
      series.forEach(function (se) { tip.appendChild(tipRow(se.label, se.cls, se.get(days[k]))); });
      tip.appendChild(tipRow(s("dashTotal"), null, totals[k]));
      tip.hidden = false;
      tip.style.insetInlineStart = (k / (days.length - 1) * r.width).toFixed(0) + "px";
      tip.classList.toggle("is-flip", k > (days.length - 1) / 2);
    });
    svg.addEventListener("pointerleave", function () { tip.hidden = true; cross.style.display = "none"; });
    host.appendChild(plot);
    host.appendChild(legend(series));
    host.appendChild(el("p", "dm-hint", s("usageDailyAxis", { from: fmtDay(days[0]), to: fmtDay(days[days.length - 1]), max: fmtCount(max) })));
  }

  /* Minutes listened (DeetsMusic USAGE-COUNTS.md §17), the Stats tab. The worker sends `listen`:
     one line per (day, version, minutes) with how many rows hold it. A row is filed under the
     last day its install sent a count, so a day fills in over the days after it: today is never
     there, and yesterday is still filling. So the tiles read the 7 days that end the day before
     yesterday (LISTEN_LAST days ago), against the 7 before them. */
  var LISTEN_LAST = 2;          // a day this close to today is still filling in (marked, not held back)
  /* { day: [[minutes, n], …] }, one version only when `v` is given. */
  function listenByDay(v) {
    var by = {};
    (usage.data.listen || []).forEach(function (r) {
      if (v && r.v !== v) return;
      (by[r.day] = by[r.day] || []).push([r.minutes, r.n]);
    });
    return by;
  }
  /* The count, average, median and the rows at 0 of [[minutes, n], …]; null when empty. */
  var listenStats = DeetsFlags.listenStats;
  /* The rows of the days `from` to `to` days ago, merged into one list. */
  function listenSpan(by, from, to) {
    var list = [];
    for (var i = to; i >= from; i--) if (by[dayAgo(i)]) list = list.concat(by[dayAgo(i)]);
    return list;
  }
  /* Four tiles in one row: the week's total minutes with its change, the average, the median,
     the share at 0. Each foot is that measure per day over the last 30 days. */
  /* The 7 days that end on the newest day received (his call, 2026-11-03: no wait): their stats,
     the 7 before, a 30-day spark per measure, and the span's words. Null with no minutes yet.
     The Features tab's tiles and the overview's Features card both read it. */
  function listenWeek() {
    var by = listenByDay(), newest = Object.keys(by).sort().pop();
    if (!newest) return null;
    var last = Math.max(1, Math.round((Date.parse(dayAgo(0)) - Date.parse(newest)) / 864e5));
    var st = listenStats(listenSpan(by, last, last + 6));
    if (!st) return null;
    var daily = [];
    for (var k = last + 29; k >= last; k--) daily.push(by[dayAgo(k)] ? listenStats(by[dayAgo(k)]) : null);
    while (daily.length > 2 && !daily[0]) daily.shift();      // no slope up from before the first count
    return {
      st: st,
      before: listenStats(listenSpan(by, last + 7, last + 13)),
      spark: function (pick) { return daily.map(function (d) { return d ? pick(d) : 0; }); },
      span: s("usageListenSpan", { from: fmtDay(dayAgo(last + 6)), to: fmtDay(dayAgo(last)) }) +
        (last < LISTEN_LAST ? " · " + s("rawFilling") : ""),
    };
  }
  /* This ISO week's feature reach: the installs that sent use counts, and per "use." name in
     strings.js its installs, most first. The overview's Features card reads it; the Feature
     reach table (renderReach) reads the week and the month the same way. */
  function activityCoverage(week,month) {
    var spans = {week:false,month:false,seven:false}, lo=dayAgo(7), hi=dayAgo(1);
    (usage.data.events || []).forEach(function(r) {
      if (r.metric !== "activity.reports" || !r.n) return;
      if (isoWeekOf(new Date(r.period+"T00:00:00Z")) === week) spans.week=true;
      if (r.period.slice(0,7) === month) spans.month=true;
      if (r.period >= lo && r.period <= hi) spans.seven=true;
    });
    return spans;
  }
  function addedCounter(n) {
    return ["sound.changed","appearance.open","appearance.saved","compass.run"].indexOf(n)>=0;
  }
  function reachWeek() {
    var week = isoWeekOf(new Date()), by = {};
    var measured=activityCoverage(week).week;
    (usage.data.reach || []).forEach(function (r) { if (r.period === week) by[r.metric] = (by[r.metric] || 0) + r.n; });
    var rows = Object.keys(S).filter(function (k) { return k.indexOf("use.") === 0 && k.indexOf("use.later.") !== 0; })
      .map(function (k) { return { name: k.slice(4), n: by["reach." + k.slice(4)] || 0 }; })
      .filter(function(r){return measured || r.n || !addedCounter(r.name);})
      .sort(function (a, b) { return b.n - a.n; });
    return { reports: by["reach.reports"] || 0, rows: rows };
  }
  function renderListenTiles() {
    var host = $("[data-dm-usage-listen]");
    host.textContent = "";
    var L = listenWeek();
    if (!L) { host.appendChild(el("p", "dm-empty", s("usageNone"))); return; }
    var st = L.st, before = L.before, spark = L.spark, span = L.span;
    var cap = s("tileCapDays", { n: 30 });
    tile(host, s("tileListenSum"), fmtCount(st.sum), {
      sub: span,
      delta: before && before.sum ? arrow(st.sum / before.sum - 1) + s("tileVsBefore", { pct: pct(Math.abs(st.sum / before.sum - 1)) }) : null,
      spark: spark(function (d) { return d.sum; }), sparkCap: cap,
    });
    tile(host, s("tileListenMean"), fmtCount(Math.round(st.mean)), {
      sub: s("tileListenPer"), spark: spark(function (d) { return d.mean; }), sparkCap: cap,
    });
    tile(host, s("tileListenMedian"), fmtCount(Math.round(st.median)), {
      sub: s("tileListenPer"), spark: spark(function (d) { return d.median; }), sparkCap: cap,
    });
    tile(host, s("tileListenZero"), pct(st.zero / st.n), {
      sub: s("tileListenZeroSub", { n: fmtCount(st.zero), of: fmtCount(st.n) }),
      spark: spark(function (d) { return d.zero / d.n; }), sparkCap: cap,
    });
  }

  /* Library size (DeetsMusic USAGE-COUNTS.md §19), the Stats tab. Each count is one install's
     songs, rounded up to 100 by the app. The worker sends `libraries`: per (week, version, songs)
     the installs from the weekly health reports; and `events` holds `update.library` per (day,
     version, songs) from the first start on a version. One install is in both, and in every
     week, so the page never adds weeks or the two together: the tiles read one week (the newest,
     which fills in during the week after it), and the table reads the versions. */
  var LIBRARY_WEEKS = 12;
  var LIBRARY_BINS = [0, 1000, 2500, 5000, 10000, 25000];   // a bar's highest count; the last is "more"
  /* The installs, median, 90th percentile and largest of [[songs, n], …]; null when empty. */
  function libraryStats(list) {
    var n = list.reduce(function (a, p) { return a + p[1]; }, 0);
    if (!n) return null;
    var sorted = list.slice().sort(function (a, b) { return a[0] - b[0]; });
    var at = function (k) {                                    // the k-th install's songs, 0-based
      for (var i = 0, seen = 0; i < sorted.length; i++) { seen += sorted[i][1]; if (k < seen) return sorted[i][0]; }
      return sorted[sorted.length - 1][0];
    };
    return {
      n: n,
      median: (at(Math.floor((n - 1) / 2)) + at(Math.ceil((n - 1) / 2))) / 2,
      p90: at(Math.ceil(0.9 * n) - 1),
      max: sorted[sorted.length - 1][0],
    };
  }
  /* { week: [[songs, n], …] } from the health reports, all versions together. */
  function libraryByWeek() {
    var by = {};
    (usage.data.libraries || []).forEach(function (r) {
      (by[r.week] = by[r.week] || []).push([+r.songs, r.n]);
    });
    return by;
  }
  function renderLibrary() {
    var host = $("[data-dm-usage-library]"), bars = $("[data-dm-usage-library-bars]"), table = $("[data-dm-usage-library-versions]");
    host.textContent = "";
    table.textContent = "";
    // The installs that started each version, from their first start on it.
    var byV = {};
    (usage.data.events || []).forEach(function (r) {
      if (r.metric === "update.library") (byV[r.v] = byV[r.v] || []).push([+r.bucket, r.n]);
    });
    var vs = Object.keys(byV).sort(cmpVersionDesc).slice(0, SERIES + 1);
    var by = libraryByWeek(), weeks = Object.keys(by).sort().slice(-LIBRARY_WEEKS);
    var week = weeks[weeks.length - 1], list = week && by[week], first = s("usageLibraryWeek", { week: weekSpan(week) });
    // No health week yet (his call, 2026-11-03: no weekly gate): the newest version's first
    // starts, each install once, so the tiles show what has come in.
    if (!list && vs.length) { weeks = []; list = byV[vs[0]]; first = s("usageLibraryFirst", { v: vs[0] }); }
    var st = list && libraryStats(list);
    if (!st) {
      host.appendChild(el("p", "dm-empty", s("usageNone")));
      bars.textContent = "";
    } else {
      var before = weeks.length > 1 ? libraryStats(by[weeks[weeks.length - 2]]) : null;
      var trend = weeks.map(function (w) { return libraryStats(by[w]); });
      var spark = function (pick) { return trend.map(function (t) { return t ? pick(t) : 0; }); };
      var cap = s("tileCapWeeks", { n: weeks.length });
      tile(host, s("tileLibraryInstalls"), fmtCount(st.n), { sub: first, spark: spark(function (t) { return t.n; }), sparkCap: cap });
      tile(host, s("tileLibraryMedian"), fmtCount(st.median), {
        sub: s("tileLibrarySongs"),
        delta: before && before.median ? arrow(st.median / before.median - 1) + s("tileVsBefore", { pct: pct(Math.abs(st.median / before.median - 1)) }) : null,
        spark: spark(function (t) { return t.median; }), sparkCap: cap,
      });
      tile(host, s("tileLibraryP90"), fmtCount(st.p90), { sub: s("tileLibraryP90Sub"), spark: spark(function (t) { return t.p90; }), sparkCap: cap });
      tile(host, s("tileLibraryMax"), fmtCount(st.max), { sub: s("tileLibrarySongs"), spark: spark(function (t) { return t.max; }), sparkCap: cap });
      // The spread of that week, in bars grouped here (the counts stay at 100 songs).
      var counts = LIBRARY_BINS.concat([Infinity]).map(function () { return 0; });
      list.forEach(function (p) {
        var k = 0;
        while (k < LIBRARY_BINS.length && p[0] > LIBRARY_BINS[k]) k++;
        counts[k] += p[1];
      });
      renderBars(bars, counts.map(function (c, k) {
        var lo = k ? LIBRARY_BINS[k - 1] + 1 : 0, hi = LIBRARY_BINS[k];
        var label = k === 0 ? "0" : hi == null ? s("usageLibraryOver", { n: fmtCount(lo - 1) }) : fmtCount(lo) + "–" + fmtCount(hi);
        return [label, c];
      }), st.n);
    }
    // The table: the newest first.
    statTable(table, {
      id: "libraryVersions",
      head: [s("usageLibraryVersion"), s("tileLibraryInstalls"), s("tileLibraryMedian"), s("tileLibraryP90"), s("tileLibraryMax")],
      rows: vs.map(function (v) {
        var t = libraryStats(byV[v]);
        return ["v" + v, t.n, t.median, t.p90, t.max];
      }),
    });
  }

  /* Library sync speed (DeetsMusic USAGE-COUNTS.md §20), the Stats tab, under the library size.
     The worker sends `syncs`: per (week, version, metric, bucket) from the weekly health reports.
     `sync.<kind>.ms` holds each install's average time that week (its bucket, in ms), `sync.<kind>`
     its count as a range, `sync.per1k` its full syncs' time per 1,000 songs. Kinds: full, quick,
     and fallback (a quick sync that could not account for Apple's count, then a full one). Four
     tiles for the newest week, each the median across installs, with a spark of the weeks. */
  function syncByWeek(metric) {
    var by = {};
    (usage.data.syncs || []).forEach(function (r) {
      if (r.metric === metric) (by[r.week] = by[r.week] || []).push([+r.bucket, r.n]);
    });
    return by;
  }
  function fmtSec(ms) { return s("usageSyncSec", { s: (ms / 1000).toFixed(1) }); }
  function renderSyncs() {
    var host = $("[data-dm-usage-sync]");
    host.textContent = "";
    var full = syncByWeek("sync.full.ms"), quick = syncByWeek("sync.quick.ms"), per1k = syncByWeek("sync.per1k");
    var fell = syncByWeek("sync.fallback");
    var weeks = Object.keys(full).concat(Object.keys(quick)).filter(function (w, k, a) { return a.indexOf(w) === k; }).sort().slice(-LIBRARY_WEEKS);
    var week = weeks[weeks.length - 1];
    if (!week) { host.appendChild(el("p", "dm-empty", s("usageNone"))); return; }
    var cap = s("tileCapWeeks", { n: weeks.length });
    var median = function (by, w) { var t = by[w] && libraryStats(by[w]); return t ? t.median : 0; };
    var installs = function (by, w) { return (by[w] || []).reduce(function (n, p) { return n + p[1]; }, 0); };
    var kind = function (label, by) {
      var st = by[week] && libraryStats(by[week]);
      tile(host, label, st ? fmtSec(st.median) : "–", {
        sub: s("tileSyncInstalls", { n: fmtCount(st ? st.n : 0) }),
        spark: weeks.map(function (w) { return median(by, w); }), sparkCap: cap,
      });
    };
    kind(s("tileSyncFull"), full);
    kind(s("tileSyncQuick"), quick);
    var p = per1k[week] && libraryStats(per1k[week]);
    tile(host, s("tileSyncPer1k"), p ? fmtSec(p.median) : "–", {
      sub: s("tileSyncPer1kSub"), spark: weeks.map(function (w) { return median(per1k, w); }), sparkCap: cap,
    });
    tile(host, s("tileSyncFell"), fmtCount(installs(fell, week)), {
      sub: s("tileSyncFellSub", { n: fmtCount(installs(quick, week)) }),
      spark: weeks.map(function (w) { return installs(fell, w); }), sparkCap: cap,
    });
  }

  /* Feature use (DeetsMusic USAGE-COUNTS.md §18). The worker sends `uses`: day counters per
     (day, version, metric, bucket). A metric's ranges count the installs that used it; its "sum"
     bucket is the times; `use.reports` counts the installs that sent that day's counts. Like
     the minutes, a day fills in over the days after it. One table: the last 7 whole days. */
  function renderUses() {
    var host = $("[data-dm-usage-uses]");
    host.textContent = "";
    var lo = dayAgo(7), hi = dayAgo(1), reports = 0, by = {};
    (usage.data.uses || []).forEach(function (r) {
      if (r.day < lo || r.day > hi) return;
      if (r.metric === "use.reports") { reports += r.n; return; }
      var u = (by[r.metric] = by[r.metric] || { installs: 0, total: 0 });
      if (r.bucket === "sum") u.total += r.n;
      else u.installs += r.n;
    });
    statTable(host, {
      id: "uses",
      head: [s("usageUsesName"), s("usageUsesShare"), s("usageUsesInstalls"), s("usageUsesTotal")],
      rows: !reports ? [] : Object.keys(by).sort(function (a, b) { return by[b].installs - by[a].installs; }).map(function (m) {
        var u = by[m];
        return [s(m), shareCell(u.installs, reports), u.installs, u.total];
      }),
      foot: s("usageUsesReports", { n: fmtCount(reports) }),
    });
  }

  /* Feature reach (DeetsMusic USAGE-COUNTS.md §21). The worker sends `reach`: per (period,
     version, metric) the installs whose first use of a feature in that ISO week or month it
     was; `reach.reports` the installs that sent uses in the period. One row per "use." label in
     strings.js, 0 included, so a feature nobody used shows. The week and month are the current
     ones (a week fills in as it goes); the times are the last 7 days of `uses`. Sorted by the
     week's share, then the month's. */
  function renderReach() {
    var host = $("[data-dm-usage-reach]");
    host.textContent = "";
    var now = new Date(), week = isoWeekOf(now), month = usageDay(now).slice(0, 7), wk = {}, mo = {};
    (usage.data.reach || []).forEach(function (r) {
      var into = r.period === week ? wk : r.period === month ? mo : null;
      if (into) into[r.metric] = (into[r.metric] || 0) + r.n;
    });
    var times = {}, lo = dayAgo(7), hi = dayAgo(1);
    (usage.data.uses || []).forEach(function (r) {
      if (r.day >= lo && r.day <= hi && r.bucket === "sum") times[r.metric] = (times[r.metric] || 0) + r.n;
    });
    var wr = wk["reach.reports"] || 0, mr = mo["reach.reports"] || 0;
    var coverage=activityCoverage(week,month);
    var names = Object.keys(S).filter(function (k) { return k.indexOf("use.") === 0 && k.indexOf("use.later.") !== 0; }).map(function (k) { return k.slice(4); });
    var rows = names.map(function (n) {
      var w = wk["reach." + n] || 0, m = mo["reach." + n] || 0;
      return { n: n, w: w, m: m, ws: wr ? w / wr : 0, ms: mr ? m / mr : 0, t: times["use." + n] || 0 };
    }).sort(function (a, b) { return b.ws - a.ws || b.ms - a.ms; });
    // A share and its installs side by side, the week then the month.
    statTable(host, {
      id: "reach",
      head: [s("usageReachName"), s("usageReachWeek"), s("usageReachInstalls"), s("usageReachMonth"), s("usageReachInstalls"), s("usageReachTimes"), s("repeatCol")],
      rows: !wr && !mr ? [] : rows.map(function (r) {
        var added=addedCounter(r.n), repeat=wk["repeat."+r.n] || 0;
        var w=wr && (!added || coverage.week || r.w), m=mr && (!added || coverage.month || r.m);
        return [s("use." + r.n), w ? {share:r.ws} : "–", w ? r.w : "–", m ? {share:r.ms} : "–", m ? r.m : "–",
          !added || coverage.seven || r.t ? r.t : "–", coverage.week || repeat ? repeat : "–"];
      }),
      foot: s("usageReachOf", { n: fmtCount(wr), m: fmtCount(mr) }),
    });
  }
  /* The AI-app and terminal routes (§21): the newest week's installs per route, from `agents`
     (one health report per install per week, so each range row is installs). */
  function renderAgents() {
    var host = $("[data-dm-usage-agents]");
    host.textContent = "";
    var rows = usage.data.agents || [];
    var week = rows.reduce(function (w, r) { return r.week > w ? r.week : w; }, "");
    var by = {};
    rows.forEach(function (r) { if (r.week === week) by[r.metric] = (by[r.metric] || 0) + r.n; });
    var keys = Object.keys(by).sort(function (a, b) { return by[b] - by[a]; });
    // The share is of that week's health reports, one per install, when the Health read has it.
    var hw = (usage.hw || []).filter(function (x) { return x.week === week; })[0];
    var reports = hw && hw.rows ? summarize(hw.rows).reports : 0;   // a failed week's rows are null
    statTable(host, {
      id: "agents",
      head: reports ? [s("usageAgentsRoute"), s("usageAgentsShare"), s("usageAgentsInstalls")] : [s("usageAgentsRoute"), s("usageAgentsInstalls")],
      rows: keys.map(function (k) { return reports ? [k.slice(6), shareCell(by[k], reports), by[k]] : [k.slice(6), by[k]]; }),
      foot: keys.length ? s(reports ? "usageAgentsOf" : "usageAgentsWeek", { span: weekSpan(week), n: fmtCount(reports) }) : null,
    });
  }

  /* Bars on the Status strip's track: one row per value, its count and share. */
  function renderBars(host, rows, total) {
    host.textContent = "";
    if (!rows.length) { host.appendChild(el("p", "dm-empty", s("usageNone"))); return; }
    rows.forEach(function (r) {
      var row = el("div", "dm-usage__bar");
      row.appendChild(el("span", "dm-usage__label", r[0] == null ? "–" : String(r[0])));
      var track = el("span", "dm-usage__track");
      var fill = el("span", "dm-usage__fill");
      fill.style.inlineSize = (total ? Math.max(0.5, (r[1] / total) * 100) : 0).toFixed(1) + "%";
      track.appendChild(fill);
      row.appendChild(track);
      row.appendChild(el("span", "dm-usage__count", fmtCount(r[1]) + (total ? " · " + Math.round((r[1] / total) * 100) + "%" : "")));
      host.appendChild(row);
    });
  }

  /* The one table. A row is an array of cells: the first is the row's name; a number is a count
     (grouped, and grey at 0); a string is shown as it is; `{ share, text }` is a share bar, the
     fill `share` (0–1) of its track with `text` beside it (the percent when left out);
     `{ text, sort }` is text that sorts by `sort` (a day by its time). Every other tab calls it
     with plain rows, as before. */
  function usageTable(head, rows) {
    var t = el("table", "dm-usage__grid");
    var tr = el("tr");
    head.forEach(function (h) { tr.appendChild(el("th", null, h)); });
    var thead = el("thead");
    thead.appendChild(tr);
    t.appendChild(thead);
    var tb = el("tbody");
    rows.forEach(function (r) {
      var row = el("tr");
      r.forEach(function (c, i) {
        var obj = c && typeof c === "object", bar = obj && "share" in c;
        var cell = el(i ? "td" : "th", null, bar ? null : obj ? c.text : typeof c === "number" ? fmtCount(c) : c);
        if (!i) cell.setAttribute("scope", "row");
        if (typeof c === "number" && !c) cell.className = "is-zero";
        if (bar) {
          cell.className = "dm-usage__barcell" + (c.share ? "" : " is-zero");
          var track = el("span", "dm-usage__track");
          var fill = el("span", "dm-usage__fill");
          fill.style.inlineSize = (c.share ? Math.max(0.5, Math.min(1, c.share) * 100) : 0).toFixed(1) + "%";
          track.appendChild(fill);
          var wrapBar = el("span", "dm-usage__barwrap");
          wrapBar.appendChild(track);
          wrapBar.appendChild(el("span", "dm-usage__count", c.text != null ? c.text : pct(c.share)));
          cell.appendChild(wrapBar);
        }
        row.appendChild(cell);
      });
      tb.appendChild(row);
    });
    t.appendChild(tb);
    return t;
  }
  function shareCell(n, of) { return { share: of ? n / of : 0 }; }

  /* Growth's, Features' and the Inbox's tables (his ask, 2026-12-07: "standardize the components
     we're using for tables"): usageTable in one frame. It clears `host`; no rows read "No counts
     yet"; `o.foot` is the hint line under it (what the shares are of). A click on a heading sorts
     by that column, the second click the other way; the choice is kept per table (`o.id`) for the
     page's life, so a repaint keeps it. Text sorts A→Z first; numbers, shares and days high
     (newest) first. */
  var tableSort = {};
  function cellKey(c) {
    if (c && typeof c === "object") return "share" in c ? c.share || 0 : c.sort;
    return c;
  }
  function statTable(host, o) {
    host.textContent = "";
    if (!o.rows.length) { host.appendChild(el("p", "dm-empty", s("usageNone"))); return; }
    var by = tableSort[o.id], rows = o.rows.slice();
    if (by) {
      rows.sort(function (a, b) {
        var x = cellKey(a[by.col]), y = cellKey(b[by.col]);
        var d = typeof x === "number" && typeof y === "number" ? y - x : String(x).localeCompare(String(y), "en", { numeric: true });
        return by.flip ? -d : d;
      });
    }
    var wrap = el("div", "dm-usage__table");
    var t = usageTable(o.head, rows);
    t.classList.add("dm-usage__grid--stat");
    $all("thead th", t).forEach(function (th, i) {
      var label = th.textContent;
      th.textContent = "";
      var b = el("button", "dm-usage__sort", label);
      b.type = "button";
      if (by && by.col === i) {
        var up = (typeof cellKey(rows[0][i]) === "number") === by.flip;   // text A→Z first, numbers high first
        th.setAttribute("aria-sort", up ? "ascending" : "descending");
        b.appendChild(el("span", "dm-usage__sortmark", up ? " ▲" : " ▼"));
      }
      b.addEventListener("click", function () {
        var cur = tableSort[o.id];
        tableSort[o.id] = { col: i, flip: !!(cur && cur.col === i && !cur.flip) };
        statTable(host, o);
        var again = $all(".dm-usage__sort", host)[i];
        if (again) again.focus();
      });
      th.appendChild(b);
    });
    wrap.appendChild(t);
    host.appendChild(wrap);
    if (o.foot) host.appendChild(el("p", "dm-hint", o.foot));
  }

  /* ── Every stream as it arrives (his call, 2026-11-03: "add all data we receive", "clean, neat
     and organized"). One shape for each: what is in hand on one line, columns per day or week
     (stacked by version, or by name), and every line in a closed table. Nothing is held back:
     a period still filling in shows in a lighter shade, its label says so. */
  var RAW_DAYS = 90, RAW_WEEKS = 26;
  function periodName(p) {
    if (!p) return "–";
    if (p.length === 10) return fmtDay(p);
    if (p.indexOf("-W") > 0) return weekSpan(p);
    if (p.length === 7) return monthLabel(p);
    return p;
  }
  // Every day or week from the first to the last in `ps`, at most the newest `cap`.
  function rawSpan(kind, ps) {
    var sorted = ps.slice().sort(), out = [], a = sorted[0], b = sorted[sorted.length - 1];
    if (kind === "day") {
      for (var t = Date.parse(a); t <= Date.parse(b); t += 864e5) out.push(usageDay(new Date(t)));
      return out.slice(-RAW_DAYS);
    }
    for (var w = a, k = 0; w <= b && k < 520; w = weekShift(w, 1), k++) out.push(w);
    return out.slice(-RAW_WEEKS);
  }
  /* o: { title, what, rows, kind ("day" | "week" | null: a table only), period(r), value(r) (a
     number for the columns, or null), stack(r), byVersion, filling(p), head, cells(r), note } */
  function rawBlock(host, o) {
    var box = el("div", "dm-raw");
    box.appendChild(el("h4", "dm-raw__title", o.title));
    var rows = o.rows || [];
    if (!rows.length) { box.appendChild(el("p", "dm-empty", s("rawNone"))); host.appendChild(box); return; }
    var kindOf = function (p) { return p.length === 10 ? "day" : p.indexOf("-W") > 0 ? "week" : p.length === 7 ? "month" : ""; };
    // The span line reads the charted kind only, so days and weeks are never one range.
    var ps = rows.map(o.period || function () { return ""; }).filter(function (p) { return p && (!o.kind || kindOf(p) === o.kind); }).sort();
    box.appendChild(el("p", "dm-hint", ps.length
      ? s("rawMeta", { n: fmtCount(rows.length), from: periodName(ps[0]), to: periodName(ps[ps.length - 1]) })
      : s("rawMetaLines", { n: fmtCount(rows.length) })));
    if (o.note) box.appendChild(el("p", "dm-hint", o.note));
    if (o.kind) {
      var charted = rows.filter(function (r) { return o.value(r) != null && kindOf(o.period(r)) === o.kind; });
      if (charted.length) {
        var labels = rawSpan(o.kind, charted.map(o.period)), at = {}, cell = {}, tot = {};
        labels.forEach(function (p, k) { at[p] = k; });
        charted.forEach(function (r) {
          var k = at[o.period(r)];
          if (k == null) return;
          var key = o.stack ? o.stack(r) : "";
          (cell[key] = cell[key] || labels.map(function () { return 0; }))[k] += o.value(r);
          tot[key] = (tot[key] || 0) + o.value(r);
        });
        var keys = Object.keys(cell).sort(o.byVersion ? cmpVersionDesc : function (a, b) { return tot[b] - tot[a] || (a < b ? -1 : 1); });
        var series = keys.slice(0, SERIES).map(function (key, k) {
          return { label: !o.stack ? o.title : o.byVersion ? "v" + key : key || "–", cls: "dm-ser-" + k, values: cell[key] };
        });
        if (keys.length > SERIES) series.push({ label: s("dashOlder"), cls: "dm-ser-" + SERIES, values: labels.map(function (p, k) {
          return keys.slice(SERIES).reduce(function (n, key) { return n + cell[key][k]; }, 0);
        }) });
        var faint = labels.map(function (p) { return !!(o.filling && o.filling(p)); });
        var chart = el("div", "dm-usage__chart");
        columns(chart, labels.map(function (p, k) { return periodName(p) + (faint[k] ? " · " + s("rawFilling") : ""); }), series, null, o.title, faint);
        box.appendChild(chart);
        if (o.what) box.appendChild(el("p", "dm-hint", o.what));
      }
    }
    var det = el("details", "dm-dash__table");
    det.appendChild(el("summary", null, s("rawRows", { n: fmtCount(rows.length) })));
    var wrap = el("div", "dm-usage__table");
    var sorted = rows.slice().sort(function (a, b) {
      var pa = o.period ? o.period(a) : "", pb = o.period ? o.period(b) : "";
      return pa < pb ? 1 : pa > pb ? -1 : 0;
    });
    wrap.appendChild(usageTable(o.head, sorted.map(o.cells)));
    det.appendChild(wrap);
    box.appendChild(det);
    host.appendChild(box);
  }
  function bucketName(b) { return b == null || b === "" ? "–" : String(b); }
  // A day counter is filling in on today; a day filed by the next open, on yesterday too; a
  // weekly report, during its own week and the week after it.
  function fillToday(p) { return p === dayAgo(0); }
  function fillNext(p) { return p >= dayAgo(1); }
  function fillWeek(p) { return p >= weekShift(isoWeekOf(new Date()), -1); }
  function renderRaw() {
    var d = usage.data, v = function (r) { return "v" + r.v; };
    var day = function (r) { return r.day; }, wk = function (r) { return r.week; }, per = function (r) { return r.period; };
    var n = function (r) { return r.n; };
    var put = function (sel) { var h = $(sel); h.textContent = ""; return h; };

    rawBlock(put("[data-dm-raw-listen]"), {
      title: s("rawListen"), what: s("rawWhatMinutes"), rows: d.listen, kind: "day", period: day,
      value: function (r) { return r.minutes * r.n; }, stack: function (r) { return r.v; }, byVersion: true, filling: fillNext,
      head: [s("rawDay"), s("rawVersion"), s("rawMinutes"), s("rawInstalls")],
      cells: function (r) { return [fmtDay(r.day), v(r), r.minutes, r.n]; },
    });
    rawBlock(put("[data-dm-raw-library]"), {
      title: s("rawLibraryWeek"), what: s("rawWhatInstalls"), rows: d.libraries, kind: "week", period: wk,
      value: n, stack: function (r) { return r.v; }, byVersion: true, filling: fillWeek,
      head: [s("rawWeek"), s("rawVersion"), s("rawSongs"), s("rawInstalls")],
      cells: function (r) { return [weekSpan(r.week), v(r), +r.songs, r.n]; },
    });
    rawBlock(put("[data-dm-raw-moved]"), {
      title: s("rawLibraryMoved"), what: s("rawWhatInstalls"), kind: "day", period: per,
      rows: (d.events || []).filter(function (r) { return r.metric === "update.library"; }),
      value: n, stack: function (r) { return r.v; }, byVersion: true, filling: fillToday,
      head: [s("rawDay"), s("rawVersion"), s("rawSongs"), s("rawInstalls")],
      cells: function (r) { return [fmtDay(r.period), v(r), +r.bucket, r.n]; },
    });
    rawBlock(put("[data-dm-raw-sync]"), {
      title: s("rawSync"), what: s("rawWhatByName"), rows: d.syncs, kind: "week", period: wk,
      value: function (r) { return /\.ms$/.test(r.metric) ? r.n : null; }, stack: function (r) { return r.metric; }, filling: fillWeek,
      head: [s("rawWeek"), s("rawVersion"), s("rawMetric"), s("rawBucket"), s("rawInstalls")],
      cells: function (r) { return [weekSpan(r.week), v(r), r.metric, bucketName(r.bucket), r.n]; },
    });

    var all = put("[data-dm-raw-all]");
    rawBlock(all, {
      title: s("rawActive"), what: s("rawWhatInstalls"), rows: d.active, kind: "day", period: per,
      value: n, stack: function (r) { return r.v; }, byVersion: true, filling: fillToday,
      head: [s("rawPeriod"), s("rawVersion"), s("rawInstalls")],
      cells: function (r) { return [periodName(r.period), v(r), r.n]; },
    });
    rawBlock(all, {
      title: s("rawEvents"), what: s("rawWhatByName"), rows: (d.events || []).filter(function(r) { return !/^(activity|cohort)\./.test(r.metric); }), kind: "day", period: per,
      value: n, stack: function (r) { return r.metric; }, filling: fillToday,
      head: [s("rawDay"), s("rawVersion"), s("rawMetric"), s("rawBucket"), s("rawCount")],
      cells: function (r) { return [fmtDay(r.period), v(r), r.metric, bucketName(r.bucket), r.n]; },
    });
    rawBlock(all, {
      title: s("rawUses"), what: s("rawWhatReports"), rows: d.uses, kind: "day", period: day,
      value: function (r) { return r.metric === "use.reports" ? r.n : null; }, stack: function (r) { return r.v; }, byVersion: true, filling: fillNext,
      head: [s("rawDay"), s("rawVersion"), s("rawName"), s("rawBucket"), s("rawCount")],
      cells: function (r) { return [fmtDay(r.day), v(r), r.metric, bucketName(r.bucket), r.n]; },
    });
    rawBlock(all, {
      title: s("rawReach"), what: s("rawWhatReports"), rows: d.reach, kind: "week", period: per,
      value: function (r) { return r.metric === "reach.reports" ? r.n : null; }, stack: function (r) { return r.v; }, byVersion: true, filling: fillWeek,
      head: [s("rawPeriod"), s("rawVersion"), s("rawName"), s("rawInstalls")],
      cells: function (r) { return [periodName(r.period), v(r), r.metric, r.n]; },
    });
    rawBlock(all, {
      title: s("rawAgents"), what: s("rawWhatByName"), rows: d.agents, kind: "week", period: wk,
      value: n, stack: function (r) { return r.metric; }, filling: fillWeek,
      head: [s("rawWeek"), s("rawVersion"), s("rawRoute"), s("rawBucket"), s("rawInstalls")],
      cells: function (r) { return [weekSpan(r.week), v(r), r.metric, bucketName(r.bucket), r.n]; },
    });
    rawBlock(all, {
      title: s("rawWeeks"), what: s("rawWhatWeekly"), rows: d.weeks, kind: "week", period: wk,
      value: n, filling: fillWeek,
      head: [s("rawWeek"), s("rawReports")],
      cells: function (r) { return [weekSpan(r.week), r.n]; },
    });
    rawBlock(all, {
      title: s("rawShares", { week: weekSpan(d.week) }), note: s("rawChosenWeek"), rows: d.shares,
      head: [s("rawSetting"), s("rawValue"), s("rawInstalls")],
      cells: function (r) { return [r.key, r.value == null ? "–" : String(r.value), r.n]; },
    });
    rawBlock(all, {
      title: s("rawHealth", { week: weekSpan(d.week) }), note: s("rawChosenWeek"), rows: d.health,
      head: [s("rawVersion"), s("rawMetric"), s("rawBucket"), s("rawCount")],
      cells: function (r) { return [v(r), r.metric, bucketName(r.bucket), r.n]; },
    });
  }

  /* Every health metric: the four plain ones, the whole Apple table, and every
     log area some install counted. A metric is stored only above 0, so the "0"
     column is the reports minus the other ranges. */
  function renderHealth() {
    var cells = {}, reports = 0, logs = {};
    reportRows().forEach(function (r) {
      if (usage.v && r.v !== usage.v) return;
      if (r.metric === "reports") { reports += r.n; return; }
      if (r.metric.indexOf("log.") === 0) logs[r.metric] = 1;
      cells[r.metric] = cells[r.metric] || {};
      cells[r.metric][r.bucket] = (cells[r.metric][r.bucket] || 0) + r.n;
    });
    var metrics = USAGE_PLAIN.slice()
      .concat(Object.keys(logs).sort())
      .concat([].concat.apply([], USAGE_GROUPS.map(function (g) { return USAGE_CLASSES.map(function (c) { return "apple." + g + "." + c; }); })));
    Object.keys(cells).forEach(function (m) { if (metrics.indexOf(m) < 0) metrics.push(m); });
    var host = $("[data-dm-usage-health]");
    host.textContent = "";
    host.appendChild(usageTable([s("usageMetric")].concat(USAGE_BUCKETS), metrics.map(function (m) {
      var c = cells[m] || {};
      var above = USAGE_BUCKETS.slice(1).map(function (b) { return c[b] || 0; });
      var zero = Math.max(0, reports - above.reduce(function (a, b) { return a + b; }, 0));
      return [m, zero].concat(above);
    })));
  }

  /* Updates (USAGE-COUNTS.md §12.4): per version, every day summed. Waiting = downloaded but
     not restarted onto it yet (an update applies at the next start). Newest version first. */
  function updatesByVersion() { return DeetsFlags.updatesByVersion(usage.data.events); }
  function renderUpdates() {
    var by = updatesByVersion();
    var host = $("[data-dm-usage-updates]");
    host.textContent = "";
    var vs = Object.keys(by).sort(cmpVersionDesc);
    if (!vs.length) { host.appendChild(el("p", "dm-empty", s("usageNone"))); return; }
    host.appendChild(usageTable(
      [s("usageUpVersion"), s("usageUpDownloaded"), s("usageUpApplied"), s("usageUpWaiting"), s("usageUpRollback"), s("usageUpSince")],
      vs.map(function (v) {
        var x = by[v];
        return [v, x.downloaded, x.applied, x.downloaded < x.applied ? "–" : x.downloaded - x.applied, x.rollback, fmtDay(x.since)];
      })));
  }

  /* Downloads and first starts (§12.3, §12.7): the last 14 UTC days, newest first. A Setup.exe
     download counts in its source's column when every byte went out; "Not finished" is the
     starts that never finished, every source but the Store check and bots. */
  function renderInstalls(now) {
    var cell = {};
    (usage.data.events || []).forEach(function (r) {
      var key = r.metric === "install.first" ? "first" : r.metric.indexOf("setup.") === 0 ? r.metric.slice(6) + "." + r.bucket : null;
      if (!key) return;
      var d = cell[r.period] = cell[r.period] || {};
      d[key] = (d[key] || 0) + r.n;
    });
    var rows = [];
    for (var i = 0; i < USAGE_INSTALL_DAYS; i++) {
      var day = usageDay(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i)));
      var c = cell[day] || {};
      var get = function (k) { return c[k] || 0; };
      var people = ["site", "store", "direct"];
      var broken = people.reduce(function (n, src) { return n + Math.max(0, get("start." + src) - get("done." + src)); }, 0);
      rows.push([{ text: fmtDay(day), sort: Date.parse(day) }, get("done.site"), get("done.store"), get("done.direct"), broken, get("start.check"), get("start.bot"), get("first")]);
    }
    $("[data-dm-usage-installslead]").textContent = s("usageInstallsLead", { n: USAGE_INSTALL_DAYS });
    statTable($("[data-dm-usage-installs]"), {
      id: "installs",
      head: [s("usageInDay"), s("usageInSite"), s("usageInStore"), s("usageInDirect"), s("usageInBroken"), s("usageInCheck"), s("usageInBot"), s("usageInFirst")],
      rows: rows,
    });
  }

  function loadCross() {
    var seq = ++usage.crossSeq;
    var host = $("[data-dm-usage-cross]");
    var q = "/admin/usage?channel=" + encodeURIComponent(usage.channel) + "&a=" + encodeURIComponent(usage.a) +
      "&b=" + encodeURIComponent(usage.b) + "&from=" + encodeURIComponent(usage.week) + "&to=" + encodeURIComponent(usage.week);
    ownerApi("GET", q).then(function (res) {
      if (seq !== usage.crossSeq) return;
      host.textContent = "";
      var rows = res.ok && res.data && res.data.rows;
      if (!rows) { host.appendChild(el("p", "dm-empty", s("usageFailed"))); return; }
      if (!rows.length) { host.appendChild(el("p", "dm-empty", s("usageNone"))); return; }
      var name = function (v) { return v == null ? "–" : String(v); };
      var as = [], bs = [], at = {};
      rows.forEach(function (r) {
        var a = name(r.a), b = name(r.b);
        if (as.indexOf(a) < 0) as.push(a);
        if (bs.indexOf(b) < 0) bs.push(b);
        at[a + "\u0000" + b] = r.n;
      });
      var max = rows.reduce(function (m, r) { return Math.max(m, r.n); }, 0);
      var table = usageTable([usage.a + " \\ " + usage.b].concat(bs), as.map(function (a) {
        return [a].concat(bs.map(function (b) { return at[a + "\u0000" + b] || 0; }));
      }));
      table.classList.add("dm-dash__heat");
      var flat = [].concat.apply([], as.map(function (a) { return bs.map(function (b) { return at[a + "\u0000" + b] || 0; }); }));
      $all("tbody td", table).forEach(function (td, k) { heat(td, flat[k], max); });
      host.appendChild(table);
    });
  }

  // ── The dashboard (support.md, "The dashboard") ──────────────────
  // An overview (the flags and the headline tiles) above four tabs, all drawn from the
  // responses the page already reads: no worker change (his call, 2026-10-27). The flag
  // thresholds and rules are in flags.js, shared with the MCP (DeetsMusic LIVE-MCP.md §3.5).
  var FLAG = DeetsFlags.FLAG;
  /* In the order an area is checked (his ask, 2026-12-07: "an operations lead"); Health opens
     first. "stats" is the All data tab, its id kept so #stats links still land on it. */
  var TABS = ["health", "releases", "growth", "features", "inbox", "settings", "history", "stats", "publishing", "owners"];
  var SERIES = 4;               // versions a chart names; the rest are Older
  var NS = "http://www.w3.org/2000/svg";
  var tabsWired = false;

  function svgEl(tag, attrs, parent) {
    var n = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(n);
    return n;
  }
  function pct(x) {
    if (!isFinite(x)) return "–";
    var p = x * 100;
    // A decimal where rounding would hide the difference: 0.4 % is not 0, 99.6 % is not 100.
    if (p > 90 && p < 100) return (Math.floor(p * 10) / 10).toFixed(1) + "%";
    return (p > 0 && p < 10 ? p.toFixed(1) : String(Math.round(p))) + "%";
  }
  function arrow(d) { return d >= 0 ? "▲ " : "▼ "; }
  function dayAgo(i) {
    var now = new Date();
    return usageDay(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i)));
  }
  function daysSince(unix) { return Math.floor((Date.now() / 1000 - unix) / 86400); }
  function prevWeek() {
    var ws = usageWeeks(), k = ws.indexOf(usage.week);
    return k >= 0 ? ws[k + 1] || null : null;
  }
  // The day counters in `events`, from `from` to `to` days ago (0 = today), where test(row) holds.
  function eventSum(test, from, to) {
    var lo = dayAgo(to), hi = dayAgo(from);
    return ((usage.data && usage.data.events) || []).reduce(function (n, r) {
      return r.period >= lo && r.period <= hi && test(r) ? n + r.n : n;
    }, 0);
  }
  function isEv(metric, bucket) {
    return function (r) { return r.metric === metric && (bucket == null || r.bucket === bucket); };
  }
  /* The week's health per version: its reports, and per metric the reports that counted it
     above 0 (a metric is stored only above 0, so every row but `reports` is one). */
  function healthStats(rows) { return DeetsFlags.healthStats(rows || reportRows()); }
  var isTrouble = DeetsFlags.isTrouble;
  /* One week's reports added up across versions (or for `v` alone): the reports, and per
     metric the installs that counted it above 0 and the least count those installs add up
     to (each range's low end: a report stores a count only as its range). */
  var BUCKET_LOW = { "1-9": 1, "10-99": 10, "100-999": 100, "1000+": 1000 };
  function summarize(rows, v) {
    var out = { reports: 0, installs: {}, least: {} };
    rows.forEach(function (r) {
      if (v && r.v !== v) return;
      if (r.metric === "reports") { out.reports += r.n; return; }
      out.installs[r.metric] = (out.installs[r.metric] || 0) + r.n;
      out.least[r.metric] = (out.least[r.metric] || 0) + r.n * (BUCKET_LOW[r.bucket] || 0);
    });
    return out;
  }
  // The error class most installs hit, Apple's or the log's: { metric, n } or null.
  function topMetric(sum, test) {
    return Object.keys(sum.installs).filter(test).reduce(function (best, m) {
      return !best || sum.installs[m] > best.n ? { metric: m, n: sum.installs[m] } : best;
    }, null);
  }
  function isAppleErr(m) { return m.indexOf("apple.") === 0 && isTrouble(m); }
  function isLogErr(m) { return m.indexOf("log.error.") === 0; }
  function appleName(m) {
    var p = m.split(".");
    return s("hGroup_" + p[1]) + " " + (p[2] === "net" ? s("hClass_net") : p[2]);
  }
  function okCalls(sum) {
    return USAGE_GROUPS.reduce(function (n, g) { return n + (sum.least["apple." + g + ".2xx"] || 0); }, 0);
  }
  // When the poster last spoke: their last shown reply, else the post itself.
  function waitSince(p) { return DeetsFlags.waitSince(p, inbox.threads[p.code]); }

  // ── Tabs: Growth · Inbox · Health · Releases · Settings · History · Stats, kept in the hash ──
  function tabFromHash() {
    var h = location.hash.slice(1);
    if (h === "news" || h === "donate") return "publishing";
    if (h === "usage") return "growth";             // the old anchor
    return TABS.indexOf(h) >= 0 ? h : "health";
  }
  function selectTab(t, write) {
    $all("[data-tab]").forEach(function (b) {
      var on = b.getAttribute("data-tab") === t;
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
      b.tabIndex = on ? 0 : -1;
    });
    $all("[data-panel]").forEach(function (p) { p.hidden = p.getAttribute("data-panel") !== t; });
    if (write && location.hash.slice(1) !== t) history.replaceState(null, "", "#" + t);
  }
  function wireTabs() {
    if (tabsWired) return;
    tabsWired = true;
    var btns = $all("[data-tab]");
    btns.forEach(function (b, i) {
      b.addEventListener("click", function () { selectTab(b.getAttribute("data-tab"), true); });
      b.addEventListener("keydown", function (e) {
        var to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: btns.length - 1 }[e.key];
        if (to == null) return;
        e.preventDefault();
        var nb = btns[(to + btns.length) % btns.length];
        selectTab(nb.getAttribute("data-tab"), true);
        nb.focus();
      });
    });
    window.addEventListener("hashchange", function () { selectTab(tabFromHash(), false); });
    selectTab(tabFromHash(), false);
  }

  // ── Chart pieces: a sparkline, a legend, a hover row, a heat cell, stacked columns ──
  function spark(values, cls) {
    var W = 120, H = 28, max = Math.max.apply(null, values) || 1, step = W / Math.max(1, values.length - 1);
    var svg = svgEl("svg", { viewBox: "0 0 " + W + " " + H, preserveAspectRatio: "none", "class": cls || "dm-dash__spark", "aria-hidden": "true" });
    svgEl("polyline", {
      points: values.map(function (v, k) { return (k * step).toFixed(1) + "," + (H - 2 - (v / max) * (H - 4)).toFixed(1); }).join(" "),
      "class": "dm-usage__line", "vector-effect": "non-scaling-stroke",
    }, svg);
    return svg;
  }
  function legend(series) {
    var box = el("div", "dm-dash__legend");
    series.forEach(function (se) {
      var item = el("span", "dm-dash__key");
      item.appendChild(el("span", "dm-dash__swatch " + se.cls));
      item.appendChild(el("span", null, se.label));
      box.appendChild(item);
    });
    return box;
  }
  function tipRow(label, cls, n) {
    var row = el("span", "dm-dash__tiprow");
    row.appendChild(el("span", "dm-dash__swatch " + (cls || "is-none")));
    row.appendChild(el("span", null, label));
    row.appendChild(el("span", "dm-dash__tipnum", fmtCount(n)));
    return row;
  }
  // A cell's shade grows with its value (square root, so the small ones still show).
  function heat(td, value, max) {
    td.style.setProperty("--heat", (max ? Math.round(Math.sqrt(value / max) * 45) : 0) + "%");
  }
  /* Stacked columns, one per label: `series` [{ label, cls, values }] stack bottom-up and
     `dots` { label, values } sit on the same scale. Each column's hover title reads it out. */
  function columns(host, labels, series, dots, aria, faint) {
    host.textContent = "";
    var totals = labels.map(function (l, k) { return series.reduce(function (t, se) { return t + se.values[k]; }, 0); });
    var max = Math.max.apply(null, totals.concat(dots ? dots.values : []));
    if (!max) { host.appendChild(el("p", "dm-empty", s("usageNone"))); return; }
    var W = 600, H = 140, slot = W / labels.length, bw = slot * 0.7;
    var h = function (v) { return (v / max) * (H - 8); };
    var svg = svgEl("svg", { viewBox: "0 0 " + W + " " + H, "class": "dm-dash__svg", role: "img", "aria-label": aria });
    svgEl("line", { x1: 0, x2: W, y1: H - 0.5, y2: H - 0.5, "class": "dm-dash__baseline", "vector-effect": "non-scaling-stroke" }, svg);
    labels.forEach(function (lab, k) {
      var x0 = k * slot + (slot - bw) / 2, acc = 0, lines = [lab];
      series.forEach(function (se) {
        var v = se.values[k];
        lines.push(se.label + ": " + fmtCount(v));
        if (!v) return;
        var hh = h(v);
        svgEl("rect", { x: x0.toFixed(1), y: (H - h(acc) - hh).toFixed(1), width: bw.toFixed(1), height: Math.max(1, hh - 1.5).toFixed(1), "class": "dm-dash__col " + se.cls + (faint && faint[k] ? " is-filling" : "") }, svg);
        acc += v;
      });
      if (dots) {
        lines.push(dots.label + ": " + fmtCount(dots.values[k]));
        if (dots.values[k]) svgEl("circle", { cx: (x0 + bw / 2).toFixed(1), cy: (H - h(dots.values[k])).toFixed(1), r: 4, "class": "dm-dash__dot" }, svg);
      }
      var hit = svgEl("rect", { x: (k * slot).toFixed(1), y: 0, width: slot.toFixed(1), height: H, "class": "dm-usage__hit" }, svg);
      svgEl("title", null, hit).textContent = lines.join("\n");
    });
    host.appendChild(svg);
    // The span under the baseline, first column to last, as the day line has.
    var span = el("div", "dm-dash__span");
    span.appendChild(el("span", null, labels[0]));
    span.appendChild(el("span", null, labels[labels.length - 1]));
    host.appendChild(span);
    var keys = series.slice();
    if (dots) keys.push({ label: dots.label, cls: "is-dot" });
    host.appendChild(legend(keys));
  }

  // ── The overview: flags, then the headline tiles ────────────────
  function paintDash() {
    usage.flags = computeFlags();
    paintFlags(usage.flags);
    paintTiles();
  }
  /* Each flag: { tone, text }. `cells` and `releases` mark what the Releases tab outlines.
     The rules are DeetsFlags.compute (flags.js, shared with the MCP); this words them. Health
     reads the Health tab's week: the newest with reports, not the chosen one. */
  function computeFlags() {
    var f = DeetsFlags.compute({
      data: usage.data, hw: usage.hw, hweek: usage.hweek,
      posts: inbox.posts, threads: inbox.threads, now: new Date(),
    });
    return { list: f.list.map(function (x) { return { kind: x.kind, tone: x.tone, text: flagText(x), key: flagKey(x) }; }), cells: f.cells, releases: f.releases };
  }
  /* What makes a flag the same flag next time. Its numbers move daily, so they stay out: the
     same trouble on the same version is one flag. A post waits anew when the poster writes
     again. The two flags with no version (downloads finishing, active installs) are new each
     week they hold. */
  function flagKey(x) {
    if (x.kind === "waiting") return "waiting|" + x.post.code + "|" + DeetsFlags.waitSince(x.post, inbox.threads[x.post.code]);
    return [usage.channel, x.kind, x.v || DeetsFlags.isoWeekOf(new Date()), x.metric || ""].join("|");
  }
  function flagText(x) {
    var v = "v" + x.v, span = weekSpan(x.week);
    switch (x.kind) {
      case "rollback": return s("flagRollback", { v: v, pct: pct(x.share), n: fmtCount(x.n), of: fmtCount(x.of) });
      case "panics": return s("flagPanicsW", { v: v, n: fmtCount(x.n), span: span });
      case "freezes": return s("flagFreezesW", { v: v, pct: pct(x.share), span: span });
      case "newErr": return s("flagNewErr", { v: v, what: x.what, where: x.where, n: fmtCount(x.n), span: span });
      case "health": return s("flagHealth", { v: v, metric: x.metric, pct: pct(x.share), prev: pct(x.prevShare), pv: "v" + x.pv });
      case "finish": return s("flagFinish", { pct: pct(x.share), n: fmtCount(x.n), of: fmtCount(x.of) });
      case "drop": return s("flagDrop", { pct: pct(x.share), now: fmtCount(x.now), prev: fmtCount(x.prev) });
      case "silent": return s("flagSilent", { v: v, pct: pct(x.share), n: fmtCount(x.n), of: fmtCount(x.of) });
      case "waiting": return s("flagWaiting", { title: x.post.title, d: x.days });
    }
    return x.kind;
  }
  function saveFlagsView() {
    var keep = flagsView.seen.slice(-FLAGS_SEEN_MAX);
    try { localStorage.setItem(LS_FLAGS, JSON.stringify({ open: flagsView.open, seen: keep })); } catch (e) {}
  }
  // DeetsMusic's New dot: yellow, no number on it. Its count is the hover text.
  function newDot(label) {
    var dot = el("span", "dm-dash__new");
    dot.setAttribute("role", "img");
    dot.setAttribute("aria-label", label);
    dot.title = label;
    return dot;
  }
  function paintFlags(f) {
    var host = $("[data-dm-flags]"), view = flagsView;
    var refocus = host.contains(document.activeElement);
    var unseen = f.list.filter(function (x) { return view.seen.indexOf(x.key) < 0; });
    // Painted open means he has them in front of him. Those rows keep their dot until it shuts,
    // so the one new row among old ones can be picked out.
    if (view.open && unseen.length) {
      unseen.forEach(function (x) { view.seen.push(x.key); view.fresh[x.key] = 1; });
      saveFlagsView();
    }
    host.textContent = "";
    var head = host.appendChild(el("h3", "dm-usage__sub"));
    var fold = head.appendChild(el("button", "dm-dash__fold"));
    fold.type = "button";
    fold.setAttribute("aria-expanded", String(view.open));
    svgEl("path", { d: "M1 1l4 4 4-4" }, svgEl("svg", { "class": "set__chev", viewBox: "0 0 10 6", "aria-hidden": "true" }, fold));
    fold.appendChild(el("span", null, s("dashFlagsTitle")));
    if (!view.open && unseen.length) fold.appendChild(newDot(s("dashFlagsNew", { n: unseen.length })));
    fold.addEventListener("click", function () {
      view.open = !view.open;
      if (!view.open) view.fresh = {};
      saveFlagsView();
      paintFlags(usage.flags);
    });
    if (refocus) fold.focus();
    if (!view.open) return;
    var list = el("ul", "dm-dash__flaglist");
    (f.list.length ? f.list : [{ tone: "go", text: s("dashFlagsNone") }]).forEach(function (x) {
      var li = el("li", "dm-dash__flag");
      li.setAttribute("data-tone", x.tone);
      li.appendChild(el("span", "dm-dash__glyph", x.tone === "go" ? "✓" : x.tone === "stop" ? "!!" : "!"));
      li.appendChild(el("span", null, x.text));
      if (view.fresh[x.key]) li.appendChild(newDot(s("dashFlagNew")));
      list.appendChild(li);
    });
    host.appendChild(list);
  }
  /* One headline tile, always four parts so a row of tiles lines up on one subgrid: what it
     counts, the number (or `o.figs`, several labelled numbers), what the number means (with
     `o.delta` on its own line), and a foot: a sparkline with its span, a meter, or nothing.
     `o.wide` spans two columns. */
  function tile(host, label, value, o) {
    o = o || {};
    var t = el("div", "dm-usage__kpi dm-dash__tile" + (o.wide ? " is-wide" : ""));
    t.appendChild(el("span", "dm-dash__label", label));
    if (o.figs) {
      var figs = el("span", "dm-dash__figs");
      o.figs.forEach(function (f) {
        var fig = el("span", "dm-dash__fig");
        fig.appendChild(el("span", "dm-usage__num", f[0]));
        fig.appendChild(el("span", "dm-dash__cap", f[1]));
        figs.appendChild(fig);
      });
      t.appendChild(figs);
    } else {
      t.appendChild(el("span", "dm-usage__num", value));
    }
    var sub = el("span", "dm-dash__sub");
    if (o.sub) sub.appendChild(el("span", null, o.sub));
    if (o.delta) sub.appendChild(el("span", null, o.delta));
    t.appendChild(sub);
    var foot = el("span", "dm-dash__foot");
    if (o.spark && o.spark.length > 1) {
      foot.appendChild(spark(o.spark));
      if (o.sparkCap) foot.appendChild(el("span", "dm-dash__cap", o.sparkCap));
    } else if (o.meter != null) {
      var m = el("span", "dm-usage__track dm-dash__meter");
      var f = el("span", "dm-usage__fill");
      f.style.inlineSize = (Math.max(0, Math.min(1, o.meter)) * 100).toFixed(1) + "%";
      m.appendChild(f);
      foot.appendChild(m);
    }
    t.appendChild(foot);
    host.appendChild(t);
  }
  /* The one look (his ask, 2026-12-07): a card per area, in the tabs' order — Health, Growth,
     Features, Inbox — each with three tiles, so the four cards line up tile for tile. The card's
     head says whether any of the area's flags fire (readable with Needs a look shut) and opens
     its tab. A tile with nothing to read yet still draws, as "–", so the rows keep their shape. */
  var AREAS = [
    { id: "health", label: "dashTab_health", kinds: ["rollback", "panics", "freezes", "newErr", "health"] },
    { id: "growth", label: "dashTab_growth", kinds: ["finish", "drop"] },
    { id: "features", label: "dashTab_features", kinds: ["silent"] },
    { id: "inbox", label: "inboxTitle", kinds: ["waiting"] },
  ];
  function areaCard(host, a) {
    var card = el("section", "dm-dash__zone");
    card.setAttribute("aria-label", s(a.label));
    var head = el("div", "dm-dash__zonehead");
    head.appendChild(el("h3", "dm-dash__zonename", s(a.label)));
    var fired = ((usage.flags && usage.flags.list) || []).filter(function (x) { return a.kinds.indexOf(x.kind) >= 0; });
    var stop = fired.some(function (x) { return x.tone === "stop"; });
    var st = el("span", "dm-dash__zonestatus");
    st.setAttribute("data-tone", !fired.length ? "go" : stop ? "stop" : "pause");
    st.appendChild(el("span", "dm-dash__glyph", !fired.length ? "✓" : stop ? "!!" : "!"));
    st.appendChild(el("span", null, fired.length ? s("dashAreaFlags", { n: fired.length }) : s("dashAreaClear")));
    if (fired.length) st.title = fired.map(function (x) { return x.text; }).join("\n");
    head.appendChild(st);
    var open = el("button", "dm-dash__zoneopen", s("dashAreaOpen"));
    open.type = "button";
    open.setAttribute("aria-label", s("dashAreaOpenAria", { area: s(a.label) }));
    open.addEventListener("click", function () {
      selectTab(a.id, true);
      var tabs = $("[data-dm-tabs]");
      if (tabs) tabs.scrollIntoView({ block: "start", behavior: "smooth" });
    });
    head.appendChild(open);
    card.appendChild(head);
    host.appendChild(card);
    return card;
  }
  function blank(host, label, why) { tile(host, label, "–", { sub: why }); }
  function paintTiles() {
    var host = $("[data-dm-tiles]");
    host.textContent = "";
    var cards = {};
    AREAS.forEach(function (a) { cards[a.id] = areaCard(host, a); });
    paintHealthArea(cards.health);
    paintGrowthArea(cards.growth);
    paintFeaturesArea(cards.features);
    paintInboxArea(cards.inbox);
  }
  // Health: the newest week with reports (the Health tab's week), then the newest version's reach.
  function paintHealthArea(host) {
    if (!usage.data) { blank(host, s("tilePanicFreeTitle"), s("hLoading")); blank(host, s("tileApple"), s("hLoading")); blank(host, s("tileNewest"), s("hLoading")); return; }
    var hs = summarize(reportRows()), span = weekSpan(usage.hweek);
    if (!usage.hw) {
      blank(host, s("tilePanicFreeTitle"), s("hLoading"));
      blank(host, s("tileApple"), s("hLoading"));
    } else if (hs.reports) {
      var free = 1 - (hs.installs.panics || 0) / hs.reports;
      tile(host, s("tilePanicFreeTitle"), pct(free), {
        sub: s("tileHealthSub", { n: fmtCount(hs.reports), span: span, pct: pct((hs.installs.freezes || 0) / hs.reports) }), meter: free,
      });
      var top = topMetric(hs, isAppleErr);
      tile(host, s("tileApple"), fmtCount(okCalls(hs)) + "+", {
        sub: s("tileAppleSub", { span: span }),
        delta: top ? s("tileAppleErr", { what: appleName(top.metric), n: fmtCount(top.n), of: fmtCount(hs.reports) }) : s("tileAppleNoErr"),
      });
    } else {
      blank(host, s("tilePanicFreeTitle"), s("tileHealthNone"));
      blank(host, s("tileApple"), s("tileHealthNone"));
    }
    var week = sumActive(usage.week), byV = weekByVersion(), newest = Object.keys(byV).sort(cmpVersionDesc)[0];
    if (newest && week) {
      tile(host, s("tileNewest"), pct(byV[newest] / week), {
        sub: s("tileNewestSub", { n: fmtCount(byV[newest]), of: fmtCount(week), v: "v" + newest }), meter: byV[newest] / week,
      });
    } else blank(host, s("tileNewest"), s("usageNone"));
  }
  // Growth: active installs, new installs, and how many downloads finish.
  function paintGrowthArea(host) {
    var k;
    if (!usage.data) { blank(host, s("tileActive"), s("hLoading")); blank(host, s("tileNewInstalls"), s("hLoading")); blank(host, s("tileFinish"), s("hLoading")); return; }
    var days30 = [];
    for (k = 29; k >= 0; k--) days30.push(sumActive(dayAgo(k)));
    // Today, the week and the month together: one measure, three spans.
    var pw = prevWeek(), week = sumActive(usage.week), mon = dayAgo(0).slice(0, 7);
    tile(host, s("tileActive"), null, {
      figs: [
        [fmtCount(sumActive(dayAgo(0))), s("tileToday")],
        [fmtCount(week), s("tileWeek")],
        [fmtCount(sumActive(mon)), s("tileMonth")],
      ],
      sub: s("tileActiveSub"),
      delta: pw ? s("tileLastWeek", { n: fmtCount(sumActive(pw)) }) : null,
      spark: days30, sparkCap: s("tileCapDays", { n: 30 }),
    });
    var first = isEv("install.first"), n7 = eventSum(first, 0, 6), p7 = eventSum(first, 7, 13), d14 = [];
    for (k = 13; k >= 0; k--) d14.push(eventSum(first, k, k));
    tile(host, s("tileNewInstalls"), fmtCount(n7), {
      sub: s("tileNewInstallsSub"),
      delta: p7 ? arrow(n7 / p7 - 1) + s("tileVsBefore", { pct: pct(Math.abs(n7 / p7 - 1)) }) : null,
      spark: d14, sparkCap: s("tileCapDays", { n: 14 }),
    });
    // Site, Store and other links together, the funnel's 14 days.
    var last = USAGE_INSTALL_DAYS - 1, st = 0, dn = 0;
    SOURCES.forEach(function (src) { st += eventSum(isEv("setup.start", src[0]), 0, last); dn += eventSum(isEv("setup.done", src[0]), 0, last); });
    if (st) tile(host, s("tileFinish"), pct(Math.min(1, dn / st)), { sub: s("tileFinishSub", { n: fmtCount(dn), of: fmtCount(st), d: USAGE_INSTALL_DAYS }), meter: dn / st });
    else blank(host, s("tileFinish"), s("usageNone"));
  }
  /* Features: minutes listened (the Features tab's first tile), the feature that reached the
     most installs this week, and how many of the features reached any. */
  function paintFeaturesArea(host) {
    if (!usage.data) { blank(host, s("tileListenSum"), s("hLoading")); blank(host, s("tileReachTop"), s("hLoading")); blank(host, s("tileReachUsed"), s("hLoading")); return; }
    var L = listenWeek();
    if (L) {
      tile(host, s("tileListenSum"), fmtCount(L.st.sum), {
        sub: L.span,
        delta: L.before && L.before.sum ? arrow(L.st.sum / L.before.sum - 1) + s("tileVsBefore", { pct: pct(Math.abs(L.st.sum / L.before.sum - 1)) }) : null,
        spark: L.spark(function (d) { return d.sum; }), sparkCap: s("tileCapDays", { n: 30 }),
      });
    } else blank(host, s("tileListenSum"), s("usageNone"));
    var R = reachWeek();
    if (R.reports) {
      var top = R.rows[0];
      tile(host, s("tileReachTop"), top && top.n ? pct(top.n / R.reports) : "–", {
        sub: top && top.n ? s("tileReachTopSub", { name: s("use." + top.name), n: fmtCount(top.n), of: fmtCount(R.reports) }) : s("usageNone"),
        meter: top && top.n ? top.n / R.reports : null,
      });
      var used = R.rows.filter(function (r) { return r.n; }).length;
      tile(host, s("tileReachUsed"), fmtCount(used), {
        sub: s("tileReachUsedSub", { of: fmtCount(R.rows.length) }), meter: R.rows.length ? used / R.rows.length : 0,
      });
    } else {
      blank(host, s("tileReachTop"), s("usageNone"));
      blank(host, s("tileReachUsed"), s("usageNone"));
    }
  }
  // Inbox: what waits on him, the open bugs, and how many posts came in this week.
  function paintInboxArea(host) {
    if (!inbox.posts) { blank(host, s("tileWaitingTitle"), s("inboxLoading")); blank(host, s("tileOpenBugs"), s("inboxLoading")); blank(host, s("tileFiled"), s("inboxLoading")); return; }
    var waiting = inbox.posts.filter(isWaiting);
    var oldest = waiting.reduce(function (m, p) { return Math.max(m, daysSince(waitSince(p))); }, 0);
    tile(host, s("tileWaitingTitle"), fmtCount(waiting.length), {
      sub: waiting.length ? s("tileOldest", { d: oldest }) : s("tileAllAnswered"),
    });
    var open = inbox.posts.filter(function (p) { return !DONE[p.state]; });
    tile(host, s("tileOpenBugs"), fmtCount(open.filter(function (p) { return p.kind === "issue"; }).length), {
      sub: s("tileOpenBugsSub", { n: fmtCount(open.filter(function (p) { return p.kind === "suggestion"; }).length) }),
    });
    var now = Date.now() / 1000, wk = 7 * 86400;
    var n7 = inbox.posts.filter(function (p) { return p.created_at >= now - wk; }).length;
    var p7 = inbox.posts.filter(function (p) { return p.created_at >= now - 2 * wk && p.created_at < now - wk; }).length;
    tile(host, s("tileFiled"), fmtCount(n7), {
      sub: s("tileFiledSub"),
      delta: p7 ? arrow(n7 / p7 - 1) + s("tileVsBefore", { pct: pct(Math.abs(n7 / p7 - 1)) }) : null,
    });
  }

  // ── Growth: the download funnel and the days it came in ────────
  var SOURCES = [["site", "usageInSite"], ["store", "usageInStore"], ["direct", "usageInDirect"]];
  /* The download funnel per source, the last 14 days: started, finished, and the finish rate
     as the share bar. */
  function renderFunnel() {
    var last = USAGE_INSTALL_DAYS - 1;
    var rows = SOURCES.map(function (src) {
      var start = eventSum(isEv("setup.start", src[0]), 0, last), done = eventSum(isEv("setup.done", src[0]), 0, last);
      return [s(src[1]), shareCell(Math.min(done, start), start), start, done];
    });
    statTable($("[data-dm-funnel]"), {
      id: "funnel",
      head: [s("usageSource"), s("usageFinishRate"), s("usageStarted"), s("usageFinished")],
      rows: rows.some(function (r) { return r[2]; }) ? rows : [],
    });
  }
  function renderInstallsChart() {
    var days = [];
    for (var k = USAGE_INSTALL_DAYS - 1; k >= 0; k--) days.push(dayAgo(k));
    var per = function (test) { return days.map(function (d, i) { return eventSum(test, USAGE_INSTALL_DAYS - 1 - i, USAGE_INSTALL_DAYS - 1 - i); }); };
    columns($("[data-dm-installs-chart]"), days.map(fmtDay),
      SOURCES.map(function (src, i) { return { label: s(src[1]), cls: "dm-ser-" + i, values: per(isEv("setup.done", src[0])) }; }),
      { label: s("usageInFirst"), values: per(isEv("install.first")) },
      s("dashFinishedDaily"));
  }

  // ── Releases: a card per version, the health heatmap, the Apple grid ──
  function renderReleases() {
    var host = $("[data-dm-releases]");
    host.textContent = "";
    var by = updatesByVersion(), vs = Object.keys(by).sort(cmpVersionDesc);
    // Downloads are counted from 1.2.0 on, so an update from an older version is only a restart.
    $("[data-dm-dl-note]").hidden = !vs.some(function (v) { return by[v].downloaded < by[v].applied; });
    if (!vs.length) { host.appendChild(el("p", "dm-empty", s("usageNone"))); return; }
    var byV = weekByVersion(), week = sumActive(usage.week);
    vs.forEach(function (v) {
      var x = by[v], card = el("article", "dm-dash__release");
      var head = el("div", "dm-dash__relhead");
      head.appendChild(el("h4", "dm-dash__reltitle", "v" + v));
      if (x.applied) head.appendChild(chip(s("dashRollbackRate", { pct: pct(x.rollback / x.applied) }), usage.flags && usage.flags.releases[v] ? "flag" : null));
      card.appendChild(head);
      var dl = el("dl", "dm-dash__stats");
      var runs = byV[v] || 0;
      [["relRuns", fmtCount(runs) + (week ? " · " + pct(runs / week) : "")],
       ["usageUpDownloaded", fmtCount(x.downloaded)], ["usageUpApplied", fmtCount(x.applied)],
       ["usageUpWaiting", x.downloaded < x.applied ? "–" : fmtCount(x.downloaded - x.applied)], ["usageUpRollback", fmtCount(x.rollback)],
       ["usageUpSince", fmtDay(x.since)]].forEach(function (p) {
        var row = el("div");
        row.appendChild(el("dt", null, s(p[0])));
        row.appendChild(el("dd", null, p[1]));
        dl.appendChild(row);
      });
      card.appendChild(dl);
      var acc = 0, vals = [];
      for (var k = USAGE_INSTALL_DAYS - 1; k >= 0; k--) {
        var d = dayAgo(k);
        if (d < x.since) continue;
        acc += x.days[d] || 0;
        vals.push(acc);
      }
      if (vals.length > 1) {
        card.appendChild(el("p", "dm-hint", s("dashAdoption")));
        card.appendChild(spark(vals, "dm-dash__spark dm-dash__spark--wide"));
      }
      host.appendChild(card);
    });
  }
  // ── Health: the newest week with reports, then the weeks before it ──
  function renderHealthTab() {
    if (!usage.data) return;
    paintUsagePills();
    var title = $("[data-dm-health-title]"), lead = $("[data-dm-usage-healthlead]");
    var parts = ["[data-dm-checks]", "[data-dm-errkinds]", "[data-dm-apple-sum]", "[data-dm-logs]", "[data-dm-hweeks]", "[data-dm-heat]", "[data-dm-apple]", "[data-dm-usage-health]"];
    var clear = function () { parts.forEach(function (p) { $(p).textContent = ""; }); };
    if (!usage.hw) { clear(); title.textContent = s("hLoading"); lead.textContent = ""; return; }
    if (!usage.hweek) {
      clear();
      title.textContent = s("hNone", { n: HEALTH_WEEKS });
      lead.textContent = "";
      return;
    }
    var span = weekSpan(usage.hweek), all = summarize(reportRows()), sum = summarize(reportRows(), usage.v);
    var active = sumActive(usage.hweek);
    title.textContent = s("hTitle", { span: span });
    lead.textContent = active && !usage.v
      ? s("hLead", { n: fmtCount(all.reports), active: fmtCount(active) })
      : s("hLeadNoActive", { n: fmtCount(sum.reports) });
    renderChecks(sum);
    renderErrKinds(sum);
    renderAppleSum(sum);
    renderLogs(sum);
    renderWeeks();
    renderHeat();
    renderApple();
    renderHealth();
  }
  /* The four plain metrics: one row per metric some install counted, then one ✓ row for the
     rest (all four when the week is clean). */
  function renderChecks(sum) {
    var host = $("[data-dm-checks]");
    host.textContent = "";
    var row = function (tone, glyph, name, num) {
      var r = el("div", "dm-dash__check");
      r.setAttribute("data-tone", tone);
      r.appendChild(el("span", "dm-dash__glyph", glyph));
      r.appendChild(el("span", "dm-dash__checkname", name));
      if (num) r.appendChild(el("span", "dm-dash__checknum", num));
      host.appendChild(r);
    };
    var of = fmtCount(sum.reports), clean = [];
    USAGE_PLAIN.forEach(function (m) {
      var n = sum.installs[m] || 0;
      if (!n) { clean.push(s("hCheck_" + m)); return; }
      row(m === "panics" ? "stop" : "pause", "!", s("hCheck_" + m), s("hCheckOn", { n: fmtCount(n), of: of, pct: pct(n / sum.reports) }));
    });
    if (clean.length === USAGE_PLAIN.length) row("go", "✓", s("hAllClear", { of: of }));
    else if (clean.length) row("go", "✓", s("hChecksRest", { of: of, names: clean.join(" · ") }));
  }
  /* Error kinds (DeetsMusic USAGE-COUNTS.md §16): one row per fingerprint, `err.<how>.<type>@
     <place>`, most installs first. "new" when no earlier week in hand has it. */
  var parseFp = DeetsFlags.parseFp;
  // Is `metric` in any week on the tab before `week`, or (with `notV`) on another version?
  function seenBefore(metric, week, notV) { return DeetsFlags.seenBefore(usage.hw, metric, week, notV); }
  function renderErrKinds(sum) {
    var host = $("[data-dm-errkinds]");
    host.textContent = "";
    var ms = Object.keys(sum.installs).filter(function (m) { return m.indexOf("err.") === 0; })
      .sort(function (a, b) {
        var oa = a === "err.other", ob = b === "err.other";        // past the cap: always last
        return oa !== ob ? (oa ? 1 : -1) : sum.installs[b] - sum.installs[a] || (a < b ? -1 : 1);
      });
    if (!ms.length) { host.appendChild(el("p", "dm-empty", s("hErrNone"))); return; }
    var rows = ms.map(function (m) {
      var p = parseFp(m), vs = {};
      reportRows().forEach(function (r) { if (r.metric === m) vs[r.v] = 1; });
      var n = sum.installs[m];
      return [
        p ? p.place : s("hErrOther"), p ? p.type : "", p ? (S["hHow_" + p.how] ? s("hHow_" + p.how) : p.how) : "",
        fmtCount(n) + " · " + pct(n / sum.reports),
        Object.keys(vs).sort(cmpVersionDesc).map(function (v) { return "v" + v; }).join(" "),
      ];
    });
    var t = usageTable([s("hErrWhere"), s("hErrType"), s("hErrHow"), s("hErrInstalls"), s("hErrVersions")], rows);
    t.classList.add("dm-dash__errs");
    $all("tbody tr", t).forEach(function (tr, i) {
      if (!parseFp(ms[i]) || seenBefore(ms[i], usage.hweek)) return;
      var tag = chip(s("hErrNew"), "flag");
      tag.title = s("hErrNewHint");
      tr.querySelector("th").appendChild(tag);
    });
    host.appendChild(t);
  }

  /* One row per call group: installs with a successful call, the least number of successful
     calls, and each error result with the installs that hit it, most first. */
  function renderAppleSum(sum) {
    var host = $("[data-dm-apple-sum]");
    host.textContent = "";
    var errsOf = function (g) {
      return USAGE_CLASSES.filter(function (c) { return c !== "2xx" && sum.installs["apple." + g + "." + c]; })
        .sort(function (a, b) { return sum.installs["apple." + g + "." + b] - sum.installs["apple." + g + "." + a]; });
    };
    var rows = USAGE_GROUPS.map(function (g) {
      var ok = "apple." + g + ".2xx";
      return [s("hGroup_" + g), sum.installs[ok] || 0, sum.least[ok] ? fmtCount(sum.least[ok]) + "+" : 0, ""];
    });
    rows.push([s("hAppleAll"), "", fmtCount(okCalls(sum)) + "+", ""]);
    var t = usageTable([s("hAppleCalls"), s("hAppleInstalls"), s("hAppleOk"), s("hAppleErr")], rows);
    t.classList.add("dm-dash__sum");
    $all("tbody tr", t).forEach(function (tr, i) {
      if (i === USAGE_GROUPS.length) { tr.classList.add("is-total"); return; }
      // Each error result a chip: the result, then the installs that hit it.
      var cell = $all("td", tr)[2], errs = errsOf(USAGE_GROUPS[i]);
      if (!errs.length) { cell.className = "is-zero"; cell.textContent = s("hAppleNoErr"); return; }
      errs.forEach(function (c) {
        var n = sum.installs["apple." + USAGE_GROUPS[i] + "." + c];
        var c1 = el("span", "dm-dash__err");
        c1.appendChild(el("span", null, c === "net" ? s("hClass_net") : c));
        c1.appendChild(el("b", null, fmtCount(n)));
        c1.title = s("hCheckOn", { n: fmtCount(n), of: fmtCount(sum.reports), pct: pct(n / sum.reports) });
        cell.appendChild(c1);
      });
    });
    host.appendChild(t);
  }
  /* Log lines by area: installs with an ERROR line and with a WARN line, errors first. */
  function renderLogs(sum) {
    var host = $("[data-dm-logs]");
    host.textContent = "";
    var areas = {};
    Object.keys(sum.installs).forEach(function (m) {
      var p = /^log\.(error|warn)\.(.+)$/.exec(m);
      if (!p) return;
      var a = areas[p[2]] = areas[p[2]] || { error: 0, warn: 0 };
      a[p[1]] = sum.installs[m];
    });
    if (!Object.keys(areas).length) { host.appendChild(el("p", "dm-empty", s("hLogNone"))); return; }
    // Two bar lists side by side, each bar the share of the week's reports; areas at 0 left out.
    ["error", "warn"].forEach(function (lv) {
      var col = el("div");
      col.appendChild(el("h4", "dm-dash__minihead", s(lv === "error" ? "hLogErrs" : "hLogWarns")));
      var bars = el("div", "dm-usage__bars");
      var names = Object.keys(areas).filter(function (a) { return areas[a][lv]; })
        .sort(function (a, b) { return areas[b][lv] - areas[a][lv] || (a < b ? -1 : 1); });
      if (!names.length) bars.appendChild(el("p", "dm-empty", s("hNoErrs")));
      else renderBars(bars, names.map(function (a) { return [a, areas[a][lv]]; }), sum.reports);
      col.appendChild(bars);
      host.appendChild(col);
    });
  }
  /* One row per week in hand, newest first: how many reported and the headline of each. */
  function renderWeeks() {
    var host = $("[data-dm-hweeks]");
    host.textContent = "";
    // Weeks older than the first with any count are before counting began: left out.
    var weeks = usage.hw.slice();
    while (weeks.length > 1) {
      var x0 = weeks[weeks.length - 1];
      if (x0.failed || summarize(x0.rows || []).reports || sumActive(x0.week)) break;
      weeks.pop();
    }
    var rows = weeks.map(function (x) {
      var sm = summarize(x.rows || []), act = sumActive(x.week), r = sm.reports;
      if (x.failed) return [weekName(x.week), "–", act, "", "", "", "", ""];
      var tA = topMetric(sm, isAppleErr), tL = topMetric(sm, isLogErr);
      return [
        weekName(x.week), r, act,
        r ? pct(1 - (sm.installs.panics || 0) / r) : "–",
        r ? fmtCount(sm.installs.freezes || 0) : "–",
        tA ? appleName(tA.metric) + " · " + tA.n : "–",
        tL ? tL.metric.slice(10) + " · " + tL.n : "–",
        r ? fmtCount(okCalls(sm)) + "+" : "–",
      ];
    });
    var t = usageTable([s("hWk"), s("hWkReports"), s("hWkActive"), s("hWkPanicFree"), s("hWkFreezes"), s("hWkTopApple"), s("hWkTopLog"), s("hWkOk")], rows);
    $all("tbody tr", t).forEach(function (tr, i) {
      var w = weeks[i].week;
      if (w === usage.hweek) tr.classList.add("is-on");
      if (w === usage.hweek || !summarize(weeks[i].rows || []).reports) return;
      // A week with reports: a click shows it above, as the Week pill does.
      tr.classList.add("is-pick");
      tr.tabIndex = 0;
      var go = function () { usage.hweek = w; usage.hpicked = true; renderHealthTab(); paintDash(); };
      tr.addEventListener("click", go);
      tr.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
    });
    host.appendChild(t);
  }

  /* Rows are the trouble metrics some version counted above 0 (2xx is not trouble), columns
     the versions, newest first; a cell is the share of that version's reports. */
  function renderHeat() {
    var h = healthStats(), host = $("[data-dm-heat]");
    host.textContent = "";
    var reports = h.versions.reduce(function (n, v) { return n + h.reports[v]; }, 0);
    $("[data-dm-heat-lead]").textContent = s("hHeatLead", { n: fmtCount(reports), span: weekSpan(usage.hweek) });
    var rank = function (m) { return USAGE_PLAIN.indexOf(m) >= 0 ? "0" + USAGE_PLAIN.indexOf(m) : m.indexOf("log.") === 0 ? "1" + m : "2" + m; };
    var metrics = Object.keys(h.above).filter(function (m) {
      return isTrouble(m) && h.versions.some(function (v) { return (h.above[m][v] || 0) > 0; });
    }).sort(function (a, b) { return rank(a) < rank(b) ? -1 : 1; });
    if (!metrics.length) { host.appendChild(el("p", "dm-empty", s("dashHeatNone"))); return; }
    var share = function (m, v) { return h.reports[v] ? (h.above[m][v] || 0) / h.reports[v] : 0; };
    var max = 0;
    metrics.forEach(function (m) { h.versions.forEach(function (v) { max = Math.max(max, share(m, v)); }); });
    var cells = (usage.flags && usage.flags.cells) || {};
    host.appendChild(heatTable([s("usageMetric")].concat(h.versions.map(function (v) { return "v" + v; })), metrics.map(function (m) {
      return [m].concat(h.versions.map(function (v) {
        return { share: share(m, v), max: max, flag: !!cells[m + "|" + v], title: fmtCount(h.above[m][v] || 0) + " / " + fmtCount(h.reports[v]) };
      }));
    })));
  }
  // The 48 Apple cells (group × class) for the Version pill's choice: share of its reports.
  function renderApple() {
    var h = healthStats(), host = $("[data-dm-apple]");
    host.textContent = "";
    var vs = usage.v ? [usage.v] : h.versions;
    var reports = vs.reduce(function (n, v) { return n + (h.reports[v] || 0); }, 0);
    var count = function (m) { return vs.reduce(function (n, v) { return n + ((h.above[m] || {})[v] || 0); }, 0); };
    var max = 0;
    USAGE_GROUPS.forEach(function (g) { USAGE_CLASSES.forEach(function (c) { max = Math.max(max, reports ? count("apple." + g + "." + c) / reports : 0); }); });
    host.appendChild(heatTable([""].concat(USAGE_CLASSES), USAGE_GROUPS.map(function (g) {
      return [g].concat(USAGE_CLASSES.map(function (c) {
        var n = count("apple." + g + "." + c);
        return { share: reports ? n / reports : 0, max: max, title: fmtCount(n) + " / " + fmtCount(reports) };
      }));
    })));
  }
  function heatTable(head, rows) {
    var t = usageTable(head, rows.map(function (r) { return [r[0]].concat(r.slice(1).map(function () { return ""; })); }));
    t.classList.add("dm-dash__heat");
    $all("tbody tr", t).forEach(function (tr, i) {
      $all("td", tr).forEach(function (td, j) {
        var c = rows[i][j + 1];
        td.className = c.share ? "" : "is-zero";
        td.textContent = (c.flag ? "! " : "") + pct(c.share);
        td.title = c.title;
        if (c.flag) td.classList.add("is-flag");
        heat(td, c.share, c.max);
      });
    });
    return t;
  }

  // ── Settings: every setting at once, each value against the week before ──
  function loadPrev() {
    var pw = prevWeek(), seq = usage.seq;
    usage.prev = null;
    if (!pw) { renderShares(); return; }
    ownerApi("GET", "/admin/usage?channel=" + encodeURIComponent(usage.channel) + "&week=" + encodeURIComponent(pw)).then(function (res) {
      if (seq !== usage.seq || !res.ok || !res.data) return;
      var w = (res.data.weeks || []).filter(function (x) { return x.week === pw; })[0];
      usage.prev = { week: pw, reports: w ? w.n : 0, shares: res.data.shares || [] };
      renderShares();
    });
  }
  /* Grouped by the app's own Settings sections and named as the app names them, from
     usage-settings.js (generated from DeetsMusic: scripts/build-usage-settings.mjs). Each
     setting is one row: a bar split by value, the default's part plain and the rest in the
     title color, with how many installs moved off the default. A section's settings that
     everyone left at the default fold into one line. A key the map lacks shows under Other,
     by its key, with no default marked. */
  var SETTINGS_MAP = window.DM_USAGE_SETTINGS || { sections: [], keys: {} };
  var SETTINGS_ORDER = Object.keys(SETTINGS_MAP.keys);
  function settingRows() {
    var by = {}, prevBy = {};
    usage.data.shares.forEach(function (r) { (by[r.key] = by[r.key] || []).push(r); });
    if (usage.prev) usage.prev.shares.forEach(function (r) { (prevBy[r.key] = prevBy[r.key] || []).push(r); });
    var total = function (list) { return list.reduce(function (n, r) { return n + r.n; }, 0); };
    return Object.keys(by).map(function (k) {
      var meta = SETTINGS_MAP.keys[k] || null, def = meta ? meta.def : [];
      var vals = by[k].slice().sort(function (a, b) { return b.n - a.n; });
      var was = {}, pt = total(prevBy[k] || []);
      (prevBy[k] || []).forEach(function (r) { was[String(r.value)] = r.n / pt; });
      var isDef = function (v) { return def.indexOf(String(v)) >= 0; };
      return {
        key: k, meta: meta, vals: vals, total: total(vals), isDef: isDef, was: pt ? was : null,
        changed: def.length ? total(vals.filter(function (r) { return !isDef(r.value); })) : null,
        section: meta ? meta.section : s("dashSettingsOther"),
      };
    });
  }
  function valueName(r, v) {
    if (v == null) return "–";
    if (v === "other") return s("dashValOther");
    if (v === "user") return s("dashValUser");
    return (r.meta && r.meta.options[v]) || String(v);
  }
  function settingRow(r) {
    var row = el("div", "dm-dash__set");
    var head = el("div", "dm-dash__sethead");
    var name = el("span", "dm-dash__setname", r.meta ? r.meta.label : r.key);
    name.title = r.key;
    head.appendChild(name);
    if (r.changed != null) {
      var ch = el("span", "dm-dash__setchanged", s("dashChanged", { pct: pct(r.changed / r.total) }));
      if (r.changed) ch.classList.add("is-moved");
      head.appendChild(ch);
    }
    row.appendChild(head);
    var bar = el("div", "dm-dash__setbar"), vals = el("div", "dm-dash__setvals"), shade = 0;
    r.vals.forEach(function (v) {
      var def = r.isDef(v.value), cls = def ? "is-def" : "dm-ser-" + Math.min(shade++, SERIES - 1);
      var share = r.total ? v.n / r.total : 0;
      var seg = el("span", "dm-dash__seg " + cls);
      seg.style.flexGrow = String(v.n);
      seg.title = valueName(r, v.value) + ": " + fmtCount(v.n) + " (" + pct(share) + ")";
      bar.appendChild(seg);
      var item = el("span", "dm-dash__setval" + (def ? " is-def" : ""));
      item.appendChild(el("span", "dm-dash__swatch " + cls));
      item.appendChild(el("span", "dm-dash__valname", valueName(r, v.value)));
      if (def) item.appendChild(el("span", "dm-dash__deftag", s("dashDefault")));
      var text = pct(share) + " · " + fmtCount(v.n);
      if (r.was) {
        var pts = (share - (r.was[String(v.value)] || 0)) * 100;
        if (Math.abs(pts) >= 1) text += " · " + arrow(pts) + Math.abs(pts).toFixed(0);
      }
      item.appendChild(el("span", "dm-dash__valpct", text));
      vals.appendChild(item);
    });
    row.appendChild(bar);
    row.appendChild(vals);
    return row;
  }
  function renderShares() {
    var host = $("[data-dm-usage-shares]");
    host.textContent = "";
    var rep = weekReports(), prev = usage.prev && usage.prev.reports ? usage.prev : null;
    $("[data-dm-shares-lead]").textContent = prev
      ? s("dashSetLead", { n: fmtCount(rep), week: prev.week })
      : s("dashSetLeadNoPrev", { n: fmtCount(rep) });
    var rows = settingRows();
    if (!rows.length) { host.appendChild(el("p", "dm-empty", s("usageNone"))); return; }
    var rank = function (r) { var i = SETTINGS_ORDER.indexOf(r.key); return i < 0 ? 1e6 : i; };

    // First, the settings people moved off the default most.
    var top = rows.filter(function (r) { return r.changed; })
      .sort(function (a, b) { return b.changed / b.total - a.changed / a.total || rank(a) - rank(b); }).slice(0, 6);
    if (top.length) {
      var lead = el("section", "dm-dash__setsec dm-dash__setsec--top");
      lead.appendChild(el("h4", "dm-dash__sechead", s("dashMostChanged")));
      var grid = el("div", "dm-dash__setgrid dm-dash__setgrid--top");
      top.forEach(function (r) { grid.appendChild(settingRow(r)); });
      lead.appendChild(grid);
      host.appendChild(lead);
    }

    // The sections flow down balanced columns, so a short one leaves no hole beside it.
    var cols = el("div", "dm-dash__setcols");
    host.appendChild(cols);
    SETTINGS_MAP.sections.concat([s("dashSettingsOther")]).forEach(function (sec) {
      var inSec = rows.filter(function (r) { return r.section === sec; }).sort(function (a, b) { return rank(a) - rank(b) || (a.key < b.key ? -1 : 1); });
      if (!inSec.length) return;
      var moved = inSec.filter(function (r) { return r.changed !== 0; });
      var still = inSec.filter(function (r) { return r.changed === 0; });
      var box = el("section", "dm-dash__setsec");
      var head = el("div", "dm-dash__sechead");
      head.appendChild(el("h4", null, sec));
      head.appendChild(el("span", "dm-dash__seccount", s("dashSecCount", { n: inSec.length - still.length, of: inSec.length })));
      box.appendChild(head);
      if (moved.length) {
        var grid = el("div", "dm-dash__setgrid");
        moved.forEach(function (r) { grid.appendChild(settingRow(r)); });
        box.appendChild(grid);
      }
      if (still.length) {
        box.appendChild(el("p", "dm-dash__still", s("dashAllDefault", {
          names: still.map(function (r) { return r.meta ? r.meta.label : r.key; }).join(" · "),
        })));
      }
      cols.appendChild(box);
    });
  }

  // ── Inbox summary: tiles, posts per week, open bugs per version ──
  function paintInboxSummary() {
    if (!inbox.posts) return;
    var open = inbox.posts.filter(function (p) { return !DONE[p.state]; });
    var tiles = $("[data-dm-inbox-tiles]");
    tiles.textContent = "";
    tile(tiles, s("tileWaitingTitle"), fmtCount(inbox.posts.filter(isWaiting).length));
    tile(tiles, s("tileOpenBugs"), fmtCount(open.filter(function (p) { return p.kind === "issue"; }).length));
    tile(tiles, s("tileOpenIdeas"), fmtCount(open.filter(function (p) { return p.kind === "suggestion"; }).length));

    var WEEKS = 12, now = Date.now() / 1000, labels = [], bugs = [], ideas = [];
    for (var k = WEEKS - 1; k >= 0; k--) {
      var hi = now - k * 7 * 86400, lo = hi - 7 * 86400;
      var inWeek = inbox.posts.filter(function (p) { return p.created_at >= lo && p.created_at < hi; });
      labels.push(s("dashWeekOf", { date: fmtUnix(lo) }));
      bugs.push(inWeek.filter(function (p) { return p.kind === "issue"; }).length);
      ideas.push(inWeek.filter(function (p) { return p.kind === "suggestion"; }).length);
    }
    columns($("[data-dm-inbox-weekly]"), labels, [
      { label: s("inboxKind_issue"), cls: "dm-ser-0", values: bugs },
      { label: s("inboxKind_suggestion"), cls: "dm-ser-2", values: ideas },
    ], null, s("dashPostsWeekly"));

    var byV = {};
    open.forEach(function (p) {
      if (p.kind !== "issue") return;
      var v = (p.meta && p.meta.version) || p.version || "–";
      byV[v] = (byV[v] || 0) + 1;
    });
    var bugsOpen = Object.keys(byV).reduce(function (n, v) { return n + byV[v]; }, 0);
    statTable($("[data-dm-inbox-versions]"), {
      id: "inboxVersions",
      head: [s("usageVersion"), s("usageShare"), s("tileOpenBugs")],
      rows: Object.keys(byV).sort(cmpVersionDesc).map(function (v) {
        return [v === "all" ? s("ticketVersionAll") : v === "–" ? v : "v" + v, shareCell(byV[v], bugsOpen), byV[v]];
      }),
    });
  }

  // ── Boot ───────────────────────────────────────────────────────
  $all("[data-s]").forEach(function (n) { n.textContent = s(n.getAttribute("data-s")); });
  $all("[data-hint]").forEach(function (n) { n.title = s(n.getAttribute("data-hint")); });
  var badge = $("[data-dm-mock]");
  if (badge) badge.hidden = !MOCK;
  watchOwner();
})();

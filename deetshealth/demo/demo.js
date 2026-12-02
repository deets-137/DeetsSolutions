/* DeetsHealth demo page (DeetsHealth repo: docs/ops/PUBLIC-DEMO.md §11).

   The frame holds the console's shell build (app/, copied by `npm run shell:publish` in the
   DeetsHealth repo). The shell keeps a visitor's changes in this site's localStorage under
   `deets.health.shell`; the role picked here is `deets.health.shell.role`, which the shell
   reads as the visitor's role. The frame is same-origin, so both sides share that storage. */
(function () {
  "use strict";
  var S = window.DHD_STRINGS || {};
  var root = document.querySelector("[data-dhd]");
  if (!root) return;

  var STORE = "deets.health.shell";
  var ROLE = "deets.health.shell.role";

  // ── Copy ──
  root.querySelectorAll("[data-s]").forEach(function (el) { el.textContent = S[el.dataset.s] || ""; });
  root.querySelectorAll("[data-s-title]").forEach(function (el) { el.setAttribute("title", S[el.dataset.sTitle] || ""); });

  var app = root.querySelector("[data-dhd-app]");
  var reload = function () { if (app && app.contentWindow) app.contentWindow.location.reload(); };

  // ── The role: the shell's `/agent/me` answers with it, so the console's walls follow ──
  var pick = root.querySelector("[data-dhd-role]");
  if (pick) {
    var roles = S.roles || {};
    Object.keys(roles).forEach(function (id) { pick.add(new Option(roles[id], id)); });
    var now = "deets";
    try { now = localStorage.getItem(ROLE) || "deets"; } catch (e) {}
    pick.value = roles[now] ? now : "deets";
    pick.addEventListener("change", function () {
      try { localStorage.setItem(ROLE, pick.value); } catch (e) {}
      reload();
    });
  }

  // ── Start over: the shell's store and role only; the console's look and the site's stay ──
  var reset = root.querySelector("[data-dhd-reset]");
  if (reset) reset.addEventListener("click", function () {
    if (!window.confirm(S.resetAsk || "")) return;
    try {
      localStorage.removeItem(STORE);
      localStorage.removeItem(ROLE);
    } catch (e) {}
    if (pick) pick.value = "deets";
    reload();
  });
})();

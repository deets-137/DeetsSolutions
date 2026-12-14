/* Home — the SOTD hub, live card teasers, and the side strips.
   Reads the same generated JSONs the journal pages render
   (sotd/songs.json, movies/movies.json) plus portfolio/index.html
   for the project strip. Purely additive: if a fetch fails, the
   static fallback copy simply stays (and the SOTD hub never shows,
   leaving the plain fallback card in the side stack).

   NOTE: the shared-audio preview and cover-fallback patterns are
   deliberately duplicated from sotd/sotd.js (same convention as the
   toolbar kit) — fix a bug there, mirror it here. */
(function () {
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function fill(key, text) {
    var e = document.querySelector('[data-live="' + key + '"]');
    if (e && text) e.textContent = text;
  }

  function latestBy(list, dateKey) {
    return list.reduce(function (best, item) {
      var d = item[dateKey] || "";
      return !best || d > (best[dateKey] || "") ? item : best;
    }, null);
  }

  function stars(rating) {
    if (typeof rating !== "number") return "";
    return "★".repeat(Math.floor(rating)) + (rating % 1 ? "½" : "");
  }

  var MONTHS = ["January", "February", "March", "April", "May", "June",
                "July", "August", "September", "October", "November", "December"];

  function ordinal(n) {
    var t = n % 100;
    if (t >= 11 && t <= 13) return n + "th";
    return n + (["th", "st", "nd", "rd"][n % 10] || "th");
  }

  // "2026-06-29" -> "June 29th, 2026". Parsed from the string parts (not
  // new Date) so a UTC date never shifts a day in the local timezone.
  function prettyDate(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || "");
    if (!m) return iso || "";
    var mo = +m[2];
    if (mo < 1 || mo > 12) return iso;
    return MONTHS[mo - 1] + " " + ordinal(+m[3]) + ", " + m[1];
  }

  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function todayISO() {
    var d = new Date();
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }

  /* ── SOTD hub ──────────────────────────────────────────────────
     The showcase column: hero (latest pick), stat chips, and a cover
     calendar where clicking a day loads that day's song into the hero.
     Deets-only on purpose — friends' picks stay behind the journal's
     vanity gate, so the home page can't leak them. Returns false when
     it can't build, which leaves the fallback card visible. */
  function initHub(songs) {
    var hub = document.querySelector("[data-sotd-hub]");
    if (!hub) return false;

    var picks = songs.filter(function (s) {
      return s.author === "Deets" && /^\d{4}-\d{2}-\d{2}$/.test(s.date || "");
    });
    if (!picks.length) return false;

    // One pick per day: on multi-post days the latest post wins.
    var byDate = {};
    picks.forEach(function (p) {
      var cur = byDate[p.date];
      if (!cur || (p.posted_at || "") > (cur.posted_at || "")) byDate[p.date] = p;
    });
    var dates = Object.keys(byDate).sort();
    var latestDate = dates[dates.length - 1];
    var TODAY = todayISO();

    /* One <audio> for the hub, same contract as the journal: starting a
       new preview stops the one already playing. */
    var audio = new Audio();
    var playingBtn = null;
    audio.addEventListener("ended", resetPlaying);
    function resetPlaying() {
      if (playingBtn) {
        playingBtn.classList.remove("is-playing");
        playingBtn.setAttribute("aria-label", "Play preview");
        playingBtn.textContent = "►";
        playingBtn = null;
      }
    }
    function togglePreview(btn, url) {
      if (playingBtn === btn) { audio.pause(); resetPlaying(); return; }
      resetPlaying();
      audio.src = url;
      audio.play().catch(function () { resetPlaying(); });
      playingBtn = btn;
      btn.classList.add("is-playing");
      btn.setAttribute("aria-label", "Pause preview");
      btn.textContent = "❚❚";
    }

    // Cover with monogram fallback, mirroring sotd.js buildCover.
    function buildCover(song) {
      var cover = el("div", "song__cover");
      var initial = (song.track_name || "?").trim().charAt(0).toUpperCase() || "?";
      cover.appendChild(el("span", "song__mono", initial));
      if (song.artwork_url) {
        var img = el("img", "song__art");
        img.alt = song.album ? song.track_name + " — " + song.album : song.track_name;
        img.addEventListener("load", function () { cover.classList.add("has-art"); });
        img.addEventListener("error", function () { img.remove(); });
        // The page's largest picture: fetched first, at the size it is drawn
        // (12rem, growing to a third of the hero on a wide screen, about
        // 16rem at most; or the column's width once the hero stacks).
        img.fetchPriority = "high";
        img.sizes = "(max-width: 30rem) 100vw, 16rem";
        img.srcset = DeetsCovers.srcset(song.artwork_url);
        img.src = song.artwork_url;
        cover.appendChild(img);
      }
      if (song.preview_url) {
        var play = el("button", "song__play", "►");
        play.type = "button";
        play.setAttribute("aria-label", "Play preview");
        play.addEventListener("click", function () { togglePreview(play, song.preview_url); });
        cover.appendChild(play);
      }
      return cover;
    }

    // ── Hero ────────────────────────────────────────────────────
    var heroBox = hub.querySelector("[data-hub-hero]");
    function renderHero(song) {
      resetPlaying();
      audio.pause();
      heroBox.textContent = "";
      heroBox.appendChild(buildCover(song));

      var d = el("div", "sotd-hub__details");
      d.appendChild(el("p", "sotd-hub__when",
        song.date === TODAY ? "Today's pick" : prettyDate(song.date)));
      var track = el("h3", "sotd-hub__track", song.track_name || "(unresolved link)");
      track.title = song.track_name || "";
      d.appendChild(track);
      // Every line is always there (empty if the song lacks it), so the
      // hero is one height for every song (index.html, the hub's note)
      var artist = el("p", "sotd-hub__artist", song.artist_name || " ");
      artist.title = song.artist_name || "";
      d.appendChild(artist);
      var albumParts = [];
      if (song.album) albumParts.push(song.album);
      if (song.release_year) albumParts.push(song.release_year);
      var album = el("p", "sotd-hub__album", albumParts.join(" · ") || " ");
      album.title = albumParts.join(" · ");
      d.appendChild(album);

      var tags = el("div", "song__tags");
      if (song.genre) tags.appendChild(el("span", "song__chip", song.genre));
      if (song.duration) tags.appendChild(el("span", "song__chip song__chip--soft", song.duration));
      if (!tags.childNodes.length) tags.appendChild(el("span", "song__chip is-ghost", " "));
      d.appendChild(tags);

      var links = el("div", "song__links");
      if (song.apple_music_url) {
        var am = el("a", "song__link", "Apple Music");
        am.href = song.apple_music_url; am.target = "_blank"; am.rel = "noopener";
        links.appendChild(am);
      } else if (song.url) {
        var src = el("a", "song__link", "Listen");
        src.href = song.url; src.target = "_blank"; src.rel = "noopener";
        links.appendChild(src);
      }
      if (!links.childNodes.length) links.appendChild(el("span", "song__link is-ghost", " "));
      d.appendChild(links);
      heroBox.appendChild(d);
    }

    // ── Stat chips: pick count, streak, top genre ───────────────
    var statsBox = hub.querySelector("[data-hub-stats]");
    if (statsBox) {
      statsBox.textContent = "";                       // the skeleton's chip
      statsBox.appendChild(el("span", "song__chip", picks.length + " picks"));

      // Streak: consecutive days with a pick, counting back from the
      // latest pick (so a not-yet-posted today doesn't zero it out).
      var streak = 0;
      var cursor = /^(\d{4})-(\d{2})-(\d{2})$/.exec(latestDate);
      var cd = new Date(+cursor[1], +cursor[2] - 1, +cursor[3]);
      while (byDate[cd.getFullYear() + "-" + pad2(cd.getMonth() + 1) + "-" + pad2(cd.getDate())]) {
        streak++;
        cd.setDate(cd.getDate() - 1);
      }
      if (streak > 1) statsBox.appendChild(el("span", "song__chip song__chip--soft", streak + "-day streak"));

      // Genre leaderboard — the top three by pick count, ranked.
      var counts = {};
      picks.forEach(function (p) { if (p.genre) counts[p.genre] = (counts[p.genre] || 0) + 1; });
      Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; })
        .slice(0, 3)
        .forEach(function (g, i) {
          statsBox.appendChild(el("span", "song__chip song__chip--soft",
            "#" + (i + 1) + " " + g + " · " + counts[g]));
        });
    }

    // ── Calendar ────────────────────────────────────────────────
    var calBox = hub.querySelector("[data-hub-cal]");
    var calGrid = hub.querySelector("[data-cal-grid]");
    var calLabel = hub.querySelector("[data-cal-label]");
    var prevBtn = hub.querySelector("[data-cal-prev]");
    var nextBtn = hub.querySelector("[data-cal-next]");
    var selectedDate = latestDate;

    /* Hover card — one shared element, filled and positioned over the
       hovered/focused day (popover material, like the toolbar pops).
       Delegated from the grid so month re-renders need no rebinding. */
    var tip = el("div", "sotd-cal__tip");
    tip.hidden = true;
    tip.setAttribute("aria-hidden", "true");
    var tipDate = el("p", "sotd-cal__tip-date");
    var tipTrack = el("p", "sotd-cal__tip-track");
    var tipArtist = el("p", "sotd-cal__tip-artist");
    var tipMeta = el("p", "sotd-cal__tip-meta");
    tip.appendChild(tipDate);
    tip.appendChild(tipTrack);
    tip.appendChild(tipArtist);
    tip.appendChild(tipMeta);
    calBox.appendChild(tip);

    function showTip(btn) {
      var pick = byDate[btn.getAttribute("data-date")];
      if (!pick) return;
      tipDate.textContent = prettyDate(pick.date);
      tipTrack.textContent = pick.track_name || "(unresolved link)";
      tipArtist.textContent = pick.artist_name || "";
      tipArtist.hidden = !pick.artist_name;
      var meta = [];
      if (pick.genre) meta.push(pick.genre);
      if (pick.duration) meta.push(pick.duration);
      if (pick.release_year) meta.push(pick.release_year);
      tipMeta.textContent = meta.join(" · ");
      tipMeta.hidden = !meta.length;
      tip.hidden = false;
      // Above the cell, centered, clamped to the calendar box; flips below
      // when the top row would push it out.
      var box = calBox.getBoundingClientRect();
      var r = btn.getBoundingClientRect();
      var left = r.left - box.left + r.width / 2 - tip.offsetWidth / 2;
      left = Math.max(0, Math.min(left, box.width - tip.offsetWidth));
      var top = r.top - box.top - tip.offsetHeight - 6;
      if (top < 0) top = r.bottom - box.top + 6;
      tip.style.left = left + "px";
      tip.style.top = top + "px";
    }
    function hideTip() { tip.hidden = true; }
    calGrid.addEventListener("mouseover", function (e) {
      var b = e.target.closest && e.target.closest("button.sotd-cal__day");
      if (b) showTip(b); else hideTip();
    });
    calGrid.addEventListener("mouseleave", hideTip);
    calGrid.addEventListener("focusin", function (e) {
      var b = e.target.closest && e.target.closest("button.sotd-cal__day");
      if (b) showTip(b); else hideTip();
    });
    calGrid.addEventListener("focusout", hideTip);

    // View month starts at the latest pick; nav is clamped to the months
    // that hold picks (plus the current month, so "today" is reachable).
    var view = { y: +latestDate.slice(0, 4), m: +latestDate.slice(5, 7) };
    var minKey = dates[0].slice(0, 7);
    var maxKey = TODAY.slice(0, 7) > latestDate.slice(0, 7) ? TODAY.slice(0, 7) : latestDate.slice(0, 7);
    function viewKey() { return view.y + "-" + pad2(view.m); }

    function markSelection() {
      calGrid.querySelectorAll("button.sotd-cal__day").forEach(function (b) {
        var on = b.getAttribute("data-date") === selectedDate;
        b.classList.toggle("is-selected", on);
        b.setAttribute("aria-pressed", String(on));
      });
    }

    function renderCal() {
      hideTip();
      calLabel.textContent = MONTHS[view.m - 1] + " " + view.y;
      prevBtn.disabled = viewKey() <= minKey;
      nextBtn.disabled = viewKey() >= maxKey;
      calGrid.textContent = "";
      ["S", "M", "T", "W", "T", "F", "S"].forEach(function (d) {
        calGrid.appendChild(el("span", "sotd-cal__dow", d));
      });
      var lead = new Date(view.y, view.m - 1, 1).getDay();
      for (var i = 0; i < lead; i++) {
        calGrid.appendChild(el("span", "sotd-cal__day sotd-cal__day--blank"));
      }
      var days = new Date(view.y, view.m, 0).getDate();
      for (var day = 1; day <= days; day++) {
        var iso = view.y + "-" + pad2(view.m) + "-" + pad2(day);
        var pick = byDate[iso];
        var cell;
        if (pick) {
          cell = el("button", "sotd-cal__day");
          cell.type = "button";
          cell.setAttribute("data-date", iso);
          // No title attr — the richer hover card covers pointer users, and
          // this label carries the same info for screen readers.
          cell.setAttribute("aria-label", prettyDate(iso) + " — " +
            (pick.track_name || "unresolved") +
            (pick.artist_name ? " by " + pick.artist_name : "") +
            (pick.genre ? " · " + pick.genre : ""));
          if (pick.artwork_url) {
            var thumb = el("img", "sotd-cal__thumb");
            thumb.loading = "lazy";
            thumb.alt = "";
            // Apple artwork URLs encode their size; ask for a thumb, not 600px.
            thumb.sizes = "5rem";
            thumb.srcset = DeetsCovers.srcset(pick.artwork_url);
            thumb.src = pick.artwork_url.replace("600x600bb", "160x160bb");
            thumb.addEventListener("error", function (e) { e.target.remove(); });
            cell.appendChild(thumb);
          }
          cell.appendChild(el("span", "sotd-cal__num", String(day)));
          cell.addEventListener("click", (function (p, d8) {
            return function () { selectedDate = d8; renderHero(p); markSelection(); };
          })(pick, iso));
        } else {
          cell = el("span", "sotd-cal__day", String(day));
        }
        if (iso === TODAY) cell.classList.add("is-today");
        calGrid.appendChild(cell);
      }
      // always six week rows, so the month never changes the hub's height
      for (var pad = lead + days; pad < 42; pad++) {
        calGrid.appendChild(el("span", "sotd-cal__day sotd-cal__day--blank"));
      }
      markSelection();
    }

    function step(dir) {
      view.m += dir;
      if (view.m < 1) { view.m = 12; view.y--; }
      if (view.m > 12) { view.m = 1; view.y++; }
      renderCal();
      DeetsCovers.reveal(calGrid, ".sotd-cal__day");
    }
    prevBtn.addEventListener("click", function () { step(-1); });
    nextBtn.addEventListener("click", function () { step(1); });

    // ── Liner notes — journal-wide fun stats ────────────────────
    // Each fact only renders when it has something worth saying. The
    // block always keeps FACT_SLOTS slots, one line each, so it is one
    // height whatever clears (index.html, the hub's note); an unused slot
    // stays as an unseen placeholder.
    var FACT_SLOTS = 6;
    var factsBox = hub.querySelector("[data-hub-facts]");
    if (factsBox) {
      factsBox.textContent = "";                       // the skeleton's slots
      function slot(label, value, note, ghost) {
        var f = el("div", "sotd-fact" + (ghost ? " is-ghost" : ""));
        [["label", label], ["value", value], ["note", note]].forEach(function (p) {
          var s = el("span", "sotd-fact__" + p[0], p[1] || " ");
          if (p[1]) s.title = p[1];
          f.appendChild(s);
        });
        factsBox.appendChild(f);
      }
      function fact(label, value, note) {
        if (factsBox.childNodes.length < FACT_SLOTS) slot(label, value, note, false);
      }
      function topOf(counts) {
        var best = null;
        Object.keys(counts).forEach(function (k) {
          if (!best || counts[k] > counts[best]) best = k;
        });
        return best;
      }
      // "2026-03-04" -> "Mar 4th" (the journal is young; years would be noise).
      function shortDate(iso) {
        return MONTHS[+iso.slice(5, 7) - 1].slice(0, 3) + " " + ordinal(+iso.slice(8, 10));
      }

      // Most featured artist.
      var artistCounts = {};
      picks.forEach(function (p) {
        if (p.artist_name) artistCounts[p.artist_name] = (artistCounts[p.artist_name] || 0) + 1;
      });
      var topArtist = topOf(artistCounts);
      if (topArtist && artistCounts[topArtist] > 1) {
        fact("Most featured", topArtist, artistCounts[topArtist] + " picks");
      }

      // On repeat — the album with the most picks, or bragging rights if none.
      var albumCounts = {}, albumNames = {};
      picks.forEach(function (p) {
        if (!p.album) return;
        var key = p.album + "|" + (p.artist_name || "");
        albumCounts[key] = (albumCounts[key] || 0) + 1;
        albumNames[key] = p.album;
      });
      var topAlbum = topOf(albumCounts);
      if (topAlbum && albumCounts[topAlbum] > 1) {
        fact("On repeat", albumNames[topAlbum],
          albumCounts[topAlbum] === 2 ? "picked twice" : "picked " + albumCounts[topAlbum] + " times");
      } else if (topAlbum) {
        fact("On repeat", "Nothing yet", picks.length + " picks, zero repeats");
      }

      // Genre × weekday — the strongest day/genre association, if any day
      // has enough picks (8+) and its top genre carries a third of them.
      var DAY_FULL = { Sun: "Sunday", Mon: "Monday", Tue: "Tuesday", Wed: "Wednesday",
                       Thu: "Thursday", Fri: "Friday", Sat: "Saturday" };
      var byDay = {};
      picks.forEach(function (p) {
        if (!p.day || !p.genre) return;
        var d = byDay[p.day] || (byDay[p.day] = { total: 0, genres: {} });
        d.total++;
        d.genres[p.genre] = (d.genres[p.genre] || 0) + 1;
      });
      var pattern = null;
      Object.keys(byDay).forEach(function (day) {
        var d = byDay[day];
        if (d.total < 8) return;
        var g = topOf(d.genres);
        var share = d.genres[g] / d.total;
        if (share >= 1 / 3 && (!pattern || share > pattern.share)) {
          pattern = { day: day, genre: g, n: d.genres[g], total: d.total, share: share };
        }
      });
      if (pattern) {
        fact("Pattern found", pattern.genre + " " + DAY_FULL[pattern.day] + "s",
          pattern.n + " of " + pattern.total + " " + DAY_FULL[pattern.day] + " picks");
      }

      // Longest streak of consecutive days, with its range.
      var best = null, run = null;
      dates.forEach(function (iso) {
        if (run) {
          var next = new Date(+run.end.slice(0, 4), +run.end.slice(5, 7) - 1, +run.end.slice(8, 10));
          next.setDate(next.getDate() + 1);
          var nextIso = next.getFullYear() + "-" + pad2(next.getMonth() + 1) + "-" + pad2(next.getDate());
          if (iso === nextIso) { run.end = iso; run.n++; }
          else run = { start: iso, end: iso, n: 1 };
        } else {
          run = { start: iso, end: iso, n: 1 };
        }
        if (!best || run.n > best.n) best = { start: run.start, end: run.end, n: run.n };
      });
      if (best && best.n > 1) {
        fact("Longest streak", best.n + " days",
          shortDate(best.start) + " – " + shortDate(best.end));
      }

      // Favorite era — the modal release decade.
      var decades = {};
      picks.forEach(function (p) {
        if (p.release_year) {
          var dec = Math.floor(p.release_year / 10) * 10 + "s";
          decades[dec] = (decades[dec] || 0) + 1;
        }
      });
      var topDecade = topOf(decades);
      if (topDecade) fact("Favorite era", topDecade, decades[topDecade] + " picks");

      // Hot off the press — picked within a week of release.
      var fresh = 0;
      picks.forEach(function (p) {
        if (!p.release_date) return;
        var gap = (Date.parse(p.date) - Date.parse(p.release_date)) / 86400000;
        if (gap >= 0 && gap <= 7) fresh++;
      });
      if (fresh) {
        fact("Hot off the press", fresh + (fresh === 1 ? " pick" : " picks"),
          "within a week of release");
      }

      while (factsBox.childNodes.length < FACT_SLOTS) slot("", "", "", true);
    }

    renderHero(byDate[latestDate]);
    renderCal();
    hub.removeAttribute("data-hub-pending");
    // The hero shows at once (it is the page's first picture); the
    // calendar's covers wait and wave in, measured now the hub has a box.
    DeetsCovers.reveal(calGrid, ".sotd-cal__day");
    return true;
  }

  // no songs to show: the skeleton folds away (the nav still has SOTD)
  function dropHub() {
    var hub = document.querySelector("[data-sotd-hub]");
    if (hub && hub.hasAttribute("data-hub-pending")) hub.hidden = true;
  }
  fetch("sotd/songs.json")
    .then(function (r) { return r.json(); })
    .then(function (data) {
      try { if (!initHub(data.songs || [])) dropHub(); }
      catch (e) { dropHub(); throw e; }
      // the Ocean sea's glow takes today's cover from this list (controls.js)
      if (window.DeetsAppearance && DeetsAppearance.offerSotd) DeetsAppearance.offerSotd(data.songs);
    })
    .catch(function () { dropHub(); });

  /* ── Side strips ───────────────────────────────────────────────
     Each side card carries a sideways-scrolling strip of that tab's
     real cards, newest on the left, so a visitor gets a taste before
     clicking through. Each strip holds its row from the first paint with
     one invisible ghost card (index.html), so nothing below it jumps when
     the cards land; the cards then wave in once the first screen's covers
     are ready. A strip with nothing to show folds away. */
  var STRIP_MAX = 12;
  function stripFor(key) { return document.querySelector('[data-strip="' + key + '"]'); }
  function showStrip(key, cards) {
    var strip = stripFor(key);
    if (!strip) return;
    if (!cards.length) { dropStrip(key); return; }
    strip.textContent = "";
    cards.forEach(function (c) { strip.appendChild(c); });
    DeetsCovers.reveal(strip, ".song, .project");
  }
  function dropStrip(key) {
    var strip = stripFor(key);
    if (strip) strip.hidden = true;
  }

  /* Film card — the DOM movies/movies.js builds (.song.movie), cut for a
     poster-width column: no review, the chip row always present, and the
     footer is one line — short watched date left, Letterboxd right — so
     every card in the strip lands at the same height (the title clamps
     to two lines; its title attr carries the whole name). Deliberately
     duplicated, same convention as the audio preview above — fix a bug
     there, mirror it here. */
  function seenDate(m) { return m.watched_date || m.logged_date || null; }
  // "2026-08-28" -> "Aug 28, 2026"
  function shortDate(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || "");
    if (!m) return iso || "";
    return MONTHS[+m[2] - 1].slice(0, 3) + " " + (+m[3]) + ", " + m[1];
  }
  function buildMovieCard(movie) {
    var card = el("article", "song movie");
    var cover = el("div", "song__cover");
    var initial = (movie.name || "?").trim().charAt(0).toUpperCase() || "?";
    cover.appendChild(el("span", "song__mono", initial));
    if (movie.poster_url) {
      card.classList.add("movie--poster");
      var img = el("img", "song__art");
      img.loading = "lazy";
      img.alt = movie.name + " poster";
      img.addEventListener("load", function () { cover.classList.add("has-art"); });
      img.addEventListener("error", function () { img.remove(); card.classList.remove("movie--poster"); });
      img.sizes = "14rem";   // the strip's widest card: 11rem, growing to ~14rem (main.css, .home-strip)
      img.srcset = DeetsCovers.srcset(movie.poster_url);
      img.src = movie.poster_url;
      cover.appendChild(img);
    }
    card.appendChild(cover);

    var body = el("div", "song__body");
    var head = el("div", "song__head");
    var nameEl = el("h3", "song__track", movie.name);
    nameEl.title = movie.name;
    head.appendChild(nameEl);
    if (movie.year) head.appendChild(el("p", "song__artist", String(movie.year)));
    body.appendChild(head);

    var tags = el("div", "song__tags");
    if (movie.rating != null)
      tags.appendChild(el("span", "song__genre song__chip movie__stars", stars(movie.rating)));
    if (movie.liked)
      tags.appendChild(el("span", "song__len song__chip movie__liked", "♥ Liked"));
    if (movie.rewatch)
      tags.appendChild(el("span", "song__chip song__chip--soft",
        movie.watch_count > 1 ? "↻ ×" + movie.watch_count : "↻ Rewatch"));
    body.appendChild(tags);

    var foot = el("div", "song__foot");
    var when = el("span", "song__date", shortDate(seenDate(movie)));
    when.title = "Watched " + prettyDate(seenDate(movie));
    foot.appendChild(when);
    if (movie.uri) {
      var lb = el("a", "song__link", "Letterboxd");
      lb.href = movie.uri; lb.target = "_blank"; lb.rel = "noopener";
      foot.appendChild(lb);
    }
    body.appendChild(foot);
    card.appendChild(body);
    return card;
  }

  fetch("movies/movies.json")
    .then(function (r) { return r.json(); })
    .then(function (data) {
      var movies = (data.movies || []).filter(function (m) {
        return m.status === "watched";
      });
      var last = latestBy(movies, "watched_date");
      if (!last) { dropStrip("movies"); return; }
      var s = stars(last.rating);
      fill(
        "movies",
        movies.length + " films · latest: " + last.name +
          " (" + last.year + ")" + (s ? " " + s : "") + " →"
      );
      // Strip: most recently watched first (the journal's default sort).
      var recent = movies.slice().sort(function (a, b) {
        return (seenDate(b) || "") > (seenDate(a) || "") ? 1 : -1;
      }).slice(0, STRIP_MAX);
      showStrip("movies", recent.map(buildMovieCard));
    })
    .catch(function () { dropStrip("movies"); });

  /* Project strip — the portfolio is static HTML, so the cards are lifted
     straight out of portfolio/index.html (one source of truth: edit a
     project there and the strip follows). Order comes from
     portfolio/projects.json — each project's last-commit date, pulled
     from GitHub by scripts/build-project-dates.py on the nightly job —
     newest first; a project with no date keeps page order at the end,
     and if that JSON is missing the strip is simply in page order. */
  Promise.all([
    fetch("portfolio/index.html").then(function (r) { return r.text(); }),
    fetch("portfolio/projects.json")
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; })
  ])
    .then(function (got) {
      var doc = new DOMParser().parseFromString(got[0], "text/html");
      var dates = (got[1] && got[1].projects) || {};
      var items = [];
      doc.querySelectorAll(".project").forEach(function (p, i) {
        var nameEl = p.querySelector(".project__name");
        var name = nameEl ? nameEl.textContent.trim().replace(/\s+/g, " ") : "";
        var info = dates[name];
        items.push({ node: p, order: i, updated: info ? info.updated : "" });
      });
      items.sort(function (a, b) {
        return a.updated === b.updated ? a.order - b.order : (a.updated > b.updated ? -1 : 1);
      });
      // Each card gets a one-line footer — last-commit date left, the
      // card's own links right — so the strip's cards share one anatomy.
      showStrip("cool", items.slice(0, STRIP_MAX).map(function (it, i) {
        var card = document.importNode(it.node, true);
        // Every card's link reads "GitHub ↗", so a screen reader hears the
        // project's name with it: the link's own words, then the card's title.
        var nameEl = card.querySelector(".project__name");
        if (nameEl) {
          nameEl.id = "strip-cool-" + i;
          card.querySelectorAll(".project__link").forEach(function (a, j) {
            a.id = "strip-cool-" + i + "-link-" + j;
            a.setAttribute("aria-labelledby", a.id + " " + nameEl.id);
          });
        }
        var foot = el("div", "project__foot");
        var when = el("span", "project__updated", it.updated ? shortDate(it.updated) : "");
        if (it.updated) when.title = "Last commit " + prettyDate(it.updated);
        foot.appendChild(when);
        var links = card.querySelector(".project__links");
        if (links) foot.appendChild(links);
        card.appendChild(foot);
        return card;
      }));
    })
    .catch(function () { dropStrip("cool"); });

  /* DeetsMusic card — the latest release's version + date, in the DeetsMusic
     page's install-box format, read from the same route its release notes
     use (CORS allows deets.solutions and the 8787/8788 dev origins). The
     whole card links to the page. The card is in the HTML from the first
     frame with its version line's height reserved (main.css), so this only
     fills text and never moves the page; a failed fetch leaves the line
     empty and the card still links to the page. */
  function dmNumericDay(iso) {   // 9/16/2026, in UTC like the DeetsMusic page
    var d = new Date(iso);
    return isNaN(d) ? "" : d.toLocaleDateString("en-US", { month: "numeric", day: "numeric", year: "numeric", timeZone: "UTC" });
  }

  (function () {
    var card = document.querySelector("[data-dm-card]");
    if (!card) return;
    fetch("https://music-api.deets.solutions/update/deetsmusic/releases")
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        var rel = d && ((d.latest && d.latest.version && d.latest) || (Array.isArray(d.releases) && d.releases[0]));
        if (!rel) return;
        card.querySelector("[data-dm-card-ver]").textContent =
          "V" + rel.version + (rel.pub_date ? " · " + dmNumericDay(rel.pub_date) : "");
      })
      .catch(function () {});
  })();
})();

// Same-page dev harness. A single in-memory race feeds both panels.
(() => {
  "use strict";
  const E = window.PartyEngine;
  // Draft copy stays marked in the source while the playground previews clean labels.
  const S = JSON.parse(JSON.stringify(window.PARTY_STRINGS), (_, value) =>
    typeof value === "string" ? value.replace(/^\[ph\]\s*/, "") : value);
  const main = document.querySelector(".party");
  E.teams.forEach(t => main.style.setProperty("--gseat-"+t, window.DeetsColors.PRESETS[t]));
  const $ = id => document.getElementById(id);
  const list = (items, render) => items.map(render).join("");
  const options = (items, value) => list(items, (label,i) =>
    `<option value="${i}" ${value === i ? "selected" : ""}>${label}</option>`);
  const button = (id,label,cls="") => `<button id="${id}" class="${cls}" type="button">${label}</button>`;
  const sizes = [5,6,7,8,9,10,1], modes = ["pool","fixed"];
  let game = E.createGame(), active = 0, drafts = {};
  const playerName = id => `${S.teams[id%4]} · ${1+Math.floor(id/4)}`;
  const selected = () => game.players[active];
  const tickets = () => game.tickets.filter(b => b.id === active);
  const draft = () => drafts[active] ||= E.teams.map(() => ({team:active%4,amount:0}));
  const finished = () => game.phase === "final";
  const betting = () => game.phase === "bet";
  function send(action) {
    const result = E.applyAction(game, action, {rand:Math.random});
    if (result.err) return false;
    game = result.game;
    render(action.type);
    return true;
  }
  function shuffle() {
    for (const input of $("scores").querySelectorAll("input")) input.value = Math.floor(Math.random()*41)+10;
  }

  main.innerHTML = `
    <header class="dp-row"><h1>${S.name}</h1><small>${S.mock}</small></header>
    <div class="dp-layout">
      <section id="host" class="dp-box">
        <div class="dp-row"><small id="round"></small><small id="payout"></small></div>
        <div class="dp-row"><h2 id="challenge"></h2><strong id="phase" aria-live="polite"></strong></div>
        <div class="dp-field">
          <aside id="race-bets" aria-label="${S.race} · ${S.bets}"></aside>
          <div class="dp-viewport">
            <div class="dp-slider" id="slider">
              <div class="dp-track" id="track"></div>
              <form id="scores" inert>
                <h3>${S.phases.score}</h3>
                <div class="dp-scores">${list(E.teams,t=>`<label>${S.teams[t]}<input type="number" min="0" max="99999" required></label>`)}</div>
                <small>${S.scoring}</small>
              </form>
            </div>
          </div>
        </div>
        <div class="dp-commands">
          <div class="dp-actions" id="bet-actions"><small id="locked"></small>
            ${button("fill",S.fill)}${button("close",S.close,"primary")}</div>
          <div class="dp-actions" id="score-actions">${button("shuffle",S.random)}
            <button class="primary" form="scores">${S.reveal}</button></div>
          <div class="dp-actions" id="results-actions">${button("next",S.next,"primary")}</div>
          <div class="dp-win" id="final-actions" aria-live="polite"></div>
        </div>
        <div id="round-bets"></div>
      </section>
      <section class="dp-box dp-phone">
        <div class="dp-row"><strong>${S.phone}</strong><select id="player" aria-label="${S.player}"></select></div>
        <div id="phone"></div>
      </section>
    </div>
    <div class="dp-tools">
      <label>${S.size} <select id="size">${options(sizes,0)}</select></label>
      <label>${S.modeLabel} <select id="mode">${options(S.mode,0)}</select></label>
      ${button("reset",S.reset)}
    </div>
    <details><summary>${S.rules}</summary><p>${S.pool}</p><p>${S.fixed}</p><p>${S.timing}</p><p>${S.scoring}</p></details>`;

  function track(t, animate) {
    const steps = animate ? game.steps[t] : 0;
    const max = finished() ? Math.max(...game.distance) : 4 * E.rounds;
    // The centers of cells 1 and 10 sit at 5% and 95% of the lane.
    const from = 5 + 90*(game.distance[t]-steps)/(4*E.rounds);
    const to = 5 + 90*game.distance[t]/max;
    const rig = t%2 ? "happy" : "deets";
    return `<div class="dp-lane">
      <div class="dp-label" style="--team:var(--gseat-${t})"><strong>${S.teams[t]}</strong>
        <small>${game.distance[t]}${steps ? " (+"+steps+")" : ""}</small>
        ${steps ? `<small class="dp-score">${S.score} ${game.scores[t]}</small>` : ""}</div>
      <div class="dp-road">
        <div class="dp-run ${animate?"moving":""}" style="--from:${from}%;--to:${to}%" aria-hidden="true">
          <div class="walker__sprite walker__sprite--${rig} ${t>1?"inverse":""}">
            <img src="../assets/sprites/${rig}/idle_down.png" alt="">
          </div>
        </div>
      </div>
    </div>`;
  }
  function ledger() {
    const totals = S.markets.map(() => E.teams.map(() => 0));
    for (const b of game.tickets) totals[b.market][b.team] += b.amount;
    const raceMax = Math.max(1,...totals[2],...totals[3]);
    $("race-bets").innerHTML = list(E.teams,t => `
      <div class="dp-odds" style="--team:var(--gseat-${t})">
        <strong class="dp-label">${S.race}</strong>
        ${list([2,3],m => `<div title="${S.teams[t]} · ${S.markets[m]}">
          <div class="dp-row"><span>${m===2 ? S.first : S.last}</span><b>${totals[m][t]}</b></div>
          <div class="dp-meter"><i style="width:${100*totals[m][t]/raceMax}%"></i></div>
        </div>`)}
      </div>`);
    const peak = Math.max(1,...totals[0],...totals[1]);
    const unit = 10 ** Math.floor(Math.log10(peak));
    const tick = Math.max(1, Math.floor(unit / 4));
    const max = 2 * tick * Math.ceil(peak / (2 * tick));
    const axis = `<div class="dp-axis" aria-hidden="true"><span>${S.bets}</span>
      <div><b>${max}</b><b>${max/2}</b><b>0</b></div></div>`;
    function market(m) {
      return `<div class="dp-market" role="group" aria-label="${S.markets[m]}">
        ${list(totals[m],(amount,t) => `<div class="dp-bar" style="--team:var(--gseat-${t});--height:${amount/max*100}%">
          <div><i></i></div><span title="${S.teams[t]}"><span class="dp-sr">${S.teams[t]} · </span>${amount}</span>
        </div>`)}
        <strong>${S.markets[m]}</strong>
      </div>`;
    }
    $("round-bets").innerHTML = `<figure class="dp-chart" aria-label="${S.bets}">
      <figcaption>${list(S.teams,(name,t)=>`<span class="dp-label" style="--team:var(--gseat-${t})">${name}</span>`)}</figcaption>
      <div class="dp-plots">${axis}${market(0)}${axis}${market(1)}</div>
    </figure>`;
  }
  function updateFill() {
    $("fill").disabled = game.players.every(p=>p.locked || p.id===active);
  }
  function host(action) {
    const scoring = game.phase === "score";
    $("round").textContent = S.host+" · "+S.round+" "+game.round+"/"+E.rounds;
    $("payout").textContent = S.mode[modes.indexOf(game.mode)];
    $("challenge").textContent = S.games[(game.round-1)%4];
    $("phase").textContent = S.phases[game.phase];
    $("locked").textContent = S.locked+" "+game.players.filter(p=>p.locked).length+"/"+game.players.length;
    updateFill();
    for (const phase of Object.keys(S.phases)) {
      const panel = $(phase+"-actions");
      panel.inert = phase !== game.phase;
      panel.classList.toggle("active", !panel.inert);
    }
    $("slider").classList.toggle("playing", scoring);
    // Keep the team key legible even when the lanes slide out of view.
    $("race-bets").querySelectorAll(".dp-label").forEach((label,t) => {
      label.textContent = scoring ? S.teams[t] : S.race;
    });
    $("track").inert = scoring;
    $("scores").inert = !scoring;
    // Keep the closed book visible after settlement until the next betting window.
    if (betting()) ledger();
    if (!action || action === "score" || action === "next") {
      $("track").innerHTML = list(E.teams,t=>track(t,action === "score"));
    }
    $("final-actions").innerHTML = finished() ?
      `<span>${S.champions} <b>${game.champions.map(t=>S.teams[t]).join(", ")}</b></span>
       <span>${S.richest} <b>${game.richest.map(playerName).join(", ")} · ${game.players[game.richest[0]].chips}</b></span>` : "";
  }
  $("fill").onclick = () => send({type:"fill",id:active});
  $("close").onclick = () => {
    if (!selected().locked && draft().some(b=>b.amount) && !confirm(S.caution)) return;
    shuffle();
    send({type:"close"});
  };
  $("shuffle").onclick = shuffle;
  $("scores").onsubmit = e => {
    e.preventDefault();
    send({type:"score",scores:[...$("scores").querySelectorAll("input")].map(input=>input.valueAsNumber)});
  };
  $("next").onclick = () => { drafts = {}; send({type:"next"}); };

  function phone() {
    const p = selected(), open = tickets(), editing = betting() && !p.locked;
    $("phone").innerHTML = `<div class="dp-wallet">
      <div>${S.balance}<b>${p.chips}</b></div><div>${S.held}<b>${open.reduce((a,b)=>a+b.amount,0)}</b></div>
      </div>
      ${editing ? `<form id="slip">${list(draft(),(b,m)=>`
        <label for="pick${m}">${S.markets[m]}</label>
        <div class="dp-bet"><select id="pick${m}">${options(S.teams,b.team)}</select>
        <input id="bet${m}" aria-label="${S.markets[m]} · ${S.chips}" type="text" inputmode="numeric" pattern="[0-9]*" placeholder="0" autocomplete="off"></div>`)}
        <small>${S.bonus} +${Math.round(100*E.bonus(game.round))}%</small>
        <output id="left"></output><button class="primary" id="lock"></button></form>`:
        `<h3>${betting()?S.locked:S.phases[game.phase]}</h3>
        ${game.phase==="results"||finished()?`<p>${S.returned} +${p.returned} ${S.chips}</p>`:""}`}
      ${open.length?`<h3>${S.current}</h3>${list(open,b=>`<div class="dp-ticket"><small>${b.round} · ${S.markets[b.market]}</small>
        <div class="dp-row">${S.teams[b.team]}<b>${b.amount}</b></div></div>`)}`:editing?"":`<p>${S.empty}</p>`}`;
    if (!editing) return;
    function update() {
      const cost = draft().reduce((sum,b)=>sum+b.amount,0);
      const ok = draft().every(b=>Number.isSafeInteger(b.amount)&&b.amount>=0) && cost<=p.chips;
      $("left").textContent = ok ? S.funds+" · "+(p.chips-cost) : S.invalid;
      $("lock").disabled = !ok;
      $("lock").textContent = cost ? S.lock+" · "+cost : S.pass;
    }
    draft().forEach((b,m)=>{
      $("pick"+m).onchange = e => { b.team=Number(e.target.value); };
      const field = $("bet"+m);
      field.value = b.text || "";
      field.oninput = () => {
        b.text = field.value;
        b.amount = /^\d*$/.test(b.text) ? Number(b.text) : NaN;
        update();
      };
    });
    update();
    $("slip").onsubmit = e => { e.preventDefault(); send({type:"lock",id:active,bets:draft().map(({team,amount})=>({team,amount}))}); };
  }
  function render(action) {
    $("player").innerHTML = options(game.players.map(p=>playerName(p.id)),active);
    host(action);
    phone();
  }
  $("player").onchange = e => { active=Number(e.target.value); phone(); updateFill(); };
  $("reset").onclick = () => {
    if (!finished() && (game.round>1 || !betting() || game.players.some(p=>p.locked) || Object.keys(drafts).some(id=>drafts[id].some(b=>b.amount))) && !confirm(S.confirm)) return;
    game = E.createGame({size:sizes[$("size").value],mode:modes[$("mode").value]});
    active=0;
    drafts={};
    render();
  };
  render();
})();

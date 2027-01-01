import {drawingGame,drawingScores,nextTeam} from "../party/rules.mjs?v=2026-12-31d";
import bank from "./nye.mjs?v=2026-12-31";
import * as quizRules from "../party/quiz.mjs?v=2026-12-31d";
// Only /party-dev/ loads this harness. Keep the original race available for regression checks.
(() => {
  "use strict";
  const E = window.PartyEngine;
  // Draft copy stays marked in the source while the playground previews clean labels.
  const S = window.PartyLobby.S;
  const main = document.querySelector(".party");
  E.teams.forEach(t => main.style.setProperty("--gseat-"+t, window.DeetsColors.PRESETS[t]));
  if (!new URLSearchParams(location.search).has("race")) return window.partyDrawing(main,S,{drawingGame,drawingScores,nextTeam,...quizRules,
    quizView:(quiz,now,privateView)=>quizRules.quizView(quiz,now,privateView,bank)});
  const $ = id => document.getElementById(id);
  const list = (items, render) => items.map(render).join("");
  const options = (items, value) => list(items, (label,i) =>
    `<option value="${i}" ${value === i ? "selected" : ""}>${label}</option>`);
  const button = (id,label,cls="") => `<button id="${id}" class="${cls}" type="button">${label}</button>`;
  const challenges=[window.partyMath,window.partyTrivia,window.partyMemory,window.partyArt];
  let stopChallenge, countdown, captains;
  let results=[], finale, demo=false;
  const modes = ["pool","fixed"];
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
  main.innerHTML = `
    <header class="dp-row"><h1>${S.name}</h1><small>${S.mock}</small></header>
    <div class="dp-layout">
      <section id="host" class="dp-box">
        <h2 id="challenge" aria-live="polite"></h2>
        <div id="finale" hidden></div>
        <div class="dp-field">
          <div id="countdown" hidden>
            <h2 id="upcoming"></h2>
            <strong id="seconds" role="timer"></strong>
            <div id="captains" hidden></div>
          </div>
          <aside id="round-bets" aria-label="${S.roundBets}"></aside>
          <div class="dp-viewport">
            <div class="dp-slider" id="slider">
              <div class="dp-track" id="track"></div>
              <section id="math" hidden>
                <strong id="math-clock" role="timer"></strong>
                <small>${S.correct} / ${S.answered}</small>
                <div id="math-grid" tabindex="0"></div>
              </section>
              <section id="trivia" hidden></section>
              <section id="memory" hidden></section>
              <section id="art" hidden></section>
            </div>
          </div>
        </div>
        <div class="dp-footer">
          <div id="race-bets"></div>
          <div class="dp-summary">
            <div id="standings"></div>
            <strong id="advance" role="timer" hidden></strong>
            <div class="dp-commands">
              <div class="dp-actions" id="bet-actions">
                ${button("fill",S.fill)}${button("close",S.close,"primary")}</div>
              <div class="dp-actions" id="score-actions"></div>
              <div class="dp-actions" id="results-actions"></div>

            </div>
          </div>
        </div>
      </section>
      <section class="dp-box dp-phone">
        <div class="dp-row"><strong>${S.phone}</strong><select id="player" aria-label="${S.player}"></select></div>
        <div id="phone"></div>
      </section>
    </div>
    <div class="dp-tools">
      ${button("simulate",S.simulate)}
      <button type="button" id="dev-advance" hidden></button>
      <label>${S.size} <input id="size" type="number" min="1" required value="5"></label>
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
    const roundMax = Math.max(1,...totals[0],...totals[1]);
    $("round-bets").innerHTML = list(E.teams,t => `
      <div class="dp-odds" style="--team:var(--gseat-${t})">
        <strong class="dp-label">${game.phase === "score" ? S.teams[t] : S.roundBets}</strong>
        ${list([0,1],m => `<div title="${S.teams[t]} · ${S.markets[m]}">
          <div class="dp-row"><span>${m===0 ? S.first : S.last}</span><b>${totals[m][t]}</b></div>
          <div class="dp-meter"><i style="width:${100*totals[m][t]/roundMax}%"></i></div>
        </div>`)}
      </div>`);
    // Preserve the final stakes on the winner screen after the race pays out.
    if (finished()) return;
    const raceMax = Math.max(1,...totals[2],...totals[3]);
    $("race-bets").innerHTML = `<table class="dp-chart" aria-label="${S.finalBets} · ${S.chips}">
      <thead><tr><th scope="col">${S.finalBets}</th><th scope="col">${S.ordinalFirst}</th><th scope="col">${S.last}</th></tr></thead>
      <tbody>${list(E.teams,t => `<tr style="--team:var(--gseat-${t})">
        <th scope="row"><span class="dp-label">${S.teams[t]}</span></th>
        ${list([2,3],m => `<td>${totals[m][t]}
          <div class="dp-meter"><i style="width:${100*totals[m][t]/raceMax}%"></i></div>
        </td>`)}
      </tr>`)}</tbody>
    </table>`;
  }
  function standings() {
    // Stakes remain part of a player's value until their market settles.
    const values = game.players.map(p => p.chips);
    for (const b of game.tickets) values[b.id] += b.amount;
    const teams = E.teams.map(team => ({team, name:S.teams[team], value:0}));
    const players = game.players.map(({id,team}) => {
      teams[team].value += values[id];
      return {team, name:playerName(id), value:values[id]};
    });
    function board(title, rows) {
      const leaders = rows.sort((a,b) => b.value - a.value).slice(0,5);
      return `<table>
        <thead><tr><th scope="col">${title}</th><th scope="col">${S.chips}</th></tr></thead>
        <tbody>${list(leaders,({team,name,value}) => `<tr>
          <th scope="row"><span class="dp-label" style="--team:var(--gseat-${team})">${name}</span></th>
          <td>${value}</td>
        </tr>`)}</tbody>
      </table>`;
    }
    $("standings").innerHTML = board(S.topPlayers, players) + board(S.teamTotals, teams);
  }
  function updateFill() {
    $("fill").disabled = game.players.every(p=>p.locked || p.id===active);
  }
  function host(action) {
    const scoring = game.phase === "score";
    const phase = scoring ? S.games[game.round-1] : S.phases[game.phase];
    $("challenge").textContent = `${S.roomCode} | ${S.round} ${game.round} | ${phase}`;
    updateFill();
    $("finale").hidden=true;
    $("finale").replaceChildren();
    for (const phase of ["bet","score","results"]) {
      const panel = $(phase+"-actions");
      panel.inert = demo || phase !== game.phase;
      panel.classList.toggle("active", !panel.inert);
    }
    $("slider").classList.toggle("playing", scoring);
    $("track").inert = scoring;
    ledger();
    standings();
    if (demo && betting() || !action || action === "score" || action === "next") {
      $("track").innerHTML = list(E.teams,t=>track(t,action === "score"));
    }
  }
  $("fill").onclick = () => send({type:"fill",id:active});
  function pickPhones() {
    // All local seats are connected. Keep these choices through the countdown.
    if (game.round===2 && !captains) {
      captains=E.teams.map(t=>t+E.teams.length*Math.floor(Math.random()*game.size));
    }
  }
  function closeBets() {
    pickPhones();
    send({type:"close"});
  }
  function countDown(seconds, display, done) {
    clearInterval(countdown);
    const deadline=performance.now()+(demo ? E.demoMs : seconds*1000);
    let previous;
    function tick() {
      const left=Math.ceil((deadline-performance.now())/1000);
      if (left<=0) {
        clearInterval(countdown);
        done();
      } else if (left!==previous) {
        previous=left;
        display(left);
      }
    }
    countdown=setInterval(tick,100);
    tick();
  }
  function devAdvance(label, action) {
    const button=$("dev-advance");
    button.hidden=demo || !action;
    button.textContent=label || "";
    button.onclick=action || null;
  }
  function hold(label, done) {
    function advance() {
      clearInterval(countdown);
      devAdvance();
      $("advance").hidden=true;
      done();
    }
    devAdvance(S.skipWait,advance);
    $("advance").hidden=false;
    countDown(10, left=>{
      const text=label.replace("{s}",left);
      $("advance").textContent=text;
      if ($("phone-clock")) $("phone-clock").textContent=text;
    },advance);
  }
  async function showResults() {
    const result=game;
    // Give everyone ten full seconds after the last sprite arrives.
    const walks=Array.from($("track").querySelectorAll(".moving")).flatMap(el=>el.getAnimations());
    await Promise.allSettled(walks.map(a=>a.finished));
    if (game!==result) return;
    if (finished()) {
      $("challenge").textContent=(game.champions.length>1 ? S.tied : S.champions)+" · "+
        game.champions.map(t=>S.teams[t]).join(" / ");
      finale.show($("finale"));
      demo=false;
      $("simulate").textContent=S.simulate;
      return;
    }
    hold(S.next,()=>{ drafts={}; send({type:"next"}); });
  }
  function startCountdown() {
    // Memory and Art include their own lead-in, also after manual close.
    if (game.round>=3) return closeBets();
    pickPhones();
    $("captains").hidden=game.round!==2;
    if (game.round===2) $("captains").textContent=S.gather+" · "+captains.map(playerName).join(" / ");
    $("upcoming").textContent=S.games[game.round-1];
    $("countdown").hidden=false;
    $("bet-actions").classList.remove("active");
    countDown(10,left=>$("seconds").textContent=left,closeBets);
  }
  $("close").onclick = () => {
    if (!selected().locked && draft().some(b=>b.amount) && !confirm(S.caution)) return;
    closeBets();
  };
  function phone() {
    if (finished()) return finale.phone($("phone"),selected());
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
        ${game.phase==="results"?`<p>${S.returned} +${p.returned} ${S.chips}</p>`:""}`}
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
    if (demo && betting() && action!=="fill") return send({type:"fill"});
    devAdvance();
    clearInterval(countdown);
    $("countdown").hidden=true;
    $("advance").hidden=true;
    $("player").disabled=false;
    $("player").innerHTML = options(game.players.map(p=>playerName(p.id)),active);
    host(action);
    $("simulate").textContent=demo ? S.stopDemo : S.simulate;
    $("phone").inert=demo && !finished();
    if (stopChallenge) {
      stopChallenge();
      stopChallenge=null;
    }
    if (game.phase==="score") {
      const start=challenges[game.round-1];
      stopChallenge=start({demo,players:game.players,human:active,captains,playerName,S,
        onReady:(end,label=S.endRound)=>devAdvance(label,()=>{ devAdvance(); end(); }),
        finish:(scores,individual)=>{
          results[game.round-1]=individual || game.players.map(p=>scores[p.team]);
          hold(S.raceStarts,()=>send({type:"score",scores}));
        }});

    } else {
      if (finished()) finale=window.partyFinale({game,results,playerName,S});
      phone();
      if (game.phase==="results" || finished()) showResults();
      if (betting() && game.players.every(p=>p.locked)) {
        if (!demo) startCountdown();
        else {
          $("advance").hidden=false;
          countDown(5,left=>$("advance").textContent=S.betsClose.replace("{s}",left),()=>{
            $("advance").hidden=true;
            startCountdown();
          });
        }
      }
    }
  }
  $("player").onchange = e => { active=Number(e.target.value); phone(); updateFill(); };
  function reset(simulate) {
    if (!$("size").reportValidity()) return;
    if (!demo && !finished() && (game.round>1 || !betting() || game.players.some(p=>p.locked) || Object.keys(drafts).some(id=>drafts[id].some(b=>b.amount))) && !confirm(S.confirm)) return;
    demo=simulate;
    game = E.createGame({size:$("size").valueAsNumber,mode:modes[$("mode").value]});
    captains=null;
    results=[];
    finale=null;
    active=0;
    drafts={};
    render();
  }
  $("reset").onclick=()=>reset(false);
  $("simulate").onclick=()=>reset(!demo);
  render();
})();

// Local Memory uses the host for study and the selected player's phone for recall.
window.partyMemory = function ({demo,players, human, S, onReady, finish}) {
  const E=window.PartyEngine;
  const $=id=>document.getElementById(id);
  const stage=$("memory"), phone=$("phone");
  const round=E.memoryRound(players,human,performance.now(),Math.random,demo);
  const drafts=round.rows[human].answers;
  const lengths=[12,10,5];
  const prompts=[S.recallGrid,S.recallDigits,round.recall==="colors" ? S.recallColors : S.recallShapes];
  const range=n=>Array.from({length:n},(_,i)=>i);
  const icons=[
    '<path d="M50 3 97 50 50 97 3 50Z"/>',
    '<rect x="10" y="10" width="80" height="80"/>',
    '<circle cx="50" cy="50" r="44"/>',
    '<path d="M4 50 27 10H73L96 50 73 90H27Z"/>',
    '<path d="M50 2 64 34 99 37 72 60 80 95 50 76 20 95 28 60 1 37 36 34Z"/>'
  ];
  // The color is puzzle data, independent of theme and skin.
  const paints=["var(--gseat-2)","var(--gseat-1)","gold","var(--gseat-0)","black"];
  function symbol(shape,color) {
    return `<svg viewBox="0 0 100 100" aria-hidden="true" fill="${paints[color]}">${icons[shape]}</svg>`;
  }
  function choice(i) {
    return round.recall==="colors" ? symbol(1,i) : symbol(i,4);
  }
  function number(values) {
    const digits=values.join("").padEnd(10,"_");
    return `(${digits.slice(0,3)}) ${digits.slice(3,6)}-${digits.slice(6)}`;
  }
  function grid(editable) {
    return `<div class="dp-memory-grid">${range(25).map(i=>editable ?
      `<button type="button" aria-label="${S.tile} ${i+1}" aria-pressed="false"></button>` :
      `<span class="${round.grid.includes(i) ? "selected" : ""}"></span>`).join("")}</div>`;
  }
  function study(part) {
    if (part===0) return grid(false);
    if (part===1) return `<strong class="dp-number">${number(round.digits)}</strong>`;
    return `<div class="dp-symbols">${round.shapes.map((shape,i)=>
      `<span role="img" aria-label="${S.colors[round.colors[i]]} ${S.shapes[shape]}">${symbol(shape,round.colors[i])}</span>`).join("")}</div>`;
  }
  function response(part) {
    const body=$("memory-answer");
    body.innerHTML=`<h3>${prompts[part]}</h3>
      ${part===0 ? grid(true) : part===1 ?
        `<input id="digits" type="tel" inputmode="numeric" autocomplete="off" aria-label="${S.memoryParts[1]}" placeholder="(XXX) XXX-XXXX">
         <strong class="dp-number" id="formatted"></strong>` :
        `<div class="dp-symbols" id="sequence"></div>
         <div class="dp-picks">${S[round.recall].map((label,i)=>`<button type="button"><span>${choice(i)}</span>${label}</button>`).join("")}</div>`}
      <div class="dp-row"><output id="memory-count"></output>
        ${part===2 ? `<button type="button" id="undo">${S.undo}</button>` : ""}
        <button type="button" id="clear-memory">${S.clear}</button>
      </div><small>${S.autoSave}</small>`;
    const tiles=body.querySelectorAll(".dp-memory-grid button");
    const picks=body.querySelectorAll(".dp-picks button");
    function paint() {
      const values=drafts[part];
      $("memory-count").textContent=values.length+" / "+lengths[part];
      $("clear-memory").disabled=!values.length;
      if (part===0) {
        tiles.forEach((tile,i)=>{
          const selected=values.includes(i);
          tile.setAttribute("aria-pressed",String(selected));
          tile.disabled=!selected && values.length===12;
        });
      } else if (part===1) {
        if ($("digits").value!==values.join("")) $("digits").value=values.join("");
        $("formatted").textContent=number(values);
      } else {
        $("sequence").innerHTML=range(5).map(i=>`<span>${i<values.length ? choice(values[i]) : i+1}</span>`).join("");
        picks.forEach((button,i)=>{ button.disabled=values.includes(i); });
        $("undo").disabled=!values.length;
      }
    }
    function save(values) {
      if (round.save(human,part,values,performance.now())) paint();
    }
    tiles.forEach((tile,i)=>tile.onclick=()=>{
      const values=drafts[part];
      save(values.includes(i) ? values.filter(v=>v!==i) : [...values,i]);
    });
    if (part===1) $("digits").oninput=e=>save(e.target.value.replace(/\D/g,"").slice(0,10).split("").map(Number));
    if (part===2) {
      picks.forEach((button,i)=>button.onclick=()=>save([...drafts[part],i]));
      $("undo").onclick=()=>save(drafts[part].slice(0,-1));
    }
    $("clear-memory").onclick=()=>save([]);
    paint();
  }

  function board(final) {
    const target=final ? $("memory-host") : $("fetch-info");
    target.innerHTML=`<div class="dp-memory-board">
      <strong>${final ? S.score : S.filled}</strong>
      ${E.teams.map(t=>`<div class="dp-row"><span class="dp-label" style="--team:var(--gseat-${t})">${S.teams[t]}</span><b></b></div>`).join("")}
    </div>`;
  }
  function counts(part) {
    const complete=E.teams.map(()=>0);
    for (const row of round.rows) if (row.answers[part].length===lengths[part]) complete[row.team]++;
    stage.querySelectorAll(".dp-memory-board b").forEach((el,t)=>{
      const value=complete[t]+" / "+players.length/E.teams.length;
      if (el.textContent!==value) el.textContent=value;
    });
  }
  stage.hidden=false;
  $("player").disabled=true;
  stage.innerHTML=`<div class="dp-row"><strong id="memory-part"></strong><strong id="memory-clock" role="timer"></strong></div>
    <div id="memory-host"></div>`;
  phone.innerHTML='<h2 id="phone-clock" role="timer"></h2><div id="memory-answer"></div>';
  let previous="", timer, stopFetch;
  function clearFetch() {
    if (stopFetch) stopFetch();
    stopFetch=null;
  }
  function tick(early=false) {
    const now=performance.now();
    const before=drafts.slice();
    round.simulate(now);
    const {stage:mode,part,until}=round.phase(now);
    const answer=$("memory-answer");
    if (early || mode==="done") {
      clearInterval(timer);
      clearFetch();
      const scores=round.scores(), points=E.racePoints(scores);
      $("memory-part").textContent=S.games[2];
      $("memory-clock").textContent=$("phone-clock").textContent=S.timeUp;
      board(true);
      stage.querySelectorAll(".dp-memory-board b").forEach((el,t)=>el.textContent=scores[t]+" (+"+points[t]+")");
      answer.innerHTML=round.points(human).map((value,i)=>
        `<div class="dp-row"><span>${S.memoryParts[i]}</span><b>${value} / ${lengths[i]}</b></div>`).join("");
      finish(scores,players.map(p=>round.points(p.id).reduce((sum,n)=>sum+n,0)));
      return;
    }
    const seconds=Math.ceil((until-now)/1000);
    const clock=S[mode].replace("{s}",seconds);
    if ($("memory-clock").textContent!==clock) $("memory-clock").textContent=$("phone-clock").textContent=clock;
    if (previous!==mode+part) {
      previous=mode+part;
      $("memory-part").textContent=`${part+1} / 3 · ${S.memoryParts[part]}`;
      phone.scrollTop=0;
      if (mode==="ready" || mode==="recall") {
        if (!stopFetch) {
          $("memory-host").innerHTML=`<div class="dp-fetch">
            <div id="fetch-info"><strong class="dp-memory-countdown"></strong></div>
            <canvas id="fetch-scene" aria-hidden="true"></canvas>
          </div>`;
          const duration=demo ? 2*E.demoMs : 23000;
          const responseEnd=mode==="ready" ? until+(demo ? E.demoMs : 20000) : until;
          stopFetch=window.partyFetch($("fetch-scene"),responseEnd-duration,duration/1000);
        }
        if (mode==="ready") answer.textContent=prompts[part];
        else {
          board(false);
          response(part);
        }
      } else {
        clearFetch();
        $("memory-host").innerHTML=mode==="study" ? study(part) : '<strong class="dp-memory-countdown"></strong>';
        answer.textContent=S.lookUp;
      }
    }
    if (mode==="recall") {
      if (demo && before[part]!==drafts[part]) response(part);
      counts(part);
    }
    else if (mode!=="study") {
      const counter=stage.querySelector(".dp-memory-countdown");
      if (counter.textContent!==String(seconds)) counter.textContent=seconds;
    }
  }
  onReady(()=>tick(true));
  tick();
  timer=setInterval(tick,100);
  return ()=>{
    clearInterval(timer);
    clearFetch();
    $("player").disabled=false;
    stage.hidden=true;
    stage.replaceChildren();
  };
};

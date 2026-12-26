// A single human phone and scheduled mock opponents share this local challenge.
window.partyMath = function ({demo,players, human, playerName, S, onReady, finish}) {
  const $ = id => document.getElementById(id);
  const grid = $("math-grid"), panel = $("phone");
  const motion = matchMedia("(prefers-reduced-motion: no-preference)");
  const pending = [];
  let timer, index=0, dirty=false, lastPaint=0, lastStage="", lastClock="";
  $("math").hidden = false;
  $("player").disabled = true;
  const teams = window.PartyEngine.teams;
  grid.innerHTML = teams.map(team => `
    <section class="dp-team" style="--team:var(--gseat-${team})">
      <header><strong>${S.teams[team]}</strong><b>0</b></header>
      ${players.filter(p=>p.team===team).map(({id}) => `
        <div class="dp-contender" data-player="${id}">
          <span>${playerName(id)}</span>
          <div class="dp-row"><small>#1</small><b>0 / 0</b></div>
          <div class="dp-meter"><i></i></div>
        </div>`).join("")}
    </section>`).join("");
  grid.scrollTop = grid.scrollLeft = 0;
  const cards = [];
  for (const card of grid.querySelectorAll(".dp-contender")) cards[card.dataset.player]=card;
  const totals = grid.querySelectorAll("header b");
  function rank() {
    const before = motion.matches && cards.map(c=>c.getBoundingClientRect());
    teams.forEach(team=>{
      totals[team].textContent=round.scores[team];
      const order=round.rows.filter(row=>row.team===team).sort((a,b)=>b.correct-a.correct);
      let place=1;
      order.forEach(({id,correct,answers},i)=>{
        if (i && correct!==order[i-1].correct) place=i+1;
        const card=cards[id];
        card.style.order=i;
        card.querySelector("small").textContent="#"+place;
        card.querySelector("b").textContent=correct+" / "+answers.size;
        card.querySelector("i").style.width=100*answers.size/round.questions.length+"%";
      });
    });
    if (!before) return;
    const bounds=grid.getBoundingClientRect();
    const style=getComputedStyle(grid);
    const duration=parseFloat(style.getPropertyValue("--dur-glide"))*1000;
    const easing=style.getPropertyValue("--ease-ui").trim();
    cards.forEach(c=>c.getAnimations().forEach(a=>a.cancel()));
    const after=cards.map(c=>c.getBoundingClientRect());
    cards.forEach((card,i)=>{
      const a=before[i], b=after[i];
      if (Math.max(a.bottom,b.bottom)<bounds.top || Math.min(a.top,b.top)>bounds.bottom) return;
      if (a.top!==b.top) card.animate([
        {transform:`translateY(${a.top-b.top}px)`}, {transform:"none"}
      ],{duration,easing});
    });
  }
  function flush(now) {
    if ($("disconnect").checked || now>=cutoff) return;
    while (pending.length && round.receive(pending[0],now)) {
      pending.shift();
      dirty=true;
    }
  }
  function question() {
    const q=round.questions[index], current=index;
    $("problem").innerHTML=q ? `<small>${index+1} / ${round.questions.length}</small>
      <h2>${q.prompt}</h2><div class="dp-choices">${q.choices.map((v,i)=>
        `<button data-choice="${i}">${v}</button>`).join("")}</div>` : `<strong>${S.complete}</strong>`;
    for (const btn of $("problem").querySelectorAll("button")) btn.onclick=()=>{
      const now=performance.now();
      if (current!==index || now<round.start || now>=end) return;
      pending.push({id:human,index:index++,choice:Number(btn.dataset.choice),at:now});
      flush(now);
      question();
    };
  }
  function tick() {
    const now=performance.now();
    flush(now);
    if (round.simulate(Math.min(now,end))) {
      dirty=true;
      if (demo && index!==round.rows[human].answers.size) {
        index=round.rows[human].answers.size;
        question();
      }
    }
    if (dirty && (now-lastPaint>=300 || now>=end)) {
      lastPaint=now;
      rank();
      dirty=false;
    }
    const stage=now<end ? (now<round.start ? "ready" : "play") :
      pending.length && now<cutoff ? "sync" : "done";
    const text=stage==="ready" ? S.ready.replace("{s}",Math.ceil((round.start-now)/1000)) :
      stage==="play" ? Math.ceil((end-now)/1000)+"s" :
      stage==="sync" ? S.syncing+" · "+Math.ceil((cutoff-now)/1000) : S.timeUp;
    if (lastClock!==text) {
      $("math-clock").textContent=$("phone-clock").textContent=text;
      lastClock=text;
    }
    $("pending").textContent=pending.length ? (stage==="done"?S.missed:S.pending)+" · "+pending.length : "";
    if (stage===lastStage) return;
    lastStage=stage;
    if (stage==="ready") $("problem").textContent=demo ? S.demoMath : S.mathIntro;
    if (stage==="play") question();
    if (stage==="sync" || stage==="done") $("problem").textContent=S.correct+" · "+round.rows[human].correct+" / "+index;
    if (stage==="done") {
      clearInterval(timer);
      $("disconnect").parentElement.hidden=true;
      const points=window.PartyEngine.racePoints(round.scores);
      totals.forEach((total,t)=>total.textContent=round.scores[t]+" (+"+points[t]+")");
      finish(round.scores.slice(),round.rows.map(row=>row.correct));
    }
  }
  const round=window.PartyEngine.mathRound(players,performance.now()+(demo ? window.PartyEngine.demoMs : 3000),human,Math.random,demo);
  let end=round.end, cutoff=round.cutoff;
  onReady(()=>{
    end=Math.min(end,performance.now());
    cutoff=end+(round.cutoff-round.end);
    tick();
  });
  panel.innerHTML=`<h2 id="phone-clock" role="timer"></h2><div id="problem" aria-live="polite"></div>
    <label><input type="checkbox" id="disconnect"> ${S.offline}</label><small id="pending"></small>`;
  panel.scrollTop=0;
  $("disconnect").parentElement.hidden=demo;
  $("disconnect").onchange=tick;
  rank();
  tick();
  timer=setInterval(tick,100);
  return ()=>{
    clearInterval(timer);
    $("player").disabled=false;
    $("math").hidden=true;
    grid.replaceChildren();
  };
};

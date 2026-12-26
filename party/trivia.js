// One shared phone per team. The mock drives the three other teams.
window.partyTrivia = function ({demo,human, captains, S, onReady, finish}) {
  const $ = id => document.getElementById(id);
  const E = window.PartyEngine;
  const team = human % E.teams.length;
  const round = E.triviaRound(window.PARTY_FILMS,captains,performance.now()+(demo ? E.demoMs : 3000),team,Math.random,demo);
  const total = round.questions.length, ours = round.rows[team];
  const stage = $("trivia"), panel = $("phone");
  $("player").value = captains[team];
  $("player").disabled = true;
  stage.hidden = false;
  stage.innerHTML = `<div class="dp-row"><strong id="trivia-clock" role="timer"></strong>
    <small>${S.completed} · ${total}</small></div>
    <div class="dp-timeline">
      <div class="dp-axis" aria-hidden="true"></div>
      <div class="dp-markers">${E.teams.map(t=>`
        <div class="dp-marker" style="--team:var(--gseat-${t});left:${t*25}%">
          <div><strong>${S.teams[t]}</strong><b></b><small></small></div>
        </div>`).join("")}</div>
    </div>`;
  const axis = stage.querySelector(".dp-axis");
  const markers = stage.querySelectorAll(".dp-marker");
  const span = 8;
  for (let i=0;i<=total;i++) {
    const tick=document.createElement("span");
    tick.style.top=(100*i/span)+"%";
    tick.textContent=i;
    axis.append(tick);
  }
  function progress() {
    // Keep the furthest team in view. Slower teams stay pinned with an exact count.
    const first = Math.max(0,Math.max(...round.rows.map(r=>r.done))-span);
    axis.style.transform=`translateY(${-100*first/span}%)`;
    const order=round.rows.slice().sort((a,b)=>b.correct-a.correct || a.team-b.team);
    order.forEach(({team,done,correct},place)=>{
      const marker=markers[team];
      marker.classList.toggle("behind",done<first);
      marker.style.left=(25*place)+"%";
      marker.style.top=(100*Math.max(0,done-first)/span)+"%";
      marker.querySelector("b").textContent=`${correct}/${done} ${S.right}`;
      marker.querySelector("small").textContent=`${done}/${total} ${S.done}`;
    });
  }

  panel.innerHTML=`<h2 id="phone-clock" role="timer"></h2>
    <div id="quiz" aria-live="polite"></div>`;
  panel.scrollTop=0;
  const quiz=$("quiz");
  quiz.textContent=demo ? S.demoTrivia : S.triviaIntro;
  function question() {
    const index=ours.done, q=round.questions[index];
    if (!q) {
      quiz.textContent=S.complete;
      return;
    }
    quiz.innerHTML=`<small>${index+1} / ${total}</small><h3></h3><p></p>
      <div class="dp-choices"></div><button type="button" id="skip">${S.skip}</button>`;
    quiz.querySelector("h3").textContent=`${q.title} (${q.year})`;
    quiz.querySelector("p").textContent=S.roleQuestion.replace("{role}",q.character);
    function submit(choice) {
      if (!round.answer(team,captains[team],index,choice,performance.now())) return;
      progress();
      question();
      tick();
    }
    q.choices.forEach((name,i)=>{
      const button=document.createElement("button");
      button.type="button";
      button.textContent=name;
      button.onclick=()=>submit(i);
      quiz.querySelector(".dp-choices").append(button);
    });
    $("skip").onclick=()=>submit(-1);
  }

  let playing=false, timer, lastClock;
  function tick(early=false) {
    const now=performance.now();
    const previous=ours.done;
    if (round.simulate(now)) progress();
    if (demo && playing && previous!==ours.done) question();
    if (early || round.complete(now)) {
      clearInterval(timer);
      $("trivia-clock").textContent=$("phone-clock").textContent=S.timeUp;
      quiz.textContent=`${ours.correct}/${ours.done} ${S.right} · ${ours.skipped} ${S.skipped}`;
      const scores=round.rows.map(row=>row.correct);
      E.racePoints(scores).forEach((points,t)=>{
        markers[t].querySelector("strong").textContent=S.teams[t]+" +"+points;
      });
      finish(scores);
      return;
    }
    if (!playing && now>=round.start) {
      playing=true;
      question();
    }
    const clock=playing ? Math.ceil((round.end-now)/1000)+"s" :
      S.ready.replace("{s}",Math.ceil((round.start-now)/1000));
    if (clock!==lastClock) {
      $("trivia-clock").textContent=$("phone-clock").textContent=clock;
      lastClock=clock;
    }
  }
  onReady(()=>tick(true));
  progress();
  tick();
  timer=setInterval(tick,100);
  return ()=>{
    clearInterval(timer);
    stage.hidden=true;
    stage.replaceChildren();
    $("player").disabled=false;
  };
};

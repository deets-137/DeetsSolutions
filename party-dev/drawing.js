// One in-memory room, with a switchable phone for local playtesting.
"use strict";
window.partyDrawing = function (main,S,{drawingGame,drawingScores,nextTeam,quizStart,quizMove,quizView}) {
  let quiz,stopRemote,scores=[0,0,0,0];
  let drawingDone=false,quizDone=false;
  const complete=()=>drawingDone && quizDone;
  function resetPair() { drawingDone=quizDone=false; }
  const Q=S.quiz;
  const D=S.drawing, E=window.PartyEngine;
  const $=id=>document.getElementById(id) || panel.querySelector("#"+id);
  const prompt=g=>S.prompts[g.prompt];
  const letters=D.labels;
  const players=[];
  let cursor=0;
  function seat(name,mock) {
    const team=nextTeam(players,cursor);
    cursor=(team+1)%4;
    players.push({id:players.length,name,team,mock});
  }
  let game, studio, drawings, results, stopFetch, interval;
  let selected=-1, timed=true, previous=[], manual=new Set(), human;
  let pendingVotes=[];
  main.classList.add("dp-drawing");
  const panel=document.createElement("section");
  panel.id="host";
  panel.className="dp-box";
  panel.innerHTML=`
    <div class="dp-row">
      <h2 id="phase" aria-live="polite"></h2>
      <strong id="clock" role="timer"></strong>
    </div>
    <div class="dp-row dp-controls">
      <div class="dp-actions">
        <button id="timer"></button>
        <button id="pause"></button>
        <button id="fullscreen">${D.fullscreen}</button>
      </div>
      <div class="dp-actions">
        <small id="minimum" hidden>${D.minimum}</small>
        <button id="end">${D.end}</button>
        ${PartyLobby.picker}<button id="advance-stage" class="primary"></button>
      </div>
    </div>
    <div id="stage"></div>`;
  main.innerHTML=`
    <header class="dp-row"><h1>${S.name} · ${D.title}</h1><small>${S.mock}</small></header>
    <div class="dp-layout">
      <section class="dp-preview dp-desktop">
        <div class="dp-row">
          <label for="monitor">${D.host}</label>
          <select id="monitor"></select>
          <button id="tv-preview" aria-pressed="false" disabled>${D.tvPreview}</button>
          <button id="zoom">${D.actual}</button>
          <button id="retry-host" hidden>${D.retryHost}</button>
        </div>
        <div class="dp-screen" id="display">
          <div id="scaled"><iframe id="host-preview" title="${D.host}"></iframe></div>
        </div>
        <div id="sim-controls" hidden>
          <div class="dp-actions">
            <label for="size">${D.simulate}</label>
            <input type="number" min="1" max="80" required id="size" value="40">
            <button id="add">${D.add}</button>
            <button id="clear-mocks">${D.clearMocks}</button>
          </div>
          <div class="dp-actions">
            <button id="assign">${D.assign}</button>
            <button id="clear-teams">${D.clear}</button>
            <button id="quick-quiz">${Q.quick}</button>
          </div>
        </div>
      </section>
      <section class="dp-preview">
        <div class="dp-row"><label for="player">${S.phone}</label><select id="player" disabled></select></div>
        <div class="dp-row">
          <select id="viewport" aria-label="${D.viewport}"></select>
          <button id="rotate">${D.rotate}</button>
          <button id="retry-phone" hidden>${D.retry}</button>
        </div>
        <div class="dp-screen"><iframe id="preview" title="${D.preview}"></iframe></div>
      </section>
    </div>`;
  const host=$("stage"), frame=$("preview"), picker=$("player"), desktop=$("host-preview");
  const choice=panel.querySelector(".dp-game");
  const next=$("advance-stage"), timer=$("timer"), pause=$("pause");
  // Reserve the longest labels so the next action does not push its neighbours.
  for (const [button,label] of [[timer,D.off],[pause,D.resume],[next,D.finish],[$("fullscreen"),D.exitFullscreen]]) {
    button.dataset.measure=label;
  }
  let phone, landscape=false, actual=false, ready=false;
  const mobile=id=>phone.ownerDocument.getElementById(id);

  // Set the layout viewport before scaling its rendered pixels into the preview.
  const monitors=[[D.air,1440,900],[D.desktop,1280,800],[D.desktop,1920,1080]];
  const monitor=$("monitor"), display=$("display");
  const screenBox=$("scaled"), fullscreen=$("fullscreen"), tvPreview=$("tv-preview");
  let presenting=false;
  monitor.replaceChildren(...monitors.map(([label,w,h],i)=>new Option(label+" · "+w+" × "+h,i)));
  function fitHost() {
    if (presenting) {
      screenBox.style.width=screenBox.style.height="100%";
      desktop.style.transform="none";
      return;
    }
    const scale=actual ? 1 : Math.min(1,display.clientWidth/desktop.width);
    screenBox.style.width=Math.floor(desktop.width*scale)+"px";
    screenBox.style.height=Math.ceil(desktop.height*scale)+"px";
    desktop.style.transform="scale("+scale+")";
  }
  monitor.onchange=()=>{
    const [,w,h]=monitors[monitor.value];
    desktop.width=w;
    desktop.height=h;
    fitHost();
  };
  $("zoom").onclick=()=>{
    actual=!actual;
    $("zoom").textContent=actual ? D.fit : D.actual;
    fitHost();
  };
  monitor.onchange();
  let lastWidth=0;
  new ResizeObserver(([entry])=>{
    if (lastWidth===entry.contentRect.width) return;
    lastWidth=entry.contentRect.width;
    requestAnimationFrame(fitHost);
  }).observe(display);

  // The dev preview changes only the layout inside the laptop. Entering
  // fullscreen temporarily expands it and preserves the preview setting.
  function layoutHost() {
    const doc=panel.ownerDocument;
    const tv=presenting || tvPreview.getAttribute("aria-pressed")==="true";
    doc.documentElement.classList.toggle("dp-tv",tv);
    doc.querySelector(".dp-host > h1").textContent=quiz ? S.name : tv ? D.tvTitle : S.name+" · "+D.title;
    doc.defaultView.scrollTo(0,0);
  }
  tvPreview.onclick=()=>{
    tvPreview.setAttribute("aria-pressed",String(tvPreview.getAttribute("aria-pressed")!=="true"));
    layoutHost();
  };
  function present(full) {
    presenting=full;
    // The surrounding playground and phone are still mounted behind the TV.
    // Neither needs to animate a second scene while the host fills the screen.
    document.documentElement.classList.toggle("dp-behind-tv",full);
    phone.ownerDocument.documentElement.classList.toggle("dp-behind-tv",full);
    screenBox.classList.toggle("dp-expanded",full);
    fullscreen.textContent=full ? D.exitTV : D.fullscreen;
    fitHost();
    layoutHost();
  }
  const leaveTV=PartyLobby.bindFullscreen(screenBox,fullscreen,()=>presenting,present);

  const sizes=[[320,568],[375,667],[390,844],[412,915],[430,932]];
  const viewport=$("viewport");
  let size=2;
  function sizePhone() {
    viewport.replaceChildren(...sizes.map(([w,h],i)=>
      new Option((landscape ? [h,w] : [w,h]).join(" × "),i)));
    viewport.value=size;
    const [w,h]=sizes[size];
    frame.width=landscape ? h : w;
    frame.height=landscape ? w : h;
    main.style.setProperty("--phone-width",frame.width+"px");
    $("rotate").setAttribute("aria-pressed",String(landscape));
  }
  viewport.onchange=()=>{ size=Number(viewport.value); sizePhone(); };
  $("rotate").onclick=()=>{ landscape=!landscape; sizePhone(); };
  sizePhone();

  // Reuse the site's actual page for both roles. Keep all mock controls outside.
  function mount(screen,role,retry) {
    const load=()=>{
      screen.style.visibility="hidden";
      retry.hidden=true;
      screen.src="/party/";
    };
    retry.onclick=load;
    screen.onload=()=>{
      const doc=screen.contentDocument, page=doc?.getElementById("main");
      if (!page || doc.location.pathname!=="/party/") {
        retry.hidden=false;
        return;
      }
      doc.querySelectorAll("a[href]").forEach(a=>{ a.target="_blank"; a.rel="noopener"; });
      const style=document.querySelector('link[href^="/party/party.css"]').cloneNode();
      style.onerror=()=>{ retry.hidden=false; };
      style.onload=()=>{
        page.classList.add("party","dp-drawing","dp-"+role);
        if (role==="host") {
          doc.addEventListener("keydown",leaveTV);
          const heading=doc.createElement("h1");
          page.replaceChildren(heading,panel);
          layoutHost();
          tvPreview.disabled=false;
          E.teams.forEach(t=>page.style.setProperty("--gseat-"+t,window.DeetsColors.PRESETS[t]));
        } else {
          E.teams.forEach(t=>page.style.setProperty("--gseat-"+t,window.DeetsColors.PRESETS[t]));
          phone=doc.createElement("section");
          phone.id="phone";
          page.replaceChildren(phone);
          if (game) studio=window.partyStudio(S,drawings,phone);
          if (ready) showPhone();
        }
        screen.style.visibility="visible";
        if (!ready && phone && panel.isConnected) {
          ready=true;
          picker.disabled=panel.inert=false;
          lobby();
        }
      };
      doc.head.append(style);
    };
    load();
  }

  function syncPicker() {
    picker.replaceChildren(...players.map(p=>new Option(quiz && p.id===human ? Q.host+" · "+p.name : p.name,p.id)));
    if (!game && !quiz && players.length<80) picker.prepend(new Option(D.newPhone,-1));
    picker.value=selected;
  }
  function showRoster() {
    const n=players.length, remaining=80-n;
    $("phase").textContent=D.lobby+" | "+n+" "+(n===1 ? S.player : D.players);
    $("minimum").hidden=n>=PartyLobby.minimum;
    next.disabled=n<PartyLobby.minimum;
    remote();
    PartyLobby.stackTeams($("roster"),players,scores);
    $("size").max=remaining;
    if ($("size").valueAsNumber>remaining && remaining) $("size").value=remaining;
    $("size").disabled=$("add").disabled=!remaining;
    $("clear-mocks").disabled=$("assign").disabled=$("clear-teams").disabled=!players.some(p=>p.mock);
    syncPicker();
  }
  $("clear-mocks").onclick=()=>{
    if (game) return;
    const current=players[selected];
    for (let i=players.length-1;i>=0;i--) if (players[i].mock) players.splice(i,1);
    players.forEach((p,i)=>{ p.id=i; });
    selected=players.indexOf(current);
    showRoster();
    showPhone();
  };
  picker.onchange=()=>{
    selected=Number(picker.value);
    showPhone();
  };
  function nameTaken(name,except) {
    return players.some(p=>p!==except && p.name.toLowerCase()===name.toLowerCase());
  }
  $("add").onclick=()=>{
    if (game || !$("size").reportValidity()) return;
    const count=$("size").valueAsNumber;
    for (let i=0;i<count;i++) {
      const id=players.length;
      let suffix=id+1, name=S.player+" "+suffix;
      while (nameTaken(name)) name=S.player+" "+(++suffix);
      seat(name,true);
    }
    if (selected<0 && players.length===80) selected=0;
    showRoster();
    if (selected>=0) showPhone();
  };
  function teams(use) {
    let i=0;
    for (const p of players) if (p.mock) p.team=use ? i++%4 : null;
    showRoster();
    if (players[selected]?.mock) showPhone();
  }
  $("assign").onclick=()=>teams(true);
  $("clear-teams").onclick=()=>teams(false);

  function lobby() {
    PartyLobby.disarm(panel.ownerDocument);
    PartyLobby.disarm(phone.ownerDocument);
    stopRemote?.();
    if (quiz) scores=quizView(quiz,performance.now()).scores;
    quiz=stopRemote=null;
    next.hidden=false;
    layoutHost();
    clearInterval(interval);
    stopFetch?.();
    stopFetch=null;
    game=studio=drawings=results=null;
    host.dataset.stage="lobby";
    PartyLobby.buildRoster(host);
    $("sim-controls").hidden=false;
    showRoster();
    controls();
    showPhone();
  }
  function editPlayer(p) {
    PartyLobby.buildForm(phone,p,scores);
    const input=mobile("name"), team=mobile("team"), button=mobile("join-button");
    input.value=p?.name ?? "";
    team.value=p?.team ?? "";
    button.disabled=!!p;
    input.oninput=team.onchange=()=>{
      mobile("name-error").textContent="";
      button.disabled=false;
      button.textContent=p ? D.save : D.join;
    };
    mobile("join").onsubmit=e=>{
      e.preventDefault();
      if (game || button.disabled) return;
      const name=input.value.trim();
      const error=!name || nameTaken(name,p) ? D.duplicate : !p && players.length>=80 ? D.full : "";
      if (error) {
        mobile("name-error").textContent=error;
        frame.contentWindow.DeetsToast?.push({kind:"warn",text:error});
        input.focus();
        return;
      }
      if (!p) {
        selected=players.length;
        seat(name,false);
        showRoster();
        showPhone();
        return;
      }
      p.name=input.value=name;
      p.team=team.value==="" ? null : Number(team.value);
      button.textContent=D.joined;
      button.disabled=true;
      showRoster();
    };
  }
  function start() {
    if (players.length<PartyLobby.minimum) return;
    if (complete()) resetPair();
    next.disabled=false;
    if (selected<0) selected=0;
    $("sim-controls").hidden=true;
    game=drawingGame(players,Object.keys(S.prompts),performance.now(),{timed,previous});
    syncPicker();
    previous=game.groups.map(g=>g.prompt);
    human=selected;
    drawings=players.map(()=>[]);
    studio=window.partyStudio(S,drawings,phone);
    results=null;
    render();
    interval=setInterval(tick,100);
  }
  function advance() {
    game.advance(performance.now(),manual);
    render();
  }
  function tick() {
    const now=performance.now();
    if (game.stage==="vote" && game.timed && !game.paused) {
      const left=game.remaining(now);
      while (pendingVotes.length && pendingVotes[0].at>=left) {
        const {id}=pendingVotes.shift();
        const options=game.choices(id);
        if (!manual.has(id) && options.length) cast(game.index,id,options[Math.floor(Math.random()*options.length)]);
      }
    }
    if (game.shouldAdvance(now)) advance();
    else clock();
  }
  function clock() {
    const left=game && Math.ceil(game.remaining(performance.now())/1000);
    const text=!game || game.stage==="done" ? "" : !timed ? D.manual :
      (game.paused ? D.paused+" · " : "")+left+"s";
    if ($("clock").textContent!==text) $("clock").textContent=text;
    const phoneClock=mobile("phone-clock");
    if (phoneClock && phoneClock.textContent!==text) phoneClock.textContent=text;
  }
  function progress() {
    $("submissions").textContent=D.progress.replace("{count}",game.submittedCount).replace("{total}",players.length);
  }
  function controls() {
    const stage=game?.stage || "lobby";
    const playing=stage!=="lobby" && stage!=="done";
    const ballot=["vote","reveal"].includes(stage);
    if (game) $("phase").textContent=ballot || stage==="rest" ? "" : D[stage];
    timer.hidden=stage==="done";
    timer.textContent=timed ? D.off : D.on;
    pause.hidden=!playing || !timed;
    pause.textContent=game?.paused ? D.resume : D.pause;
    $("end").hidden=!playing;
    choice.hidden=!!game;
    next.hidden=stage==="done" && complete();
    next.textContent=PartyLobby.nextLabel(stage,game?.index,game?.groups.length);
    remote();
    clock();
  }
  function remote() {
    if (!phone) return;
    if (quiz || selected<0 || (game && selected!==human)) {
      phone.ownerDocument.getElementById("dp-remote")?.remove();
      return;
    }
    const snapshot=game && {stage:game.stage,index:game.index,total:game.groups.length,paused:game.paused};
    PartyLobby.remote(phone,snapshot,players.length,timed,(type,extra)=>{
      if (type==="timer") {
        timed=extra.timed;
        game?.setTimer(performance.now(),timed,extra.paused);
        controls();
      } else if (type==="end") lobby();
      else if (type==="advance") advance();
      else if (type==="quiz" || type==="startQuiz") beginQuiz();
      else start();
    },complete());
  }
  next.onclick=()=>{
    if (!quiz) {
      if (!game && choice.value==="startQuiz") return beginQuiz();
      return !game || game.stage==="done" ? start() : advance();
    }
    if (quiz.phase==="results") return continueDrawing();
    quiz=null;
    syncPicker();
    layoutHost();
    render();
  };
  timer.onclick=()=>{
    timed=!timed;
    game?.setTimer(performance.now(),timed);
    controls();
  };
  pause.onclick=()=>{
    game.setTimer(performance.now(),true,!game.paused);
    controls();
  };
  PartyLobby.confirmExit($("end"),lobby);

  // Render sketches on demand. Keep artist names out of the DOM until reveal.
  function paint(canvas,id) {
    const g=game.assignments[id], ctx=canvas.getContext("2d");
    if (drawings[id].length || id===human) studio.replay(ctx,drawings[id]);
    else studio.sample(ctx,g.artists.indexOf(id),g.prompt);
  }
  function cast(ballot,id,choice) {
    if (!game.vote(ballot,id,choice,performance.now())) return;
    PartyShow.tally(host,game.current.counts);
    if (selected===id) showPhone();
  }
  function artistNames() {
    return game.stage==="reveal" ? game.current.artists.map(id=>players[id].name) : undefined;
  }
  function showPhone() {
    remote();
    stopRemote?.();
    stopRemote=null;
    picker.value=selected;
    phone.ownerDocument.defaultView.scrollTo(0,0);
    if (quiz) {
      if (selected!==human) {
        phone.textContent=Q.watch;
        return;
      }
      stopRemote=PartyQuiz.phone(phone,boardView(true),msg=>{
        if (msg.action==="drawing") return continueDrawing();
        if (quizMove(quiz,msg,performance.now())) renderQuiz();
      });
      return;
    }
    if (!game) return editPlayer(players[selected]);
    if (game.stage==="done") return recap();
    const g=game.current, id=selected, own=game.assignments[id];
    phone.innerHTML='<strong id="phone-clock" role="timer"></strong>';
    if (game.stage==="draw") {
      const subject=prompt(own);
      phone.innerHTML+=`<strong>${PartyLobby.instruction(subject)}</strong>`;
      if (game.hasSubmitted(id)) {
        phone.innerHTML+=`<div class="dp-studio">${studio.canvasTag}
          <div role="status"><strong>${D.submitted}</strong><p>${D.waiting}</p></div></div>`;
        paint(phone.querySelector("canvas"),id);
      } else {
        studio.sketch(id,()=>id===selected && game?.canDraw(id,performance.now()),()=>{
          if (!game.submit(id,performance.now())) return;
          progress();
          showPhone();
        });
      }
    } else if (game.stage==="vote" || game.stage==="reveal") {
      const artist=g.artists.indexOf(id), choice=g.votes.get(id), reveal=game.stage==="reveal";
      const canVote=!reveal && game.choices(id).length>0;
      if (canVote) manual.add(id);
      const message=artist>=0 && choice===undefined && !canVote ? S.noVote+" · "+letters[artist] :
        choice!==undefined ? D.picked.replace("{choice}",letters[choice]) : reveal ? D.reveal : S.favorite;
      const ballot=game.index;
      PartyShow.phoneBallot(phone,prompt(g),message,studio,g.artists,reveal ? g.counts : null,paint,
        canVote ? i=>{ if (selected===id) cast(ballot,id,i); } : null,artistNames(),artist);
    } else {
      PartyShow.phonePanel(phone,game.stage==="ready" ? D.ready : "",D.wait);
    }
    clock();
  }

  function render() {
    PartyLobby.disarm(panel.ownerDocument);
    stopFetch?.(game.stage==="vote");
    stopFetch=null;
    const stage=game.stage;
    host.dataset.stage=stage;
    if (stage==="done") {
      clearInterval(interval);
      if (!results) {
        drawingDone=true;
        results=game.standings();
        results.final=complete();
        scores=drawingScores(scores,results);
        results.scores=scores;
      }
      finale();
    } else if (stage==="vote" || stage==="reveal") {
      const g=game.current;
      if (stage==="vote") {
        manual=new Set();
        const duration=game.remaining(performance.now());
        pendingVotes=players.filter(p=>p.mock && game.choices(p.id).length)
          .map(({id})=>({id,at:duration*(.1+.8*Math.random())})).sort((a,b)=>b.at-a.at);
      }
      PartyShow.ballot(host,studio,g.artists,paint,game.index,game.groups.length,prompt(g),g.counts,
        {reveal:stage==="reveal",names:artistNames(),awards:game.awards()});
    } else {
      stopFetch=PartyShow.interlude(host,game.index,game.groups.length,game.duration,()=>
        game.timed ? game.remaining(performance.now()) : null);
      if (stage==="draw") progress();
    }
    controls();
    showPhone();
  }

  function finale() {
    PartyShow.finale(host,studio,players,results,paint);
    $("start-quiz").hidden=complete();
    $("start-quiz").onclick=beginQuiz;
    $("back").onclick=lobby;
    PartyLobby.confirmExit($("finish-close"),()=>{
      players.length=0;
      cursor=0;
      previous=[];
      scores=[0,0,0,0];
      resetPair();
      selected=-1;
      $("size").value=40;
      timed=true;
      lobby();
    });
  }
  $("quick-quiz").onclick=()=>{
    if (game || quiz) return;
    while (players.length<8) {
      let suffix=players.length+1;
      while (nameTaken(S.player+" "+suffix)) suffix++;
      seat(S.player+" "+suffix,true);
    }
    beginQuiz();
  };
  function beginQuiz() {
    PartyLobby.disarm(panel.ownerDocument);
    if (players.length<PartyLobby.minimum) return;
    if (complete()) resetPair();
    if (!game) human=selected<0 ? 0 : selected;
    choice.hidden=true;
    quiz=quizStart(players,human,timed,scores);
    selected=human;
    syncPicker();
    $("sim-controls").hidden=next.hidden=timer.hidden=pause.hidden=$("minimum").hidden=true;
    $("end").hidden=false;
    $("clock").textContent="";
    $("phase").textContent=Q.title;
    layoutHost();
    renderQuiz();
  }
  function continueDrawing() {
    if (quiz?.phase!=="results" || drawingDone) return;
    scores=boardView().scores;
    quiz=null;
    selected=human;
    layoutHost();
    start();
  }
  function boardView(privateView=false) {
    return {...quizView(quiz,performance.now(),privateView),final:complete()};
  }
  function renderQuiz() {
    timed=quiz.timed;
    if (quiz.phase==="results") quizDone=true;
    const onward=quiz.phase==="results" && !drawingDone;
    next.disabled=false;
    next.hidden=!onward && (!game || quiz.phase!=="setup");
    next.textContent=onward ? Q.drawing : Q.return;
    stopFetch?.();
    stopFetch=PartyQuiz.tv(host,boardView());
    showPhone();
  }
  function recap() {
    PartyShow.recap(phone,studio,players,results,selected,prompt(game.assignments[selected]),paint);
  }
  panel.inert=true;
  mount(desktop,"host",$("retry-host"));
  mount(frame,"player",$("retry-phone"));
};

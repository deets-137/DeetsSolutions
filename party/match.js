// Live drawing view. Only the room advances time, accepts input and tallies votes.
import {draftPatch} from "./rules.mjs?v=2027-01-01b";
export function partyMatch({main,isHost,send,draft,judge}) {
  const {S}=window.PartyLobby,D=S.drawing,R=S.rooms,$=id=>document.getElementById(id);
  let g,players,me,screen,interval,stopFetch,draftTimer,until=0,blocked=false;
  let unsaved=false,revision,saved=[],inFlight=null;
  let stopped=false,judging=false,privateRevision=-1;
  const Q=S.quiz;
  const drawings=[];
  const host=$("stage");
  const lobby=isHost ? Array.from(host.childNodes) : [];
  const studio=partyStudio(S,drawings,isHost ? host : $("phone"));

  function action(type,extra={}) {
    if (!blocked && g) send({type,match:g.id,stage:g.stage,index:g.index,...extra});
  }
  function unpack(ink) {
    return ink.map(([color,...coords])=>{
      const points=[];
      for(let i=0;i<coords.length;i+=2) points.push([coords[i],coords[i+1]]);
      return {color,points};
    });
  }
  function paint(canvas,ink) { studio.replay(canvas.getContext("2d"),unpack(ink)); }
  function pack() {
    const strokes=drawings[me], lines=strokes.slice(strokes.findLastIndex(s=>s.clear)+1).filter(s=>s.points.length);
    if (lines.length>512) return null;
    // Thin long strokes uniformly, keeping each first and last point.
    const count=lines.reduce((n,s)=>n+s.points.length,0);
    const stride=count<=6000 ? 1 : Math.ceil(count/(6000-2*lines.length));
    return lines.map(({color,points})=>{
      const line=[color];
      points.forEach(([x,y],i)=>{
        if (i%stride===0 || i===points.length-1)
          line.push(Math.round(Math.max(0,Math.min(x,800))),Math.round(Math.max(0,Math.min(y,600))));
      });
      return line;
    });
  }
  function saveDraft() {
    draftTimer=null;
    if (g?.stage!=="draw" || blocked || g.submitted) return;
    if (inFlight) return;
    const ink=pack();
    if (!ink) return;
    unsaved=false;
    const packet={match:g.id,stage:g.stage,index:g.index};
    if (revision===undefined) return draft({...packet,type:"draft",ink});
    const patch=draftPatch(saved,ink);
    if (!patch) return;
    inFlight=ink;
    draft({...packet,type:"patch",base:revision,...patch});
  }
  function draftAck(msg) {
    if (!inFlight || msg.match!==g.id || g.stage!=="draw" || g.submitted) return;
    // Only one patch can be outstanding. A rejected base needs a replacement,
    // even when the user has just cleared the last stroke.
    saved=msg.ok ? inFlight : null;
    inFlight=null;
    revision=msg.revision;
    if (!msg.ok || unsaved) dirty();
  }
  function dirty() {
    unsaved=true;
    if (!draftTimer) draftTimer=setTimeout(saveDraft,300);
  }
  function submit() {
    const ink=pack();
    if (!ink) return DeetsToast.push({kind:"warn",text:R.tooMany});
    clearTimeout(draftTimer);
    draftTimer=null;
    action("submit",{ink});
  }
  function tick() {
    const clock=isHost ? $("clock") : $("phone-clock");
    if (!clock || !g) return;
    const left=Math.ceil(Math.max(0,until-performance.now())/1000);
    const label=g.stage==="done" ? "" : !g.timed ? D.manual :
      (g.paused ? D.paused+" · " : "")+(g.paused ? Math.ceil(g.remaining/1000) : left)+"s";
    if (clock.textContent!==label) clock.textContent=label;
  }
  function active() {
    return g && !blocked && (!g.timed || g.paused || performance.now()<until);
  }
  function progress(n) {
    if (isHost && $("submissions")) $("submissions").textContent=D.progress.replace("{count}",n).replace("{total}",players.length);
  }
  function buttons() {
    const done=g.stage==="done";
    $("start").hidden=!!g.results?.final;
    main.querySelector("h1").textContent=document.documentElement.classList.contains("dp-tv") ? D.tvTitle : S.name;
    $("minimum").hidden=true;
    $("phase").textContent=g.entries || g.stage==="rest" ? "" : D[g.stage];
    $("timer").hidden=done;
    $("timer").textContent=g.timed ? D.off : D.on;
    $("pause").hidden=done || !g.timed;
    $("pause").textContent=g.paused ? D.resume : D.pause;
    $("leave").hidden=done;
    $("lock").hidden=$("close-room").hidden=true;
    $("start").textContent=PartyLobby.nextLabel(g.stage,g.index,g.total);
  }
  function artistNames() {
    return g.artists?.map(id=>players.find(p=>p.id===id)?.name);
  }
  function hostStage() {
    host.dataset.stage=g.stage;
    if (g.stage==="done") {
      PartyShow.finale(host,studio,players,g.results,(c,id)=>paint(c,g.best.find(p=>p.id===id).ink));
      $("start-quiz").hidden=!!g.results.final;
      $("start-quiz").onclick=()=>action("quiz");
      $("back").onclick=()=>action("end");
      PartyLobby.confirmExit($("finish-close"),()=>send({type:"close"}));
    } else if (g.entries) {
      PartyShow.ballot(host,studio,g.entries,paint,g.index,g.total,S.prompts[g.prompt] ?? S.legacyPrompts[g.prompt],
        g.counts ?? g.voteCounts ?? g.entries.map(()=>0),
        {reveal:g.stage==="reveal",names:artistNames(),awards:g.awards,remaining:g.remaining});
    } else {
      stopFetch=PartyShow.interlude(host,g.index,g.total,g.duration ?? g.remaining,()=>
        !g.timed ? null : g.paused ? g.remaining : Math.max(0,until-performance.now()));
    }
  }
  function playerStage() {
    const phone=$("phone");
    phone.innerHTML='<strong id="phone-clock" role="timer"></strong>';
    const subject=S.prompts[g.prompt] ?? S.legacyPrompts[g.prompt];
    if (g.stage==="done") {
      PartyShow.recap(phone,studio,players,g.results,me,subject,c=>paint(c,g.ink));
    } else if (g.stage==="draw") {
      phone.innerHTML+=`<strong>${PartyLobby.instruction(subject)}</strong>`;
      if (g.submitted) {
        phone.innerHTML+=`<div class="dp-studio">${studio.canvasTag}<div role="status"><strong>${D.submitted}</strong><p>${D.waiting}</p></div></div>`;
        studio.replay(phone.querySelector("canvas").getContext("2d"),drawings[me]);
      } else studio.sketch(me,active,submit,dirty);
    } else if (g.entries) {
      const canVote=g.stage==="vote" && (g.slot<0 || (g.total===1 && g.entries.length>1)) && g.choice===undefined;
      const message=g.slot>=0 && g.choice===undefined && !canVote ? S.noVote+" · "+D.labels[g.slot] :
        g.choice!==undefined ? D.picked.replace("{choice}",D.labels[g.choice]) : canVote ? S.favorite : D.reveal;
      PartyShow.phoneBallot(phone,subject,message,studio,g.entries,g.counts,paint,
        canVote ? choice=>{ if (active()) action("vote",{choice}); } : null,artistNames(),g.slot);
    } else PartyShow.phonePanel(phone,g.stage==="ready" ? D.ready : "",D.wait);
  }
  function offerRemote(error="") {
    const phone=$("phone");
    phone.innerHTML=`<h2>${Q.title}</h2><p>${Q.watch}</p><button>${Q.remote}</button><p role="alert"></p>`;
    phone.querySelector("p[role]").textContent=error;
    phone.querySelector("button").onclick=()=>request({action:"sync"});
    if (error===Q.owner && window.DeetsAccount) {
      const login=document.createElement("button");
      login.textContent=R.signIn;
      login.onclick=()=>DeetsAccount.signIn();
      phone.append(login);
    }
  }
  async function request(move) {
    if (judging || stopped) return;
    const phone=$("phone");
    judging=phone.inert=true;
    try {
      const q=await judge(g.id,move);
      if (!q || stopped || g.stage!=="quiz") return;
      privateRevision=q.revision;
      stopFetch?.();
      stopFetch=PartyQuiz.phone(phone,q,request);
    } catch(e) {
      if (stopped || g.stage!=="quiz") return;
      stopFetch?.();
      privateRevision=-1;
      offerRemote(e.code==="owner" ? Q.owner : R[e.code] || R.unavailable);
    } finally {
      judging=phone.inert=false;
    }
  }
  function trivia() {
    clearInterval(interval);
    interval=null;
    if (isHost) {
      stopFetch?.();
      main.querySelector("h1").textContent=S.name;
      $("phase").textContent=Q.title;
      $("clock").textContent="";
      $("minimum").hidden=$("timer").hidden=$("pause").hidden=$("start").hidden=true;
      $("lock").hidden=$("close-room").hidden=true;
      $("leave").hidden=false;
      const onward=g.quiz.phase==="results" && g.quiz.final===false;
      $("start").hidden=!onward && (g.direct || g.quiz.phase!=="setup");
      $("start").textContent=onward ? Q.drawing : Q.return;
      stopFetch=PartyQuiz.tv(host,g.quiz);
    } else if (g.controller && !judging && privateRevision<g.quiz.revision) {
      request({action:"sync"});
    } else if (!g.controller && g.quiz.phase!=="setup") {
      $("phone").textContent=Q.watch;
    } else if (!g.controller && screen!=="quiz") offerRemote();
    screen="quiz";
  }
  function update(state,id,receipt=false) {
    const fresh=g?.id!==state.game.id;
    const enteringDraw=fresh || g?.stage!=="draw";
    g=state.game;
    players=state.players;
    me=id;
    if (isHost) main.querySelector(".dp-game").hidden=true;
    if (g.stage==="quiz") return trivia();
    privateRevision=-1;
    // A private vote/submit receipt has no new clock sample.
    if (!receipt) until=performance.now()+g.remaining;
    const key=[g.id,g.stage,g.index,g.submitted,g.choice].join("/");
    if (fresh) drawings[me]=[];
    if (!isHost && g.stage==="draw" && !receipt && (enteringDraw || state.type==="snapshot")) {
      inFlight=null;
      revision=g.draftRevision;
      saved=g.ink ?? [];
    }
    if (g.stage!=="draw" || g.submitted) { inFlight=null; saved=[]; }
    // A submit receipt reuses the last snapshot object. Its ink can be much
    // older than the strokes the player submitted after reconnecting.
    if (!receipt && !isHost && g.stage==="draw" && g.ink && (enteringDraw || g.submitted)) {
      drawings[me]=unpack(g.ink);
    }
    if (!receipt && !enteringDraw && !isHost && g.stage==="draw" && !g.submitted && state.type==="snapshot") {
      // If the last draft went into a dead connection, send the current canvas again.
      dirty();
    }
    if (isHost) buttons();
    if (screen!==key) {
      screen=key;
      stopFetch?.(g.stage==="vote");
      stopFetch=null;
      clearTimeout(draftTimer);
      draftTimer=null;
      unsaved=false;
      if (isHost) hostStage();
      else playerStage();
    } else if (isHost && g.stage==="vote" && g.voteCounts) PartyShow.tally(host,g.voteCounts);
    progress(g.submittedCount);
    tick();
    if (!interval) interval=setInterval(tick,150);
  }
  function controls(busy) {
    blocked=busy;
    if (isHost) {
      for (const button of main.querySelectorAll(".dp-controls button:not(#fullscreen),#back,#finish-close,#start-quiz"))
        button.disabled=busy;
    } else {
      if (!busy && unsaved && !draftTimer) dirty();
      for (const b of main.querySelectorAll(".dp-ballot button")) b.disabled=busy;
    }
  }
  function stop() {
    stopped=true;
    clearInterval(interval);
    clearTimeout(draftTimer);
    try { stopFetch?.(); } catch (e) { console.warn("Party animation cleanup",e); }
    if (isHost) {
      host.dataset.stage="lobby";
      host.replaceChildren(...lobby);
      $("clock").textContent="";
    }
  }
  if (isHost) {
    $("start").onclick=()=>g.stage==="quiz" ?
      (g.quiz.phase==="results" ? action("drawing",{revision:g.quiz.revision}) : action("cancelQuiz")) :
      g.stage==="done" ? action("again",{timed:g.timed}) : action("advance");
    $("timer").onclick=()=>action("timer",{timed:!g.timed,paused:false});
    $("pause").onclick=()=>action("timer",{timed:true,paused:!g.paused});
    PartyLobby.confirmExit($("leave"),()=>action("end"));
  }
  return {update,controls,progress,draftAck,stop};
};

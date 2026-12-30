// Live drawing view. Only the room advances time, accepts input and tallies votes.
"use strict";
window.partyMatch=function({main,isHost,send,draft}) {
  const {S}=window.PartyLobby,D=S.drawing,R=S.rooms,$=id=>document.getElementById(id);
  let g,players,me,screen,interval,stopFetch,draftTimer,until=0,blocked=false;
  let unsaved=false;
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
    const ink=pack();
    if (ink) {
      draft({type:"draft",match:g.id,stage:g.stage,index:g.index,ink});
      unsaved=false;
    }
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
    $("minimum").hidden=true;
    $("phase").textContent=D[g.stage]+(["vote","reveal"].includes(g.stage) ? " · "+D.set+" "+(g.index+1)+"/"+g.total : "");
    $("timer").hidden=done;
    $("timer").textContent=g.timed ? D.off : D.on;
    $("pause").hidden=done || !g.timed;
    $("pause").textContent=g.paused ? D.resume : D.pause;
    $("leave").hidden=done;
    $("lock").hidden=$("close-room").hidden=true;
    $("start").textContent=({ready:D.startDraw,draw:D.startVote,vote:D.show,rest:D.startVote,
      reveal:g.index===g.total-1 ? D.finish : D.break,done:D.again})[g.stage];
  }
  function hostStage() {
    host.dataset.stage=g.stage;
    if (g.stage==="done") {
      PartyShow.finale(host,studio,players,g.results,(c,id)=>paint(c,g.best.find(p=>p.id===id).ink));
      $("back").onclick=()=>action("end");
      $("finish-close").onclick=()=>{if(confirm(R.confirm)) send({type:"close"});};
    } else if (g.stage==="draw") {
      host.innerHTML=`<div class="dp-interlude"><div><h2>${D.phones}</h2><p id="submissions"></p></div>
        <canvas id="fetch-scene" aria-hidden="true"></canvas></div>`;
      stopFetch=partyFetch($("fetch-scene"),performance.now(),60);
    } else if (g.entries) {
      host.innerHTML=`<h2>${S.prompts[g.prompt]}</h2><div id="gallery"></div>`;
      PartyShow.gallery($("gallery"),studio,g.entries,g.counts,paint);
    } else {
      host.innerHTML=`<div class="dp-interlude"><h2>${g.stage==="ready" ? D.phones :
        D.next+" · "+(g.index+2)+"/"+g.total}</h2><div class="dp-pup" aria-hidden="true"></div></div>`;
    }
  }
  function playerStage() {
    const phone=$("phone");
    phone.innerHTML='<strong id="phone-clock" role="timer"></strong>';
    const subject=S.prompts[g.prompt];
    if (g.stage==="done") {
      PartyShow.recap(phone,studio,players,g.results,me,subject,c=>paint(c,g.ink));
    } else if (g.stage==="draw") {
      phone.innerHTML+=`<strong>${S.drawPrompt.replace("{prompt}",subject[0].toLowerCase()+subject.slice(1))}</strong>`;
      if (g.submitted) {
        phone.innerHTML+=`<div class="dp-studio">${studio.canvasTag}<div role="status"><strong>${D.submitted}</strong><p>${D.waiting}</p></div></div>`;
        studio.replay(phone.querySelector("canvas").getContext("2d"),drawings[me]);
      } else studio.sketch(me,active,submit,dirty);
    } else if (g.entries) {
      const canVote=g.stage==="vote" && g.slot<0 && g.choice===undefined;
      const message=g.slot>=0 ? S.noVote+" · "+D.labels[g.slot] :
        g.choice!==undefined ? D.picked.replace("{choice}",D.labels[g.choice]) : canVote ? S.favorite : D.reveal;
      phone.innerHTML+=`<h3>${subject}</h3><p>${message}</p><div class="dp-ballot"></div>`;
      PartyShow.gallery(phone.querySelector(".dp-ballot"),studio,g.entries,g.counts,paint,
        canVote ? choice=>{ if (active()) action("vote",{choice}); } : null);
    } else phone.innerHTML+=`<h3>${D[g.stage]}</h3><p>${D.wait}</p>`;
  }
  function update(state,id,receipt=false) {
    const fresh=g?.id!==state.game.id;
    g=state.game;
    players=state.players;
    me=id;
    // A private vote/submit receipt has no new clock sample.
    if (!receipt) until=performance.now()+g.remaining;
    const key=[g.id,g.stage,g.index,g.submitted,g.choice].join("/");
    if (fresh) drawings[me]=[];
    if (!isHost && g.stage==="draw" && g.ink && (fresh || g.submitted)) {
      drawings[me]=unpack(g.ink);
    }
    if (isHost) buttons();
    if (screen!==key) {
      screen=key;
      stopFetch?.();
      stopFetch=null;
      clearTimeout(draftTimer);
      draftTimer=null;
      unsaved=false;
      if (isHost) hostStage();
      else playerStage();
    }
    progress(g.submittedCount);
    tick();
    if (!interval) interval=setInterval(tick,150);
  }
  function controls(busy) {
    blocked=busy;
    if (isHost) {
      for (const button of main.querySelectorAll(".dp-controls button:not(#fullscreen),#back,#finish-close"))
        button.disabled=busy;
    } else {
      if (!busy && unsaved && !draftTimer) dirty();
      for (const b of main.querySelectorAll(".dp-ballot button")) b.disabled=busy;
    }
  }
  function stop() {
    clearInterval(interval);
    clearTimeout(draftTimer);
    stopFetch?.();
    if (isHost) {
      host.dataset.stage="lobby";
      host.replaceChildren(...lobby);
      $("clock").textContent="";
    }
  }
  if (isHost) {
    $("start").onclick=()=>g.stage==="done" ? action("again",{timed:g.timed}) : action("advance");
    $("timer").onclick=()=>action("timer",{timed:!g.timed,paused:false});
    $("pause").onclick=()=>action("timer",{timed:true,paused:!g.paused});
    $("leave").onclick=()=>{ if (confirm(D.leave)) action("end"); };
  }
  return {update,controls,progress,stop};
};

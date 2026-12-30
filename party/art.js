// Shared phone canvas and local sketches for both playground modes.
window.partyStudio = function (S,drawings,panel=document.getElementById("phone")) {
  const $=id=>panel.ownerDocument.getElementById(id);
  const colors=["black",...window.DeetsColors.PRESETS.slice(0,3),"gold","white"];
  const names=[S.colors[4],S.colors[3],S.colors[1],S.colors[0],S.colors[2],S.eraser];
  const canvasTag='<canvas width="800" height="600"></canvas>';
  function blank(ctx) {
    ctx.fillStyle="white";
    ctx.fillRect(0,0,800,600);
    ctx.lineCap=ctx.lineJoin="round";
  }
  function segment(ctx,color,a,b) {
    ctx.strokeStyle=colors[color];
    ctx.lineWidth=color===5 ? 48 : 10;
    ctx.beginPath();
    ctx.moveTo(...a);
    ctx.lineTo(...b);
    ctx.stroke();
  }
  function replay(ctx,strokes) {
    blank(ctx);
    for (const stroke of strokes) {
      if (stroke.clear) blank(ctx);
      else stroke.points.forEach((p,i)=>segment(ctx,stroke.color,stroke.points[i-1] || p,p));
    }
  }
  function sketch(id,enabled,onSubmit,changed) {
    panel.insertAdjacentHTML("beforeend",`<div class="dp-studio"><canvas id="sketch" width="800" height="600" aria-label="${S.sketch}"></canvas>
        <div class="dp-pens"><div class="dp-ink">${colors.map((c,i)=>`
          <button aria-label="${names[i]}" title="${names[i]}" style="--ink:${c}">
          ${i===5 ? "⌫" : "<span></span>"}</button>`).join("")}</div>
          <div class="dp-edits"><button id="art-undo">${S.undo}</button>
            <button id="art-clear">${S.clear}</button>
            ${onSubmit ? `<button class="primary" id="art-submit">${S.drawing.submit}</button>` : ""}</div></div></div>`);
    const strokes=drawings[id], canvas=$("sketch"), ctx=canvas.getContext("2d");
    const swatches=panel.querySelectorAll(".dp-ink button");
    const submit=$("art-submit");
    let ink=0, pointer=null, stroke;
    function tools() {
      $("art-undo").disabled=!strokes.length;
      $("art-clear").disabled=!strokes.length || !!strokes.at(-1).clear;
      if (submit) submit.disabled=pointer!==null || $("art-clear").disabled;
      swatches.forEach((b,i)=>b.setAttribute("aria-pressed",String(i===ink)));
    }
    swatches.forEach((b,i)=>b.onclick=()=>{ ink=i; tools(); });
    if (submit) submit.onclick=()=>{
      if (pointer===null && enabled()) onSubmit();
    };
    $("art-undo").onclick=()=>{
      if (pointer!==null || !enabled()) return;
      strokes.pop();
      changed?.();
      replay(ctx,strokes);
      tools();
    };
    $("art-clear").onclick=()=>{
      if (pointer!==null || !enabled()) return;
      strokes.push({clear:true});
      changed?.();
      blank(ctx);
      tools();
    };
    function append(e) {
      if (e.pointerId!==pointer || !enabled()) return;
      const box=canvas.getBoundingClientRect();
      const samples=e.getCoalescedEvents?.();
      for (const p of samples?.length ? samples : [e]) {
        const point=[(p.clientX-box.left)*canvas.width/box.width,(p.clientY-box.top)*canvas.height/box.height];
        const prev=stroke.points.at(-1);
        if (prev && prev[0]===point[0] && prev[1]===point[1]) continue;
        segment(ctx,stroke.color,prev || point,point);
        stroke.points.push(point);
      }
      changed?.();
    }
    canvas.onpointerdown=e=>{
      if (pointer!==null || !e.isPrimary || e.button!==0 || !enabled()) return;
      e.preventDefault();
      pointer=e.pointerId;
      canvas.setPointerCapture(pointer);
      stroke={color:ink,points:[]};
      strokes.push(stroke);
      append(e);
      tools();
    };
    canvas.onpointermove=append;
    canvas.onpointerup=e=>{
      if (pointer!==e.pointerId) return;
      append(e);
      pointer=null;
      tools();
    };
    canvas.onpointercancel=canvas.onlostpointercapture=e=>{
      if (pointer===e.pointerId) {
        pointer=null;
        tools();
      }
    };
    canvas.oncontextmenu=e=>e.preventDefault();
    replay(ctx,strokes);
    tools();
  }

  // Local stand-ins for unplayed seats. A hand-drawn entry always takes precedence.
  function sample(ctx,t,prompt) {
    blank(ctx);
    ctx.save();
    ctx.translate(400,350);
    ctx.rotate([-.13,.09,-.05,.16][t]);
    ctx.scale([1,.9,1.1,.96][t],[.95,1.1,.88,1][t]);
    ctx.lineWidth=10+t;
    const accent=colors[t+1];
    function oval(x,y,w,h,fill,stroke="black") {
      ctx.beginPath();
      ctx.ellipse(x,y,w,h,0,0,2*Math.PI);
      if (fill) { ctx.fillStyle=fill; ctx.fill(); }
      ctx.strokeStyle=stroke;
      ctx.stroke();
    }
    function line(points,color="black") {
      ctx.beginPath();
      points.forEach(([x,y])=>ctx.lineTo(x,y));
      ctx.strokeStyle=color;
      ctx.stroke();
    }
    const [kind,accessory]=prompt.split("-");
    if (kind==="cat") line([[-156,-55],[-162,-185],[-55,-115],[55,-115],[162,-185],[156,-55]]);
    if (kind==="bear" || kind==="rabbit" || kind==="dog") {
      for (const side of [-1,1]) {
        if (kind==="rabbit") oval(side*96,-152,40,115,"white");
        else if (kind==="dog") oval(side*167,0,48,125,accent);
        else oval(side*130,-112,58,55,accent);
      }
    }
    if (kind==="robot") {
      line([[-170,-125],[170,-125],[170,120],[-170,120],[-170,-125]]);
      line([[0,-125],[0,-204]]);
      oval(0,-210,20,20,accent);
    } else oval(0,0,174,142,"white");
    for (const side of [-1,1]) {
      oval(side*70,-28,accessory==="glasses"?56:18,accessory==="glasses"?36:22,"black");
      if (accessory!=="glasses") oval(side*70-3,-34,4,4,"white","white");
      if (kind==="cat") for (let i=0;i<3;i++) line([[side*70,30+i*12],[side*226,5+i*36]]);
    }
    line([[-50,69],[-25,86],[18,88],[50,65]]);
    if (kind==="snowman") line([[0,4],[111,26],[0,31],[0,4]],colors[4]);
    if (accessory==="smile") {
      line([[-76,52],[-55,83],[-18,99],[20,99],[56,83],[76,52]],accent);
    } else if (accessory==="bow") line([[-80,135],[80,200],[80,135],[-80,200],[-80,135]],accent);
    else if (accessory==="party") {
      line([[-70,-138],[0,-272],[70,-138],[-70,-138]],accent);
      oval(0,-272,15,15,accent);
    } else if (accessory==="top") {
      line([[-164,-130],[154,-130]]);
      line([[-97,-130],[-97,-240],[97,-240],[97,-130],[-97,-130]],accent);
    } else if (accessory==="glasses") line([[-17,-36],[17,-36]]);
    else if (accessory==="crown") line([[-69,-138],[-70,-203],[-32,-171],[0,-225],[32,-171],[70,-203],[69,-138],[-69,-138]],accent);
    else if (accessory==="balloon") {
      line([[107,140],[259,172],[275,-70]]);
      oval(275,-140,57,75,accent);
    }
    ctx.restore();
  }

  return {sketch,replay,sample,canvasTag};
};

// One local phone can switch between artists. Store strokes in canvas coordinates
// so rotating the phone or changing seats never resamples a drawing.
window.partyArt = function ({demo,players,human,S,onReady,finish}) {
  const $=id=>document.getElementById(id);
  const E=window.PartyEngine, host=$("art"), panel=$("phone"), picker=$("player");
  const round=E.artRound(players,performance.now(),Object.keys(S.prompts),Math.random,demo);
  const manual=new Set(), drawings=players.map(()=>[]);
  const {sketch,replay,sample,canvasTag}=window.partyStudio(S,drawings);
  const original=picker.onchange;
  const landscape=matchMedia("(orientation: landscape)");
  function focusPad() {
    if (stage==="draw" && $("sketch") && matchMedia("(max-width: 60rem)").matches) {
      panel.scrollIntoView({block:"center",behavior:"instant"});
    }
  }
  landscape.addEventListener("change",focusPad);
  let id=human, stage, timer, stopFetch, clock;
  const teamLabel=t=>`<span class="dp-label" style="--team:var(--gseat-${t})">${S.teams[t]}</span>`;
  host.hidden=false;
  picker.value=id;
  host.innerHTML='<strong id="art-clock" role="timer"></strong><div id="art-stage"></div>';
  const scene=$("art-stage");

  function gallery() {
    scene.innerHTML=E.teams.map(t=>`<div class="dp-entry">${canvasTag}
      <div class="dp-row">${teamLabel(t)}<b></b></div></div>`).join("");
    scene.querySelectorAll("canvas").forEach((canvas,t)=>{
      const ctx=canvas.getContext("2d");
      const artist=round.current.artists[t];
      if (drawings[artist].length || (!demo && artist===human)) replay(ctx,drawings[artist]);
      else sample(ctx,t,round.current.prompt);
    });
  }
  function phone() {
    const group=round.current, ballot=round.index, voter=id;
    const artist=group.artists.includes(id);
    const header='<strong id="phone-clock" role="timer"></strong>';
    if (stage==="rest" || stage==="break") {
      panel.innerHTML=header;
    } else if (stage==="draw") {
      const prompt=S.prompts[round.groups[round.assignments[id]].prompt];
      panel.innerHTML=header+`<strong>${S.drawPrompt.replace("{prompt}",prompt[0].toLowerCase()+prompt.slice(1))}</strong>`;
      sketch(id,()=>voter===id && round.canDraw(voter,performance.now()));
      if (demo) sample($("sketch").getContext("2d"),players[id].team,round.groups[round.assignments[id]].prompt);
    } else {
      const choice=group.votes.get(id);
      const buttons=E.teams.map(t=>`<button>${canvasTag}${teamLabel(t)}</button>`).join("");
      panel.innerHTML=header+`<h3>${S.prompts[group.prompt]}</h3>`+(artist ? S.noVote :
        choice!==undefined ? `<p>${S.voted} · ${S.teams[choice]}</p>` :
        stage==="done" ? S.timeUp : `<p>${S.favorite}</p><div class="dp-ballot">${buttons}</div>`);
      if (!demo && stage==="vote" && !artist) manual.add(id);
      const entries=scene.querySelectorAll("canvas");
      panel.querySelectorAll(".dp-ballot button").forEach((btn,t)=>{
        btn.querySelector("canvas").getContext("2d").drawImage(entries[t],0,0);
        btn.onclick=()=>{
          if (id!==voter || !round.vote(ballot,voter,t,performance.now())) return;
          phone();
          tick();
        };
      });
    }
    $("phone-clock").textContent=clock;
    panel.scrollTop=0;
    focusPad();
  }
  picker.onchange=()=>{ id=Number(picker.value); phone(); };
  function standings() {
    scene.innerHTML=`<div class="dp-artists"><strong>${S.totalVotes}</strong>
      ${E.teams.map(t=>`<div class="dp-row">${teamLabel(t)}<b>${round.scores[t]}</b></div>`).join("")}</div>`;
  }
  let shown=-1;
  function tick() {
    const now=performance.now();
    const voted=round.current.votes.has(id);
    round.update(now,manual);
    const next=round.phase(now);
    const group=round.current;
    if (stage!==next || shown!==round.index) {
      stage=next;
      shown=round.index;
      if (stopFetch) { stopFetch(); stopFetch=null; }
      if (stage==="rest") {
        scene.innerHTML=`<div class="dp-artists"><strong>${S.drawReady}</strong></div>`;
      } else if (stage==="draw") {
        scene.innerHTML='<canvas id="fetch-scene" aria-hidden="true"></canvas>';
        stopFetch=window.partyFetch($("fetch-scene"),round.drawAt,demo ? E.demoMs/1000 : 60);
      } else if (stage==="vote") {
        manual.clear();
        if (group.voters.length && group.artists.includes(id)) {
          id=group.voters.find(v=>players[v].team===players[human].team);
          picker.value=id;
        }
        gallery();
        onReady(advance,S.endVote);
      } else {
        standings();
        if (stage==="break") onReady(advance,S.skipWait);
      }
      phone();
    } else if (demo && stage==="vote" && !voted && group.votes.has(id)) phone();
    if (stage==="vote") {
      scene.querySelectorAll("b").forEach((el,t)=>{
        const text=S.votes+" "+group.counts[t];
        if (el.textContent!==text) el.textContent=text;
      });
    }
    if (stage==="done") {
      clearInterval(timer);
      const best=Math.max(...round.scores);
      const winners=E.teams.filter(t=>round.scores[t]===best).map(t=>S.teams[t]);
      clock=best ? S.winner+" · "+winners.join(", ") : S.noVotes;
      picker.disabled=true;
      finish(round.scores.slice(),players.map(p=>round.groups[round.assignments[p.id]].counts[p.team]));
    } else {
      const seconds=round.remaining(now);
      if (stage==="rest" || stage==="break") {
        clock=(stage==="rest" ? S.drawIn : S.voteIn).replace("{s}",seconds);
      } else {
        const label=stage==="vote" ? `${S.vote} ${shown+1}/${round.groups.length}` : S.draw;
        clock=label+" | "+seconds+"s";
      }
    }
    if ($("art-clock").textContent!==clock) $("art-clock").textContent=$("phone-clock").textContent=clock;
  }
  function advance() {
    round.advance(performance.now());
    tick();
  }
  onReady(advance,S.showArt);
  tick();
  timer=setInterval(tick,100);
  return ()=>{
    clearInterval(timer);
    if (stopFetch) stopFetch();
    landscape.removeEventListener("change",focusPad);
    picker.onchange=original;
    picker.disabled=false;
    host.hidden=true;
    host.replaceChildren();
  };
};

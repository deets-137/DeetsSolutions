// One in-memory room, with a switchable phone for local playtesting.
window.partyDrawing = function (main,S) {
  "use strict";
  const D=S.drawing, E=window.PartyEngine;
  const $=id=>document.getElementById(id) || panel.querySelector("#"+id);
  const teamName=t=>t===null ? D.none : S.team+" "+(t+1);
  const prompt=g=>S.prompts[g.prompt];
  const letters=D.labels;
  const color=t=>t===null ? "var(--title)" : "var(--gseat-"+t+")";
  const percent=row=>(row.points/10)+"%";
  const list=(items,fn)=>items.map(fn).join("");
  const players=[];
  let game, studio, drawings, results, stopFetch, interval;
  let selected=-1, timed=true, previous=[], manual=new Set(), human;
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
        <button id="advance-stage" class="primary"></button>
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
  let presenting=false, native=false;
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
    doc.querySelector(".dp-host > h1").textContent=tv ? D.tvTitle : S.name+" · "+D.title;
    doc.defaultView.scrollTo(0,0);
  }
  tvPreview.onclick=()=>{
    tvPreview.setAttribute("aria-pressed",String(tvPreview.getAttribute("aria-pressed")!=="true"));
    layoutHost();
  };
  function present(full) {
    presenting=full;
    screenBox.classList.toggle("dp-expanded",full);
    fullscreen.textContent=full ? D.exitTV : D.fullscreen;
    fitHost();
    layoutHost();
  }
  function syncFullscreen() {
    const active=(document.fullscreenElement || document.webkitFullscreenElement)===screenBox;
    if (active===native) return;
    native=active;
    if (native) fullscreen.textContent=D.exitFullscreen;
    else present(false);
  }
  fullscreen.onclick=async()=>{
    if (!presenting) {
      present(true);
      const request=screenBox.requestFullscreen || screenBox.webkitRequestFullscreen;
      if (request) {
        try { await request.call(screenBox,{navigationUI:"hide"}); }
        catch { /* Keep the TV layout in the tab. */ }
      }
      return;
    }
    if (!native) return present(false);
    try {
      await (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    } catch {
      if (native) desktop.contentWindow.DeetsToast?.push({kind:"warn",text:D.fullscreenError});
    }
  };
  function leaveTV(event) {
    if (event.key==="Escape" && presenting && !event.defaultPrevented) fullscreen.click();
  }
  document.addEventListener("keydown",leaveTV);
  document.addEventListener("fullscreenchange",syncFullscreen);
  document.addEventListener("webkitfullscreenchange",syncFullscreen);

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
    picker.replaceChildren(...players.map(p=>new Option(p.name,p.id)));
    if (!game && players.length<80) picker.prepend(new Option(D.newPhone,-1));
    picker.value=selected;
  }
  const cards=new WeakMap();
  function stackTeams() {
    const roster=$("roster"), doc=roster.ownerDocument, win=doc.defaultView;
    const motion=win.matchMedia("(prefers-reduced-motion: no-preference)").matches;
    const before=new Map();
    // Measure in the host viewport. A second move starts wherever the first
    // glide has reached, even if the laptop preview itself is scaled.
    const previousCards=roster.querySelectorAll(".dp-member");
    if (motion) previousCards.forEach(card=>before.set(card,card.getBoundingClientRect()));
    previousCards.forEach(card=>card.getAnimations().forEach(animation=>animation.cancel()));

    const groups=[[],[],[],[],[]];
    for (const player of players) {
      let card=cards.get(player);
      if (!card) {
        card=doc.createElement("li");
        card.className="dp-member";
        cards.set(player,card);
      }
      if (card.textContent!==player.name) card.textContent=card.title=player.name;
      groups[player.team ?? 4].push(card);
    }
    groups.forEach((members,i)=>{
      const group=roster.children[i];
      group.hidden=i===4 && !members.length;
      group.querySelector("b").textContent=members.length;
      group.querySelector("ul").replaceChildren(...members);
    });
    const rows=Math.max(...groups.slice(0,4).map(g=>g.length))+Math.ceil(groups[4].length/4);
    roster.style.setProperty("--rows",Math.max(1,rows));
    roster.classList.toggle("dp-dense",rows>12);
    if (!motion) return;
    const style=win.getComputedStyle(roster);
    const duration=parseFloat(style.getPropertyValue("--dur-glide"))*1000;
    const easing=style.getPropertyValue("--ease-glide").trim();
    const after=groups.flat().map(card=>[card,card.getBoundingClientRect()]);
    for (const [card,rect] of after) {
      const old=before.get(card);
      if (!old) {
        card.animate([{opacity:0,transform:"scale(.95)"},{opacity:1,transform:"none"}],{duration,easing});
        continue;
      }
      const dx=old.left-rect.left, dy=old.top-rect.top;
      if (dx || dy) card.animate([
        {transform:`translate(${dx}px,${dy}px)`},{transform:"none"}
      ],{duration,easing});
    }
  }
  function showRoster() {
    const n=players.length, remaining=80-n;
    $("phase").textContent=D.lobby+" | "+n+" "+(n===1 ? S.player : D.players);
    $("minimum").hidden=n>=6;
    next.disabled=n<6;
    stackTeams();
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
      players.push({id,name,team:null,mock:true});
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
    clearInterval(interval);
    stopFetch?.();
    stopFetch=null;
    game=studio=drawings=results=null;
    host.dataset.stage="lobby";
    host.innerHTML=`<div id="roster" tabindex="0" role="region" aria-labelledby="phase">
        ${list([...E.teams,null],t=>`
          <section class="${t===null ? "dp-solo" : "dp-column"}" style="--team:${t===null ? "var(--subtext)" : color(t)}">
            <h3>${t===null ? D.solo : teamName(t)}<b></b></h3>
            <ul></ul>
          </section>`)}
      </div>`;
    $("sim-controls").hidden=false;
    showRoster();
    controls();
    showPhone();
  }
  function editPlayer(p) {
    phone.innerHTML=`<form class="dp-box" id="join">
      <label for="name">${D.name}</label><input id="name" maxlength="24" required autocomplete="off">
      <label for="team">${D.optional}</label><select id="team">${list([null,...E.teams],t=>
        `<option value="${t ?? ""}">${teamName(t)}</option>`)}</select>
      <small role="alert" id="name-error"></small>
      <button type="submit" class="primary" id="join-button">${p ? D.joined : D.join}</button>
    </form>`;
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
        p={id:selected,mock:false};
        players.push(p);
      }
      p.name=input.value=name;
      p.team=team.value==="" ? null : Number(team.value);
      button.textContent=D.joined;
      button.disabled=true;
      showRoster();
    };
  }
  function start() {
    if (players.length<6) return;
    if (selected<0) selected=0;
    $("sim-controls").hidden=true;
    game=E.drawingGame(players,Object.keys(S.prompts),performance.now(),{timed,previous});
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
    if (game.shouldAdvance(performance.now())) advance();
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
    if (game) $("phase").textContent=D[stage]+(ballot ? " · "+D.set+" "+(game.index+1)+"/"+game.groups.length : "");
    timer.hidden=stage==="done";
    timer.textContent=timed ? D.off : D.on;
    pause.hidden=!playing || !timed;
    pause.textContent=game?.paused ? D.resume : D.pause;
    $("end").hidden=!playing;
    next.textContent=({lobby:D.start,ready:D.startDraw,draw:D.startVote,vote:D.show,
      reveal:game && game.index===game.groups.length-1 ? D.finish : D.break,rest:D.startVote,done:D.again})[stage];
    clock();
  }
  next.onclick=()=>!game || game.stage==="done" ? start() : advance();
  timer.onclick=()=>{
    timed=!timed;
    game?.setTimer(performance.now(),timed);
    controls();
  };
  pause.onclick=()=>{
    game.setTimer(performance.now(),true,!game.paused);
    controls();
  };
  $("end").onclick=()=>{
    const resume=timed && !game.paused;
    if (resume) game.setTimer(performance.now(),true,true);
    if (confirm(D.leave)) lobby();
    else if (resume) game.setTimer(performance.now(),true);
  };

  // Render sketches on demand. Never put a name or team in the ballot DOM.
  function paint(canvas,id) {
    const g=game.assignments[id], ctx=canvas.getContext("2d");
    if (drawings[id].length || id===human) studio.replay(ctx,drawings[id]);
    else studio.sample(ctx,g.artists.indexOf(id),g.prompt);
  }
  function gallery(parent,interactive) {
    const g=game.current, reveal=game.stage==="reveal";
    const highest=Math.max(...g.counts);
    parent.innerHTML=list(g.artists,(_,i)=>{
      const best=reveal && highest>0 && g.counts[i]===highest;
      const tag=interactive ? "button" : "div";
      const label=interactive ? `aria-label="${D.letter.replace("{choice}",letters[i])}"` : "";
      return `<${tag} class="dp-print${best ? " dp-best" : ""}" ${label}>
        ${studio.canvasTag}<span class="dp-row"><strong>${letters[i]}</strong>
        ${best ? `<small>${D.best}</small>` : ""}
        ${reveal ? `<b>${S.votes} · ${g.counts[i]}</b>` : ""}</span></${tag}>`;
    });
    const voter=selected, ballot=game.index;
    g.artists.forEach((artist,i)=>{
      const tile=parent.children[i];
      paint(tile.querySelector("canvas"),artist);
      if (interactive) tile.onclick=()=>{
        if (selected===voter && game.vote(ballot,voter,i,performance.now())) showPhone();
      };
    });
  }

  function showPhone() {
    picker.value=selected;
    phone.ownerDocument.defaultView.scrollTo(0,0);
    if (!game) return editPlayer(players[selected]);
    if (game.stage==="done") return recap();
    const g=game.current, id=selected, own=game.assignments[id];
    phone.innerHTML='<strong id="phone-clock" role="timer"></strong>';
    if (game.stage==="draw") {
      const subject=prompt(own);
      phone.innerHTML+=`<strong>${S.drawPrompt.replace("{prompt}",subject[0].toLowerCase()+subject.slice(1))}</strong>`;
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
      const canVote=!reveal && artist<0 && choice===undefined;
      if (canVote) manual.add(id);
      const message=artist>=0 ? S.noVote+" · "+letters[artist] :
        choice!==undefined ? D.picked.replace("{choice}",letters[choice]) : reveal ? D.reveal : S.favorite;
      phone.innerHTML+=`<h3>${prompt(g)}</h3><p>${message}</p><div class="dp-ballot"></div>`;
      gallery(phone.querySelector(".dp-ballot"),canVote);
    } else {
      phone.innerHTML+=`<h3>${D[game.stage]}</h3><p>${D.wait}</p>`;
    }
    clock();
  }

  function render() {
    stopFetch?.();
    stopFetch=null;
    const stage=game.stage;
    host.dataset.stage=stage;
    if (stage==="done") {
      clearInterval(interval);
      results=game.standings();
      finale();
    } else if (stage==="draw") {
      host.innerHTML=`<div class="dp-interlude"><div><h2>${D.phones}</h2><p id="submissions"></p></div>
        <canvas id="fetch-scene" aria-hidden="true"></canvas></div>`;
      progress();
      stopFetch=window.partyFetch($("fetch-scene"),performance.now(),60);
    } else if (stage==="vote" || stage==="reveal") {
      if (stage==="vote") manual=new Set();
      host.innerHTML=`<h2>${prompt(game.current)}</h2><div id="gallery"></div>`;
      gallery($("gallery"),false);
    } else {
      host.innerHTML=`<div class="dp-interlude"><h2>${stage==="ready" ? D.phones :
        D.next+" · "+(game.index+2)+"/"+game.groups.length}</h2>
        <div class="dp-pup" aria-hidden="true"></div></div>`;
    }
    controls();
    showPhone();
  }

  function finale() {
    const {individual,averages}=results;
    host.innerHTML=`
      <div class="dp-actions"><button id="close-room">${D.close}</button><button id="back">${D.back}</button></div>
      <div class="dp-awards">
        <div class="dp-row"><div class="dp-presenter"></div><h3>${D.top}</h3><div class="dp-pup"></div></div>
        <div id="winners">${list(individual.slice(0,5),p=>`
          <div>${studio.canvasTag}<strong>#${p.place} · <span></span></strong><b>${p.points} · ${percent(p)}</b></div>`)}</div>
        <div class="dp-confetti" aria-hidden="true">${list(Array.from({length:32}),(_,i)=>
          `<i style="--x:${i*31%100}%;--fall:${i%7};--team:${color(i%4)}"></i>`)}</div>
      </div>
      ${averages.length ? `<h3>${D.teams}</h3><div class="dp-averages">${list(averages,t=>`
        <div class="dp-place" style="--team:${color(t.team)}" data-place="${t.place}">
          <b>#${t.place}</b><span class="dp-label">${teamName(t.team)}</span><b>${t.points}</b></div>`)}</div>` : ""}
      <h3 id="all-players">${S.leaderboard} · ${players.length}</h3>
      <div class="dp-ranking" tabindex="0" role="region" aria-labelledby="all-players">
        <table><thead><tr>${list([S.rank,S.player,S.votes,D.share,D.points],s=>`<th scope="col">${s}</th>`)}</tr></thead>
        <tbody>${list(individual,p=>`<tr><td>#${p.place}</td><th scope="row"></th>
          <td>${p.votes}/${p.total}</td><td>${percent(p)}</td><td><b>${p.points}</b></td></tr>`)}</tbody></table>
      </div>`;
    host.querySelectorAll("tbody th").forEach((el,i)=>{ el.textContent=players[individual[i].id].name; });
    Array.from($("winners").children).forEach((tile,i)=>{
      const id=individual[i].id;
      tile.querySelector("span").textContent=players[id].name;
      paint(tile.querySelector("canvas"),id);
    });
    $("back").onclick=lobby;
    $("close-room").onclick=()=>{
      if (!confirm(D.reset)) return;
      players.length=0;
      previous=[];
      selected=-1;
      $("size").value=40;
      timed=true;
      lobby();
    };
  }
  function recap() {
    const p=results.individual.find(row=>row.id===selected);
    const team=results.averages.find(row=>row.team===p.team);
    phone.innerHTML=`<h3>${S.recap}</h3>
      <div class="dp-wallet"><div>${S.rank}<b>#${p.place} / ${players.length}</b></div>
        <div>${D.points}<b>${p.points}</b></div></div>
      <strong>${prompt(game.assignments[selected])}</strong>${studio.canvasTag}
      <div class="dp-row">${S.artVotes}<b>${p.votes} / ${p.total}</b></div>
      <div class="dp-row">${D.share}<b>${percent(p)}</b></div>
      ${team ? `<div class="dp-row">${teamName(p.team)} · ${S.teamPlace}<b>#${team.place}</b></div>` : ""}`;
    paint(phone.querySelector("canvas"),selected);
  }
  panel.inert=true;
  mount(desktop,"host",$("retry-host"));
  mount(frame,"player",$("retry-phone"));
};

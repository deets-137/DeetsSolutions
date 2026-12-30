// The playground frames use the same header and supply their own mock session.
(()=>{
  "use strict";
  if (window.top!==window.self) return;
  const {S,buildRoster,stackTeams,buildForm,bindFullscreen}=window.PartyLobby;
  const D=S.drawing, R=S.rooms, $=id=>document.getElementById(id);
  const main=$("main"), url=new URL(location.href);
  const port=url.searchParams.get("partyPort");
  const local=/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && /^\d{4,5}$/.test(port);
  const api=local ? "http://127.0.0.1:"+port : "https://party-api.deets.solutions";
  const transport=DeetsTransport.create({
    api,allowOverride:false,joinErrors:["invalid","denied","locked","slow"],
    joinFields:({tab,role,generation,team,epoch})=>({tab,role,generation,team,epoch,reuseEntries:true})
  });
  const home=new URL("/party/",location.origin);
  if (local) home.searchParams.set("partyPort",port);
  const link=(param,code)=>{
    const target=new URL(home);
    target.searchParams.set(param,code);
    return target.href;
  };
  const randomKey=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,"0")).join("");
  const tab=randomKey(), identities=new Map();
  let code="", epoch="", role="", key="", credential, connection, ended=false, offline=false;
  let state, myId, pending=false, checking, editing=false, match, timed=true;
  main.classList.add("party","dp-drawing","dp-live");
  DeetsColors.PRESETS.slice(0,4).forEach((c,t)=>main.style.setProperty("--gseat-"+t,c));
  const notify=(message,kind="warn")=>DeetsToast.push({kind,text:message});
  const message=error=>Object.hasOwn(R,error?.code) ? R[error.code] : R.unavailable;
  function read() {
    try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
  }
  function write(value) {
    try { localStorage.setItem(key,JSON.stringify(value)); }
    catch { throw {code:"storage"}; }
  }
  function finish(reason) {
    if (ended) return;
    ended=true;
    clearInterval(checking);
    match?.stop();
    connection?.close();
    if (reason==="closed" && read()?.epoch===epoch) localStorage.removeItem(key);
    document.documentElement.classList.remove("dp-tv");
    main.className="site-main party dp-live";
    main.innerHTML=`<h1>${S.name}</h1><p role="status">${R[reason] || R.unavailable}</p>
      <div><a href="${home.href}">${R.back}</a></div>`;
    if (document.fullscreenElement) document.exitFullscreen().catch(()=>{});
  }
  async function post(path) {
    const response=await fetch(api+path,{method:"POST",cache:"no-store",signal:AbortSignal.timeout(12000)});
    const body=await response.json();
    if (!response.ok) throw {code:body.error};
    return body;
  }
  function landing() {
    main.innerHTML=`<h1>${S.name}</h1>
      <div class="dp-entry-points">
        <div class="dp-box">
          <form id="find">
            <h2>${R.enter}</h2>
            <label for="code">${R.enterCode}</label>
            <div class="dp-code-row">
              <input id="code" required maxlength="4" autocapitalize="characters" autocomplete="off" spellcheck="false">
              <button class="primary" id="continue">${R.open}</button>
            </div>
          </form>
          <section>
            <h2>${R.host}</h2>
            <p>${R.shareCode}</p>
            <button id="create">${R.create}</button>
          </section>
        </div>
      </div>`;
    $("find").onsubmit=event=>{
      event.preventDefault();
      const input=$("code").value.trim().toUpperCase();
      if (!/^[A-Z]{4}$/.test(input)) return notify(R.codeError);
      location.assign(link("room",input));
    };
    $("create").onclick=async()=>{
      $("create").disabled=true;
      try {
        // Verify storage before creating a room whose host would be lost.
        try { localStorage.setItem(tab,"1");localStorage.removeItem(tab); }
        catch { throw {code:"storage"}; }
        const room=await post("/rooms");
        key="party:host:"+room.code;
        write({token:room.token,epoch:room.epoch,generation:0});
        location.assign(link("host",room.code));
      } catch (e) { notify(message(e)); $("create").disabled=false; }
    };
  }
  function hostView() {
    main.classList.add("dp-host");
    main.innerHTML=`<h1>${S.name}</h1>
      <section id="host" class="dp-box">
        <div class="dp-row"><h2 id="phase" aria-live="polite"></h2><strong id="clock" role="timer"></strong><strong id="status"></strong></div>
        <div class="dp-row dp-controls">
          <div class="dp-actions">
            <button id="timer"></button><button id="pause" hidden></button>
            <button id="fullscreen">${D.fullscreen}</button>
          </div>
          <div class="dp-actions">
            <small id="minimum">${D.minimum}</small><button id="leave" hidden>${D.end}</button>
            <button id="close-room">${R.close}</button><button id="lock"></button>
            <button class="primary" id="start">${D.start}</button>
          </div>
        </div>
        <div id="stage" data-stage="lobby">
          <aside id="join-card">
            <canvas id="qr" aria-label="${R.scan}"></canvas>
            <div><small>${R.scan}</small><strong id="room-code"></strong><small id="join-site"></small></div>
          </aside>
          <div id="members"></div>
        </div>
      </section>`;
    $("room-code").textContent=code;
    $("join-site").textContent=home.host+home.pathname;
    paintPartyQR($("qr"),link("room",code));
    buildRoster($("members"));
    const root=document.documentElement;
    bindFullscreen(root,$("fullscreen"),()=>root.classList.contains("dp-tv"),full=>{
      root.classList.toggle("dp-tv",full);
      main.querySelector("h1").textContent=full && state?.game?.stage!=="quiz" ? D.tvTitle : S.name;
      $("fullscreen").textContent=full ? D.exitTV : D.fullscreen;
      window.scrollTo(0,0);
    });
    $("lock").onclick=()=>send({type:"lock",locked:!state.locked});
    $("close-room").onclick=()=>{ if (confirm(R.confirm)) send({type:"close"}); };
  }
  function playerView(player) {
    main.classList.add("dp-player");
    main.innerHTML=`<section id="phone">
      <div class="dp-row"><h2>${R.room} · ${code}</h2><a href="${home.href}">${R.other}</a></div>
      <strong id="status" role="status"></strong><div id="profile"></div>
    </section>`;
    buildForm($("profile"),player);
    $("name").value=player?.name || "";
    $("team").value=player?.team ?? "";
    editing=!player;
    $("name").oninput=$("team").onchange=()=>{
      editing=true;
      $("name-error").textContent="";
      controls();
    };
    $("join").onsubmit=e=>{
      e.preventDefault();
      if (pending || !editing || offline) return;
      const name=$("name").value.trim(),team=$("team").value==="" ? null : Number($("team").value);
      if (!name) return notify(R.invalid);
      if (connection) send({type:"edit",name,team});
      else connect({name,create:true});
    };
    controls();
  }
  function controls() {
    if (ended || !$("status")) return;
    const blocked=offline || pending;
    if (match) {
      $("status").textContent=offline ? R.offline : "";
      match.controls(blocked);
      return;
    }
    $("status").textContent=offline ? R.offline : state?.locked ? R.locked :
      role==="player" && state ? R.joined : "";
    if (role==="host") {
      $("timer").hidden=$("lock").hidden=$("close-room").hidden=false;
      $("pause").hidden=$("leave").hidden=true;
      $("minimum").hidden=state.players.length>=6;
      $("start").disabled=blocked || state.players.length<6;
      $("start").textContent=D.start;
      $("start").onclick=()=>send({type:"start",timed});
      $("timer").disabled=blocked;
      $("timer").textContent=timed ? D.off : D.on;
      $("timer").onclick=()=>{ timed=!timed; controls(); };
      $("lock").textContent=state.locked ? R.unlock : R.lock;
      $("lock").disabled=$("close-room").disabled=blocked;
    } else {
      $("name").disabled=$("team").disabled=blocked || !!state?.locked;
      $("join-button").disabled=blocked || !!state?.locked || !editing;
      $("join-button").textContent=!state ? D.join : editing ? D.save : D.joined;
    }
  }
  function send(msg) {
    if (offline || pending || !connection || ended) return;
    pending=true;
    controls();
    connection.send(msg);
  }
  async function judge(matchId,move) {
    const res=await fetch(api+"/quiz/"+code,{
      method:"POST",credentials:"include",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({...move,match:matchId,epoch,token:credential.token}),
      signal:AbortSignal.timeout(10000)
    });
    const data=await res.json();
    if (!res.ok) throw {code:data.error};
    return data.quiz;
  }
  function receive(msg) {
    if (ended) return;
    if (msg.type==="tally") {
      const g=state?.game;
      if (role==="host" && g?.stage==="vote" && g.id===msg.match && g.index===msg.index) {
        g.voteCounts=msg.counts;
        PartyShow.tally($("stage"),msg.counts);
      }
      return;
    }
    if (msg.type==="progress" || msg.type==="accepted") {
      const g=state?.game;
      if (!match || !g || g.id!==msg.match) return;
      if (msg.type==="progress") return match.progress(msg.count);
      pending=false;
      if (msg.action==="submit") g.submitted=true;
      if (msg.action==="vote" && g.index===msg.index) g.choice=msg.choice;
      match.update(state,myId,true);
      controls();
      return;
    }
    if (msg.type==="replaced" || msg.type==="closed") return finish(msg.type);
    if (msg.type==="error") {
      if (msg.code==="no-table") return finish("closed");
      pending=false;
      controls();
      notify(match && msg.code==="invalid" ? R.invalidPlay : message(msg));
      if ($("name-error")) $("name-error").textContent=message(msg);
      return;
    }
    if (!["snapshot","state"].includes(msg.type)) return;
    if (msg.game?.reuseEntries) {
      const previous=state?.game;
      if (!previous?.entries || previous.id!==msg.game.id || previous.index!==msg.game.index) {
        // Ask for a full snapshot instead of displaying a mismatched gallery.
        connection.close();
        pending=false;
        connect();
        return;
      }
      msg.game.entries=previous.entries;
    }
    const first=!state;
    if (msg.type==="snapshot") {
      myId=msg.you;
      if (role==="player" && !credential.joined && read()?.tab===tab) {
        credential.joined=true;
        try { write(credential); } catch { notify(R.storage); }
      }
      offline=false;
      pending=false;
    }
    if (msg.ack || state?.game?.stage!==msg.game?.stage) pending=false;
    state=msg;
    if (first && role==="host") hostView();
    if (msg.game) {
      timed=msg.game.timed;
      if (!match) {
        if (role==="player") {
          main.classList.add("dp-player");
          main.innerHTML='<strong id="status" role="status"></strong><section id="phone"></section>';
        }
        match=partyMatch({main,isHost:role==="host",send,judge,draft:packet=>connection.send(packet)});
      }
      match.update(state,myId);
      controls();
      return;
    }
    const returning=!!match;
    match?.stop();
    match=null;
    if (role==="host") {
      $("start").hidden=false;
      main.querySelector("h1").textContent=document.documentElement.classList.contains("dp-tv") ? D.tvTitle : S.name;
      const n=state.players.length;
      $("phase").textContent=D.lobby+" | "+n+" "+(n===1 ? S.player : D.players);
      for (const p of state.players) {
        if (!identities.has(p.id)) identities.set(p.id,{});
        Object.assign(identities.get(p.id),p);
      }
      stackTeams($("roster"),[...identities.values()]);
    } else {
      const me=state.players.find(p=>p.id===myId);
      if (first || returning || msg.ack || msg.type==="snapshot") playerView(me);
      if (msg.ack) notify(R.saved,"success");
    }
    if (msg.ack) pending=false;
    controls();
  }
  function status(value) {
    offline=value==="down";
    clearInterval(checking);
    if (offline) {
      pending=false;
      // The room may expire while a phone sleeps, before a new socket opens.
      const verify=async()=>{
        try { if ((await post("/rooms/"+code)).epoch!==epoch) finish("closed"); }
        catch(e) { if (e.code==="no-table") finish("closed"); }
      };
      verify();
      checking=setInterval(verify,30000);
    }
    controls();
  }
  async function connect(profile={}) {
    if (ended || pending) return;
    pending=true;
    controls();
    try {
      if (read()?.tab!==tab) return finish("replaced");
      connection=await transport.connect(code,{...credential,...profile,role});
      if (ended) return connection.close();
      connection.onStatus(status);
      connection.onMessage(receive);
    } catch(e) {
      pending=false;
      if (ended) return;
      if (e.code==="replaced" || e.code==="closed") return finish(e.code);
      if (e.code==="no-table") return finish("closed");
      if (!$("join")) return failed(e);
      controls();
      $("name-error").textContent=message(e);
      notify(message(e));
    }
  }
  function failed(e) {
    main.innerHTML=`<h1>${S.name}</h1><p role="alert">${message(e)}</p>
      <div class="dp-actions"><a href="${home.href}">${R.back}</a><button id="retry">${R.retry}</button></div>`;
    $("retry").onclick=()=>location.reload();
  }
  async function start() {
    role=url.searchParams.has("host") ? "host" : "player";
    code=(url.searchParams.get(role==="host" ? "host":"room") || "").toUpperCase();
    if (!/^[A-Z]{4}$/.test(code)) return landing();
    main.innerHTML=`<h1>${S.name}</h1><p>${R.pending}</p>`;
    key="party:"+role+":"+code;
    const lookup=await post("/rooms/"+code);
    epoch=lookup.epoch;
    const claim=()=>{
      const saved=read(), old=saved?.epoch===epoch ? saved : null;
      if (!old && role==="host") throw {code:"denied"};
      credential={epoch,token:old?.token || randomKey(),generation:(old?.generation || 0)+1,tab,
        joined:!!old?.joined};
      write(credential);
    };
    if (navigator.locks) await navigator.locks.request(key,claim);
    else claim();
    addEventListener("storage",event=>{
      if (event.key===key && read()?.tab!==tab) finish(read() ? "replaced":"closed");
    });
    addEventListener("pageshow",e=>{ if (e.persisted && read()?.tab!==tab) finish("replaced"); });
    if (role==="player" && !credential.joined) playerView(null);
    else await connect();
  }
  start().catch(failed);
})();

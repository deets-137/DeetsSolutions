import {partyMatch} from "./match.js?v=2027-01-01b";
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
  let fullscreenKeys,exitTimer,exiting;
  function clearExit() {
    clearTimeout(exitTimer);
    exiting=null;
  }
  function finish(reason,error) {
    if (ended) return;
    ended=true;
    clearInterval(checking);
    clearExit();
    PartyLobby.disarm(document);
    fullscreenKeys?.dispose();
    connection?.close();
    try { match?.stop(); } catch (e) { console.warn("Party cleanup",e); }
    if (reason==="closed") {
      try {
        if (read()?.epoch===epoch) localStorage.removeItem(key);
        history.replaceState(null,"",home.href);
      } catch { /* A storage error must not prevent the exit screen. */ }
    }
    document.documentElement.classList.remove("dp-tv");
    main.className="site-main party dp-live";
    main.innerHTML=`<h1>${S.name}</h1><p role="status">${error ? message(error) : R[reason] || R.unavailable}</p>
      <div class="dp-row"><a href="${home.href}">${R.back}</a>${error ? `<button id="retry">${R.retry}</button>` : ""}</div>`;
    if (error) $("retry").onclick=()=>location.reload();
    window.scrollTo(0,0);
    if (document.fullscreenElement || document.webkitFullscreenElement) {
      const exit=document.exitFullscreen || document.webkitExitFullscreen;
      Promise.resolve().then(()=>exit?.call(document)).catch(()=>{});
    }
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
            ${PartyLobby.picker}<button class="primary" id="start">${D.start}</button>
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
    // The four-letter code still works if the browser cannot allocate a canvas.
    try { paintPartyQR($("qr"),link("room",code)); }
    catch { $("qr").hidden=true; }
    buildRoster($("members"));
    const root=document.documentElement;
    fullscreenKeys=bindFullscreen(root,$("fullscreen"),()=>root.classList.contains("dp-tv"),full=>{
      root.classList.toggle("dp-tv",full);
      main.querySelector("h1").textContent=full && state?.game?.stage!=="quiz" ? D.tvTitle : S.name;
      $("fullscreen").textContent=full ? D.exitTV : D.fullscreen;
      window.scrollTo(0,0);
    });
    $("lock").onclick=()=>send({type:"lock",locked:!state.locked});
    PartyLobby.confirmExit($("close-room"),()=>send({type:"close"}));
  }
  function playerView(player) {
    main.classList.add("dp-player");
    main.innerHTML=`<section id="phone">
      <div class="dp-row"><h2>${R.room} · ${code}</h2><a href="${home.href}">${R.other}</a></div>
      <strong id="status" role="status"></strong><div id="profile"></div>
    </section>`;
    buildForm($("profile"),player,state?.scores);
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
    const blocked=offline || pending || !!exiting;
    if (role==="player") phoneControls(blocked);
    if (match) {
      $("status").textContent=offline ? R.offline : exiting || "";
      match.controls(blocked);
      return;
    }
    $("status").textContent=offline ? R.offline : exiting || (state?.locked ? R.locked :
      role==="player" && state ? R.joined : "");
    if (role==="host") {
      $("timer").hidden=$("lock").hidden=$("close-room").hidden=false;
      $("pause").hidden=$("leave").hidden=true;
      const choice=main.querySelector(".dp-game");
      choice.hidden=false;
      choice.disabled=blocked;
      $("minimum").hidden=state.players.length>=PartyLobby.minimum;
      $("start").disabled=blocked || !$("minimum").hidden;
      $("start").textContent=D.start;
      $("start").onclick=()=>send({type:choice.value,timed});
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
    if (offline || pending || exiting || !connection || ended) return;
    if (msg.type==="end" || msg.type==="close") {
      exiting=msg.type==="end" ? R.ending : R.closing;
      // If an acknowledgement is lost, a fresh snapshot resolves the outcome.
      exitTimer=setTimeout(()=>failed({code:"unavailable"}),12000);
    }
    pending=true;
    controls();
    connection.send(msg);
  }
  async function judge(match,move) {
    if (move.action==="drawing") {
      await ownerRequest("admin",{type:"drawing",stage:"quiz",match,revision:move.revision,v:state.v});
      return null; // The new game's snapshot replaces the quiz controller.
    }
    return (await ownerRequest("quiz",{...move,match})).quiz;
  }
  async function ownerRequest(path,move) {
    const res=await fetch(api+"/"+path+"/"+code,{
      method:"POST",credentials:"include",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({...move,epoch,token:credential.token}),
      signal:AbortSignal.timeout(10000)
    });
    const data=await res.json();
    if (!res.ok) throw {code:data.error};
    return data;
  }
  let authorized=false, adminBusy=false, account, checked;
  window.DeetsAccount?.onChange(user=>{
    if (account===user) return;
    checked=null;
    account=user;
    authorized=false;
    if (role==="player" && state) controls();
  });
  async function authorize(user) {
    checked=user;
    try {
      await ownerRequest("admin",{type:"sync"});
      if (account===user) authorized=true;
    } catch (e) {
      if (account===user && e.code!=="owner") {
        notify(message(e));
        checked=null;
        return;
      }
    }
    if (account===user) controls();
  }
  function phoneControls(blocked) {
    const g=state?.game;
    // The compact game header hides the usual desktop account button.
    if (state && !g && account===false) {
      if (!$("owner-login")) {
        const login=document.createElement("button");
        login.id="owner-login";
        login.textContent=R.signIn;
        login.onclick=()=>DeetsAccount.signIn();
        $("phone").append(login);
      }
    } else $("owner-login")?.remove();
    if (!state || g?.stage==="quiz" || !account) {
      $("dp-remote")?.remove();
      return;
    }
    if (!authorized) {
      $("dp-remote")?.remove();
      if (checked!==account && !offline) authorize(account);
      return;
    }
    // A join or rename should not dismiss an open native game picker.
    const existing=$("dp-remote");
    const lobbyKey=timed+"/"+(state.players.length>=PartyLobby.minimum);
    if (!g && existing?.dataset.lobby===lobbyKey) {
      existing.inert=blocked || adminBusy;
      return;
    }
    const panel=PartyLobby.remote($("phone"),g,state.players.length,timed,async(type,extra)=>{
      if (offline || pending || adminBusy || ended || exiting) return;
      if (!g && type==="timer") {
        timed=extra.timed;
        controls();
        return;
      }
      adminBusy=true;
      panel.inert=true;
      try {
        await ownerRequest("admin",{type,...extra,v:state.v,match:g?.id,stage:g?.stage,index:g?.index});
      } catch (e) {
        if (e.code==="owner") authorized=false;
        notify(e.code==="owner" ? S.quiz.owner : message(e));
      } finally {
        adminBusy=false;
        controls();
      }
    },state.final);
    panel.dataset.lobby=g ? "" : lobbyKey;
    panel.inert=blocked || adminBusy;
  }
  function receive(msg) {
    if (ended) return;
    if (msg.type==="draftAck") return match?.draftAck(msg);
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
      clearExit();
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
    if (msg.type==="snapshot" || msg.ack || (!msg.game && exiting===R.ending)) clearExit();
    if (msg.game?.id!==state?.game?.id || msg.game?.stage!==state?.game?.stage)
      PartyLobby.disarm(document);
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
    // A sleeping tab can miss the entire lobby between two games.
    // Drop the previous controller, timers and canvases before rendering the new ID.
    if (match && msg.game && msg.game.id!==state.game.id) {
      match.stop();
      match=null;
    }
    state=msg;
    if (first && role==="host") hostView();
    if (msg.game) {
      timed=msg.game.timed;
      if (!match) {
        if (role==="player") {
          main.classList.add("dp-player");
          const panel=$("dp-remote");
          main.innerHTML='<strong id="status" role="status"></strong><section id="phone"></section>';
          if (panel) $("phone").before(panel);
        }
        match=partyMatch({main,isHost:role==="host",send,judge,draft:packet=>connection.send(packet)});
      }
      match.update(state,myId);
      controls();
      return;
    }
    const returning=!!match;
    if (returning) window.scrollTo(0,0);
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
      stackTeams($("roster"),[...identities.values()],state.scores);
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
      connection.onMessage(msg=>{
        try { receive(msg); }
        catch (e) {
          console.error("Party room render failed",e);
          failed(e);
        }
      });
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
    if (e?.code==="no-table") return finish("closed");
    finish("unavailable",e || {});
  }
  async function start() {
    role=url.searchParams.has("host") ? "host" : "player";
    code=(url.searchParams.get(role==="host" ? "host":"room") || "").toUpperCase();
    if (!/^[A-Z]{4}$/.test(code)) return landing();
    main.innerHTML=`<h1>${S.name}</h1><p role="status">${R.pending}</p>
      <div class="dp-row"><a href="${home.href}">${R.back}</a><button id="retry">${R.retry}</button></div>`;
    $("retry").onclick=()=>location.reload();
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

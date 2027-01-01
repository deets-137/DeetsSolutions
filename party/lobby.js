// Shared host and player DOM for live rooms and the in-memory playground.
window.PartyLobby = (()=>{
  "use strict";
  const S=JSON.parse(JSON.stringify(window.PARTY_STRINGS),(_,v)=>
    typeof v==="string" ? v.replace(/^\[ph\]\s*/,"") : v);
  const D=S.drawing,E={teams:[0,1,2,3]};
  const list=(items,render)=>items.map(render).join("");
  const teamName=t=>t===null ? D.none : S.team+" "+(t+1);
  const color=t=>"var(--gseat-"+t+")";
  function buildRoster(host) {
    host.innerHTML=`<div id="roster" tabindex="0" role="region" aria-labelledby="phase">
        ${list([...E.teams,null],t=>`
          <section class="${t===null ? "dp-solo" : "dp-column"}" style="--team:${t===null ? "var(--subtext)" : color(t)}">
            <h3>${t===null ? D.solo : teamName(t)}<b></b></h3>
            <small hidden></small><ul aria-label="${t===null ? D.solo : teamName(t)}"></ul>
          </section>`)}
      </div>`;
  }
  function buildForm(phone,p,scores) {
    phone.innerHTML=`<form class="dp-box" id="join">
      <label for="name">${D.name}</label><input id="name" maxlength="24" required autocomplete="off">
      <label for="team" ${p ? "" : "hidden"}>${D.optional}</label><select id="team" ${p ? "" : "hidden"}>${list([null,...E.teams],t=>
        `<option value="${t ?? ""}">${teamName(t)}</option>`)}</select>
      ${p?.team!=null && scores?.some(Boolean) ? `<strong>${teamName(p.team)} · ${scores[p.team]} ${D.points}</strong>` : ""}
      <small role="alert" id="name-error"></small>
      <button type="submit" class="primary" id="join-button">${p ? D.joined : D.join}</button>
    </form>`;
  }
  // The site tokens use seconds, but the local motion picker writes milliseconds.
  function milliseconds(style,property) {
    const value=style.getPropertyValue(property).trim();
    const time=parseFloat(value);
    return Number.isFinite(time) && time>0 ? time*(value.endsWith("ms") ? 1 : 1000) : 0;
  }
  const cards=new WeakMap(), nextFade=new WeakMap();
  function stackTeams(roster,players,scores) {
    const doc=roster.ownerDocument, win=doc.defaultView;
    const motion=win.matchMedia("(prefers-reduced-motion: no-preference)").matches;
    const before=new Map();
    // Measure in the host viewport. A second move starts wherever the first
    // glide has reached, even if the laptop preview itself is scaled.
    const previousCards=roster.querySelectorAll(".dp-member");
    if (motion) previousCards.forEach(card=>before.set(card,{
      rect:card.getBoundingClientRect(),stack:card.parentElement
    }));
    if (!motion) previousCards.forEach(card=>card.getAnimations().forEach(animation=>animation.cancel()));
    const groups=[[],[],[],[],[]],arrivals=[],moves=[];
    for (const player of players) {
      let card=cards.get(player);
      if (!card) {
        card=doc.createElement("li");
        card.className="dp-member";
        cards.set(player,card);
      }
      if (card.textContent!==player.name) card.textContent=card.title=player.name;
      const team=player.team ?? 4, old=before.get(card);
      if (!old) arrivals.push(card);
      else if (old.stack.parentElement!==roster.children[team]) {
        card.getAnimations().forEach(animation=>animation.cancel());
        moves.push(card);
      }
      groups[team].push(card);
    }
    groups.forEach((members,i)=>{
      const group=roster.children[i];
      group.hidden=i===4 && !members.length;
      group.querySelector("b").textContent=members.length;
      const score=group.querySelector("small");
      score.hidden=i===4 || !scores?.some(Boolean);
      if (!score.hidden) score.textContent=scores[i]+" "+D.points;
      const stack=group.querySelector("ul");
      // Keep unchanged cards mounted so another join can't interrupt a fade.
      const keep=new Set(members);
      for (const child of Array.from(stack.children)) if (!keep.has(child)) child.remove();
      members.forEach((card,j)=>{
        if (stack.children[j]!==card) stack.insertBefore(card,stack.children[j] || null);
      });
    });
    const rows=Math.max(...groups.slice(0,4).map(g=>g.length))+Math.ceil(groups[4].length/4);
    roster.style.setProperty("--rows",Math.max(1,rows));
    roster.classList.toggle("dp-dense",rows>12);
    if (!motion) return;
    const style=win.getComputedStyle(roster);
    const duration=milliseconds(style,"--dur-glide");
    const easing=style.getPropertyValue("--ease-glide").trim();
    if (arrivals.length) {
      const fade=milliseconds(style,"--dur-med"), now=win.performance.now();
      const spacing=Math.min(fade/5,2*fade/Math.max(1,arrivals.length-1));
      let delay=Math.max(0,(nextFade.get(roster) || 0)-now);
      for (const card of arrivals) {
        // Even an 80-player burst finishes in at most three fade durations.
        delay=Math.min(2*fade,delay);
        card.animate([{opacity:0},{opacity:1}],{
          delay,duration:fade,easing:style.getPropertyValue("--ease-ui").trim(),fill:"backwards"
        });
        delay+=spacing;
      }
      nextFade.set(roster,now+delay);
    }
    // A whole batch may change the row height. Never translate the old rows
    // over newly occupied slots while the stack compacts.
    const after=moves.map(card=>[card,card.getBoundingClientRect()]);
    for (const [card,rect] of after) {
      const old=before.get(card);
      const dx=old.rect.left-rect.left, dy=old.rect.top-rect.top;
      if (dx || dy) card.animate([
        {transform:`translate(${dx}px,${dy}px)`},{transform:"none"}
      ],{duration,easing});
    }
  }

  function bindFullscreen(screenBox,fullscreen,view,present) {
    let native=false;
    function syncFullscreen() {
      const active=(document.fullscreenElement || document.webkitFullscreenElement)===screenBox;
      if (active===native) return;
      native=active;
      if (native) fullscreen.textContent=D.exitFullscreen;
      else present(false);
    }
    fullscreen.onclick=async()=>{
      if (!view()) {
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
        if (native) fullscreen.ownerDocument.defaultView.DeetsToast?.push({kind:"warn",text:D.fullscreenError});
      }
    };
    function leaveTV(event) {
      if (event.key==="Escape" && view() && !event.defaultPrevented) fullscreen.click();
    }
    document.addEventListener("keydown",leaveTV);
    document.addEventListener("fullscreenchange",syncFullscreen);
    document.addEventListener("webkitfullscreenchange",syncFullscreen);
    leaveTV.dispose=()=>{
      document.removeEventListener("keydown",leaveTV);
      document.removeEventListener("fullscreenchange",syncFullscreen);
      document.removeEventListener("webkitfullscreenchange",syncFullscreen);
    };
    return leaveTV;
  }
  function instruction(subject) {
    if (subject.startsWith("Design ")) return subject;
    const text=subject.startsWith("LeBron ") ? subject : subject[0].toLowerCase()+subject.slice(1);
    return S.drawPrompt.replace("{prompt}",text);
  }
  // Match the table toolbar's second-click window. Each preview has its own
  // document. A room broadcast must not cancel an otherwise unchanged button.
  const armed=new WeakMap();
  function disarm(doc) { armed.get(doc)?.cancel(); }
  function confirmExit(button,accept) {
    const label=button.firstElementChild?.textContent ?? button.textContent;
    button.classList.add("dp-exit");
    button.innerHTML=`<span>${label}</span><span aria-hidden="true">${S.rooms.confirmStep}</span>`;
    button.onclick=()=>{
      const doc=button.ownerDocument;
      const confirmed=armed.get(doc)?.button===button;
      disarm(doc);
      if (confirmed) return accept();
      const timer=setTimeout(cancel,2600);
      function outside(event) { if (!button.contains(event.target)) cancel(); }
      function escape(event) {
        if (event.key==="Escape") { event.preventDefault(); cancel(); }
      }
      function cancel() {
        clearTimeout(timer);
        armed.delete(doc);
        button.classList.remove("is-armed");
        button.removeAttribute("aria-label");
        doc.removeEventListener("pointerdown",outside,true);
        doc.removeEventListener("focusin",outside,true);
        doc.removeEventListener("keydown",escape,true);
      }
      armed.set(doc,{button,cancel});
      button.classList.add("is-armed");
      button.setAttribute("aria-label",S.rooms.confirmStep+" "+label);
      doc.addEventListener("pointerdown",outside,true);
      doc.addEventListener("focusin",outside,true);
      doc.addEventListener("keydown",escape,true);
    };
  }
  const games=[["start",S.drawingLabel],["startQuiz",S.quizLabel]];
  const minimum=2;
  const picker=`<select aria-label="${S.gameLabel}" class="dp-game">${list(games,([type,label])=>
    `<option value="${type}">${label}</option>`)}</select>`;
  function nextLabel(stage,index,total) {
    return ({lobby:D.start,ready:D.startDraw,draw:D.startVote,vote:D.show,rest:D.startVote,
      reveal:index===total-1 ? D.finish : D.break,done:D.again})[stage];
  }
  // Keep controls outside #phone so clock changes never replace the canvas.
  function remote(phone,game,count,timed,run,final=false) {
    const doc=phone.ownerDocument;
    let panel=doc.getElementById("dp-remote");
    if (!panel) {
      panel=doc.createElement("details");
      panel.id="dp-remote";
      panel.innerHTML=`<summary>${S.quiz.remote}</summary><div class="dp-row"></div>`;
      phone.before(panel);
    }
    const row=panel.lastElementChild;
    const stage=game?.stage || "lobby", done=stage==="done";
    const selected=row.querySelector("select")?.value;
    row.replaceChildren();
    function button(label,click,primary=false) {
      const b=doc.createElement("button");
      b.textContent=label;
      b.onclick=click;
      if (primary) b.className="primary";
      row.append(b);
      return b;
    }
    if (!game) {
      row.innerHTML=picker;
      const choice=row.querySelector("select");
      if (selected) choice.value=selected;
      if (count<minimum) row.append(D.minimum);
      button(D.start,()=>run(choice.value,{timed}),true).disabled=count<minimum;
    } else {
      if (!final) button(nextLabel(stage,game.index,game.total),()=>run(done ? "again" : "advance",{timed}),true);
      if (done && !final) button(S.quiz.start,()=>run("quiz"));
      const exit=button(done ? D.back : D.end,()=>run("end"));
      if (!done) confirmExit(exit,()=>run("end"));
    }
    if (!done) {
      button(timed ? D.off : D.on,()=>run("timer",{timed:!timed,paused:false}));
      if (game && timed) button(game.paused ? D.resume : D.pause,()=>run("timer",{timed:true,paused:!game.paused}));
    }
    return panel;
  }
  return {S,confirmExit,disarm,minimum,picker,nextLabel,remote,instruction,buildRoster,buildForm,stackTeams,bindFullscreen,milliseconds};
})();

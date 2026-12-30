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
            <ul aria-label="${t===null ? D.solo : teamName(t)}"></ul>
          </section>`)}
      </div>`;
  }
  function buildForm(phone,p) {
    phone.innerHTML=`<form class="dp-box" id="join">
      <label for="name">${D.name}</label><input id="name" maxlength="24" required autocomplete="off">
      <label for="team">${D.optional}</label><select id="team">${list([null,...E.teams],t=>
        `<option value="${t ?? ""}">${teamName(t)}</option>`)}</select>
      <small role="alert" id="name-error"></small>
      <button type="submit" class="primary" id="join-button">${p ? D.joined : D.join}</button>
    </form>`;
  }
  const cards=new WeakMap();
  function stackTeams(roster,players) {
    const doc=roster.ownerDocument, win=doc.defaultView;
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
    return leaveTV;
  }
  return {S,buildRoster,buildForm,stackTeams,bindFullscreen};
})();

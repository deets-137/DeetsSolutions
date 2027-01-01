// Render both the simulated and server-supplied ballots and standings.
window.PartyShow=(()=>{
  "use strict";
  const S=PartyLobby.S,D=S.drawing;
  const teamName=t=>t===null ? D.none : S.team+" "+(t+1);
  const letters=D.labels;
  const color=t=>t===null ? "var(--title)" : "var(--gseat-"+t+")";
  const percent=row=>(row.points/10)+"%";
  const list=(items,fn)=>items.map(fn).join("");
  function phonePanel(phone,title,message) {
    const clock=phone.querySelector("#phone-clock");
    phone.innerHTML=`<div class="dp-box dp-phone-panel">
      <div class="dp-phone-heading">${title ? "<h3></h3>" : ""}<p role="status"></p></div>
    </div>`;
    const panel=phone.firstElementChild,heading=panel.firstElementChild;
    if (title) heading.querySelector("h3").textContent=title;
    heading.querySelector("p").textContent=message;
    heading.append(clock);
    return panel;
  }
  function phoneBallot(phone,subject,message,studio,artists,counts,paint,choose,names,own=-1) {
    const panel=phonePanel(phone,subject,message);
    const grid=phone.ownerDocument.createElement("div");
    grid.className="dp-ballot";
    panel.append(grid);
    gallery(grid,studio,artists,counts,paint,{choose,names,own});
  }
  function gallery(parent,studio,artists,counts,paint,{choose,liveCounts,names,own=-1}) {
    const reveal=!!counts, interactive=!!choose;
    const highest=counts ? Math.max(...counts) : 0;
    parent.innerHTML=list(artists,(_,i)=>{
      const best=reveal && highest>0 && counts[i]===highest;
      const tag=interactive && i!==own ? "button" : "div";
      const votes=liveCounts ?? counts;
      const name=D.letter.replace("{choice}",letters[i]);
      const label=interactive && i===own ? `role="img" aria-label="${name} · ${S.noVote}"` :
        interactive ? `aria-label="${name}"` : liveCounts ? "" :
        `role="img" aria-label="${name}${reveal ? ", "+S.votes+" "+counts[i] : ""}${best ? ", "+D.best : ""}"`;
      return `<${tag} class="dp-print${best ? " dp-best" : ""}" ${label}>
        <span class="dp-picture">${studio.canvasTag}<strong>${letters[i]}</strong>
          ${votes ? `<b class="dp-count"><span>${votes[i]}</span></b>` : ""}
        </span>
        ${liveCounts || reveal ? '<strong class="dp-artist" dir="auto"></strong>' : ""}
      </${tag}>`;
    });
    artists.forEach((artist,i)=>{
      const tile=parent.children[i];
      if (reveal && names?.[i]) {
        tile.querySelector(".dp-artist").textContent=names[i];
        if (!liveCounts) tile.setAttribute("aria-label",tile.getAttribute("aria-label")+", "+names[i]);
      }
      paint(tile.querySelector("canvas"),artist);
      if (interactive && i===own) tile.style.opacity=".55";
      else if (interactive) tile.onclick=()=>choose(i);
    });
  }
  function interlude(host,index,total,duration,clock) {
    const stage=host.dataset.stage;
    const entrance=stage==="draw" ? host.querySelector("#fetch-scene")?.entrance : undefined;
    const heading=stage==="rest" ? D.next+" · "+(index+2)+"/"+total : D.phones;
    host.innerHTML=`<div class="dp-interlude"><div><h2>${heading}</h2>
      <p id="submissions"></p></div><canvas id="fetch-scene" aria-hidden="true"></canvas></div>`;
    return window.partyFetch(host.querySelector("canvas"),performance.now(),duration/1000,{stage,clock,entrance});
  }
  // Only the TV sees running totals. A reveal alone marks the leaders.
  function ballot(host,studio,artists,paint,index,total,prompt,counts,{reveal,names,awards,remaining=Infinity}) {
    host.innerHTML='<h2></h2><div id="gallery"></div>';
    host.firstChild.textContent=(index+1)+"/"+total+" | "+prompt;
    const board=host.lastChild;
    gallery(board,studio,artists,reveal ? counts : null,paint,{liveCounts:counts,names});
    if (!reveal) return;
    const win=host.ownerDocument.defaultView;
    const motion=remaining>6000 && !win.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (motion) celebrate(board);
    if (!awards) return;
    if (!motion) return stackScores(board,awards,0);
    const glide=PartyLobby.milliseconds(win.getComputedStyle(host),"--dur-glide");
    win.setTimeout(()=>{
      if (board.isConnected) stackScores(board,awards,Math.min(glide,550));
    },1600);
  }
  function stackScores(board,{slots,totals},duration) {
    const win=board.ownerDocument.defaultView;
    const tiles=Array.from(board.children);
    const before=tiles.map(tile=>tile.querySelector(".dp-picture").getBoundingClientRect());
    const rows=slots.map((slot,i)=>({...slot,i})).sort((a,b)=>b.points-a.points || a.i-b.i);
    board.classList.add("dp-scores");
    board.innerHTML=`<div class="dp-results-list">${list(rows,({team,points})=>
      `<div class="dp-result" style="--team:${color(team)}">
        <div class="dp-credit"><strong class="dp-label"><bdi></bdi></strong>
          <b>+${points}</b></div>
      </div>`)}</div>`+(totals.length ? `<section class="dp-totals"><h3>${S.teamTotals}</h3>
        ${list(totals,({team,points})=>`<div style="--team:${color(team)}">
          <strong class="dp-label">${teamName(team)}</strong><b data-team="${team}">${points}</b></div>`)}
      </section>` : "");
    const lines=board.querySelectorAll(".dp-result");
    rows.forEach(({i,team},j)=>{
      const caption=tiles[i].querySelector(".dp-artist");
      lines[j].querySelector("bdi").textContent=caption.textContent || teamName(team);
      caption.remove();
      lines[j].prepend(tiles[i]);
    });
    if (!duration) return;
    const easing="cubic-bezier(.2,.75,.25,1)";
    const amounts=new Map();
    for (const {team,points} of totals) {
      const target=board.querySelector('[data-team="'+team+'"]');
      const prior=points-slots.reduce((n,s)=>n+(s.team===team ? s.points : 0),0);
      amounts.set(team,prior);
      target.textContent=prior;
    }
    board.querySelector(".dp-totals")?.animate({opacity:[0,1]},{duration,delay:duration,fill:"backwards"});
    let delay=duration*2;
    rows.forEach(({i,team,points},j)=>{
      const picture=tiles[i].querySelector(".dp-picture");
      const a=before[i],b=picture.getBoundingClientRect();
      if (b.width && b.height) picture.animate([
        {transform:`translate(${a.left-b.left}px,${a.top-b.top}px) scale(${a.width/b.width},${a.height/b.height})`},
        {transform:"none"}
      ],{duration:duration*1.4,delay:j*duration*.13,easing,fill:"backwards"});
      const credit=lines[j].querySelector(".dp-credit");
      credit.animate({opacity:[0,1],transform:["translateX(-1em)","none"]},
        {duration,delay:duration*(1+j*.2),fill:"backwards",easing});
      if (!points || team===null) return;
      const start=amounts.get(team);
      amounts.set(team,start+points);
      const target=board.querySelector('[data-team="'+team+'"]');
      win.setTimeout(()=>{
        if (!board.isConnected) return;
        transfer(credit.querySelector("b"),target,start,points,duration);
      },delay);
      delay+=duration*1.6;
    });
  }
  function transfer(source,target,start,points,duration) {
    const win=target.ownerDocument.defaultView;
    const from=source.getBoundingClientRect(),to=target.getBoundingClientRect();
    const dx=to.left-from.left+(to.width-from.width)/2,dy=to.top-from.top+(to.height-from.height)/2;
    const token=source.cloneNode(true);
    token.setAttribute("aria-hidden","true");
    token.className="dp-flying";
    source.after(token);
    token.animate([{transform:"none"},{transform:`translate(${dx*.55}px,${dy*.55-24}px)`},
      {transform:`translate(${dx}px,${dy}px) scale(.7)`,opacity:0}],
      {duration,easing:"ease-in-out"}).onfinish=()=>token.remove();
    target.animate({transform:["scale(1)","scale(1.18)","scale(1)"]},{delay:duration*.8,duration});
    const since=win.performance.now()+duration*.75;
    function update(now) {
      if (!target.isConnected) return;
      const t=Math.max(0,Math.min(1,(now-since)/duration));
      target.textContent=start+Math.round(points*(1-(1-t)**3));
      if (t<1) win.requestAnimationFrame(update);
    }
    win.requestAnimationFrame(update);
  }
  function tally(host,counts) {
    if (host.dataset.stage!=="vote") return;
    const win=host.ownerDocument.defaultView;
    const animate=win.matchMedia("(prefers-reduced-motion: no-preference)").matches;
    const duration=PartyLobby.milliseconds(win.getComputedStyle(host),"--dur-glide");
    host.querySelectorAll(".dp-count").forEach((box,i)=>{
      const old=box.lastElementChild;
      if (+old.textContent===counts[i]) return;
      const next=old.cloneNode(false);
      next.textContent=counts[i];
      old.getAnimations().forEach(a=>a.cancel());
      box.replaceChildren(next);
      if (!animate || !duration) return;
      box.prepend(old);
      const opts={duration,easing:"cubic-bezier(.16,.75,.35,1)"};
      old.animate({transform:["translateY(0)","translateY(-110%)"]},opts).onfinish=()=>old.remove();
      next.animate({transform:["translateY(105%)","translateY(-6%)","translateY(0)"]},opts);
    });
  }
  function celebrate(board) {
    const doc=board.ownerDocument, win=doc.defaultView;
    const winners=board.querySelectorAll(".dp-best .dp-picture");
    if (!winners.length || win.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Coordinates belong to the host frame, even in the scaled playground.
    const layer=doc.createElement("canvas");
    layer.className="dp-burst";
    layer.setAttribute("aria-hidden","true");
    layer.width=win.innerWidth;
    layer.height=win.innerHeight;
    doc.body.append(layer);
    const ctx=layer.getContext("2d"),style=win.getComputedStyle(board),rand=Math.random;
    const inks=[0,1,2,3].map(i=>style.getPropertyValue("--gseat-"+i).trim());
    const pieces=[];
    for (const tile of winners) {
      const r=tile.getBoundingClientRect();
      for (let i=0;i<116/Math.sqrt(winners.length);i++) {
        const side=i%2 ? 1 : -1;
        pieces.push({x:r.left+r.width*(.5+side*.34),y:r.top+r.height*(.42+rand()*.28),
          vx:side*(rand()*1.25-.25),vy:.6+rand()*1.2,delay:rand()*.18,
          ink:inks[i%4],spin:rand()*15-7,phase:rand()*2*Math.PI,size:7+rand()*7,
          scale:Math.min(450,r.width)});
      }
    }
    const start=win.performance.now();
    function draw(now) {
      const age=(now-start)/1000;
      if (!board.isConnected || age>2.6) return layer.remove();
      ctx.clearRect(0,0,layer.width,layer.height);
      for (const p of pieces) {
        const t=age-p.delay;
        if(t<0) continue;
        const x=p.x+p.scale*p.vx*(1-Math.exp(-1.55*t))/1.55+14*t*Math.sin(t*6+p.phase);
        const y=p.y+p.scale*(1.12*t*t-p.vy*t);
        ctx.save();
        ctx.translate(x,y);
        ctx.rotate(p.phase+p.spin*t);
        ctx.globalAlpha=Math.min(1,(2.6-age)*2);
        ctx.fillStyle=p.ink;
        ctx.scale(1,Math.cos(t*12+p.phase));
        ctx.fillRect(-p.size/2,-p.size*.32,p.size,p.size*.64);
        ctx.restore();
      }
      win.requestAnimationFrame(draw);
    }
    win.requestAnimationFrame(draw);
  }
  function roomRanks({averages,scores}) {
    return scores ? scores.map((points,team)=>({team,points,
      place:1+scores.filter(n=>n>points).length})).filter(r=>r.points || averages.some(a=>a.team===r.team))
      .sort((a,b)=>a.place-b.place) : averages;
  }
  function finale(host,studio,players,results,paint) {
    const $=id=>host.ownerDocument.getElementById(id);
    const names=new Map(players.map(p=>[p.id,p.name]));
    const {individual,scores}=results;
    const ranks=roomRanks(results);
    host.innerHTML=`
      <div class="dp-actions"><button id="finish-close">${D.close}</button><button id="back">${D.back}</button>
        <button class="primary" id="start-quiz">${S.quiz.start}</button></div>
      <div class="dp-awards">
        <div class="dp-row"><div class="dp-presenter"></div><h3>${D.top}</h3><div class="dp-pup"></div></div>
        <div id="winners">${list(individual.slice(0,5),p=>`
          <div>${studio.canvasTag}<strong>#${p.place} · <span></span></strong><b>${p.points} · ${percent(p)}</b></div>`)}</div>
        <div class="dp-confetti" aria-hidden="true">${list(Array.from({length:32}),(_,i)=>
          `<i style="--x:${i*31%100}%;--fall:${i%7};--team:${color(i%4)}"></i>`)}</div>
      </div>
      ${ranks.length ? `<h3>${results.final ? S.finalScores : scores ? S.roomScores : D.teams}</h3><div class="dp-averages">${list(ranks,t=>`
        <div class="dp-place" style="--team:${color(t.team)}" data-place="${t.place}">
          <b>#${t.place}</b><span class="dp-label">${teamName(t.team)}</span><b>${t.points}</b></div>`)}</div>` : ""}
      <h3 id="all-players">${S.leaderboard} · ${players.length}</h3>
      <div class="dp-ranking" tabindex="0" role="region" aria-labelledby="all-players">
        <table><thead><tr>${list([S.rank,S.player,S.votes,D.share,D.points],s=>`<th scope="col">${s}</th>`)}</tr></thead>
        <tbody>${list(individual,p=>`<tr><td>#${p.place}</td><th scope="row"></th>
          <td>${p.votes}/${p.total}</td><td>${percent(p)}</td><td><b>${p.points}</b></td></tr>`)}</tbody></table>
      </div>`;
    host.querySelectorAll("tbody th").forEach((el,i)=>{ el.textContent=names.get(individual[i].id); });
    Array.from($("winners").children).forEach((tile,i)=>{
      const id=individual[i].id;
      tile.querySelector("span").textContent=names.get(id);
      paint(tile.querySelector("canvas"),id);
    });
  }
  function recap(phone,studio,players,results,selected,subject,paint) {
    const p=results.individual.find(row=>row.id===selected);
    const team=roomRanks(results).find(row=>row.team===p.team);
    phone.innerHTML=`<h3>${results.final ? S.finalScores : S.recap}</h3>
      <div class="dp-wallet"><div>${S.rank}<b>#${p.place} / ${players.length}</b></div>
        <div>${D.points}<b>${p.points}</b></div></div>
      <strong>${subject}</strong>${studio.canvasTag}
      ${team && results.scores ? `<div class="dp-row">${S.roomScores} · ${teamName(p.team)}<b>${results.scores[p.team]}</b></div>` : ""}
      <div class="dp-row">${S.artVotes}<b>${p.votes} / ${p.total}</b></div>
      <div class="dp-row">${D.share}<b>${percent(p)}</b></div>
      ${team ? `<div class="dp-row">${teamName(p.team)} · ${S.teamPlace}<b>#${team.place}</b></div>` : ""}`;
    paint(phone.querySelector("canvas"),selected);
  }
  return {phonePanel,phoneBallot,ballot,tally,interlude,finale,recap};
})();

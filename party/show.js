// Render both the simulated and server-supplied ballots and standings.
window.PartyShow=(()=>{
  "use strict";
  const S=PartyLobby.S,D=S.drawing;
  const teamName=t=>t===null ? D.none : S.team+" "+(t+1);
  const letters=D.labels;
  const color=t=>t===null ? "var(--title)" : "var(--gseat-"+t+")";
  const percent=row=>(row.points/10)+"%";
  const list=(items,fn)=>items.map(fn).join("");
  function gallery(parent,studio,artists,counts,paint,choose) {
    const reveal=!!counts, interactive=!!choose;
    const highest=counts ? Math.max(...counts) : 0;
    parent.innerHTML=list(artists,(_,i)=>{
      const best=reveal && highest>0 && counts[i]===highest;
      const tag=interactive ? "button" : "div";
      const label=interactive ? `aria-label="${D.letter.replace("{choice}",letters[i])}"` : "";
      return `<${tag} class="dp-print${best ? " dp-best" : ""}" ${label}>
        ${studio.canvasTag}<span class="dp-row"><strong>${letters[i]}</strong>
        ${best ? `<small>${D.best}</small>` : ""}
        ${reveal ? `<b>${S.votes} · ${counts[i]}</b>` : ""}</span></${tag}>`;
    });
    artists.forEach((artist,i)=>{
      const tile=parent.children[i];
      paint(tile.querySelector("canvas"),artist);
      if (interactive) tile.onclick=()=>choose(i);
    });
  }
  function finale(host,studio,players,results,paint) {
    const $=id=>host.ownerDocument.getElementById(id);
    const names=new Map(players.map(p=>[p.id,p.name]));
    const {individual,averages}=results;
    host.innerHTML=`
      <div class="dp-actions"><button id="finish-close">${D.close}</button><button id="back">${D.back}</button></div>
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
    host.querySelectorAll("tbody th").forEach((el,i)=>{ el.textContent=names.get(individual[i].id); });
    Array.from($("winners").children).forEach((tile,i)=>{
      const id=individual[i].id;
      tile.querySelector("span").textContent=names.get(id);
      paint(tile.querySelector("canvas"),id);
    });
  }
  function recap(phone,studio,players,results,selected,subject,paint) {
    const p=results.individual.find(row=>row.id===selected);
    const team=results.averages.find(row=>row.team===p.team);
    phone.innerHTML=`<h3>${S.recap}</h3>
      <div class="dp-wallet"><div>${S.rank}<b>#${p.place} / ${players.length}</b></div>
        <div>${D.points}<b>${p.points}</b></div></div>
      <strong>${subject}</strong>${studio.canvasTag}
      <div class="dp-row">${S.artVotes}<b>${p.votes} / ${p.total}</b></div>
      <div class="dp-row">${D.share}<b>${percent(p)}</b></div>
      ${team ? `<div class="dp-row">${teamName(p.team)} · ${S.teamPlace}<b>#${team.place}</b></div>` : ""}`;
    paint(phone.querySelector("canvas"),selected);
  }
  return {gallery,finale,recap};
})();

// Build both views from the same settled standings. Equal values share a place.
window.partyFinale = function ({game,results,playerName,S}) {
  function rank(rows) {
    rows.sort((a,b)=>b.value-a.value);
    rows.forEach((row,i)=>{
      row.place=i && rows[i-1].value===row.value ? rows[i-1].place : i+1;
    });
    return rows;
  }
  const teams=rank(game.distance.map((value,team)=>({team,value,name:S.teams[team]})));
  const players=rank(game.players.map(({id,team,chips})=>({id,team,value:chips,net:game.players[id].stats.paid-game.players[id].stats.staked,name:playerName(id)})));
  const label=row=>`<span class="dp-label" style="--team:var(--gseat-${row.team})">${row.name}</span>`;
  const signed=n=>n>0 ? "+"+n : String(n);
  function stack(title,unit,rows) {
    return `<div class="dp-stack"><div class="dp-row"><h3>${title}</h3><small>${unit}</small></div>
      ${rows.map((row,i)=>`<div class="dp-place" data-place="${row.place}" style="--team:var(--gseat-${row.team});--order:${rows.length-1-i}">
        <b>#${row.place}</b>${label(row)}<b>${row.value}</b></div>`).join("")}</div>`;
  }
  function show(host) {
    host.innerHTML=`
      <div class="dp-awards">
        <div class="dp-presentation">
          <div class="dp-presenter" aria-hidden="true"></div>
          ${stack(S.team,S.steps,teams)}
        </div>
        <div class="dp-tow">
          <div class="dp-pup" aria-hidden="true"></div>
          ${stack(S.topPlayers,S.chips,players.slice(0,5))}
        </div>
        <div class="dp-confetti" aria-hidden="true">${Array.from({length:32},(_,i)=>
          `<i style="--x:${(i*31)%100}%;--fall:${i%7};--team:var(--gseat-${i%4})"></i>`).join("")}</div>
      </div>
      <h3 id="all-players">${S.leaderboard} · ${players.length}</h3>
      <div class="dp-ranking" tabindex="0" role="region" aria-labelledby="all-players">
        <table><thead><tr>${[S.rank,S.player,S.net,S.chips].map(s=>`<th scope="col">${s}</th>`).join("")}</tr></thead>
        <tbody>${players.map(row=>`<tr><td>#${row.place}</td><th scope="row">${label(row)}</th>
          <td>${signed(row.net)}</td><td><b>${row.value}</b></td></tr>`).join("")}</tbody></table>
      </div>`;
    host.hidden=false;
  }
  function phone(panel,p) {
    const player=players.find(row=>row.id===p.id), team=teams.find(row=>row.team===p.team);
    const {wins,bets,staked,paid,refunds}=p.stats;
    const rows=items=>items.map(([name,value])=>
      `<div class="dp-row dp-ticket"><span>${name}</span><b>${value}</b></div>`).join("");
    panel.innerHTML=`<h3>${S.recap}</h3>
      <div class="dp-wallet"><div>${S.rank}<b>#${player.place} / ${players.length}</b></div>
        <div>${S.chips}<b>${p.chips}</b></div></div>
      ${rows([[S.net,signed(paid-staked)],[S.staked,staked],[S.paid,paid],
        [S.won,wins+" / "+bets],[S.refunds,refunds]])}
      <h3>${label(team)}</h3>
      ${rows([[S.teamPlace,"#"+team.place+" · "+team.value+" "+S.steps],
        [S.games[0],results[0][p.id]+" / 18"],[S.teamTrivia,results[1][p.id]+" / 25"],
        [S.games[2],results[2][p.id]+" / 27"],[S.artVotes,results[3][p.id]]])}`;
    panel.scrollTop=0;
  }
  return {show,phone};
};

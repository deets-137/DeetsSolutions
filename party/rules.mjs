// Pure, serializable rules shared with DeetsParty/src/rules.mjs.
const teams=[0,1,2,3];
const total=values=>values.reduce((a,b)=>a+b,0);

// The caller advances the cursor only when the seat is accepted.
export function nextTeam(players,cursor=0) {
  const counts=teams.map(()=>0);
  for (const p of players) if (p.team!==null) counts[p.team]++;
  const least=Math.min(...counts);
  return teams.map(t=>(cursor+t)%4).find(t=>counts[t]===least);
}

function shuffled(items, rand) {
  const result=items.slice();
  for (let i=result.length-1;i>0;i--) {
    const j=Math.floor(rand()*(i+1));
    [result[i],result[j]]=[result[j],result[i]];
  }
  return result;
}

// Each artist gets one ballot. Optional teams only affect the final averages.
export function drawingGame(players, prompts, start, {previous=[], timed=true, rand=Math.random,state=null}={}) {
  const count=Math.ceil(players.length/4);
  const deck=state ? [] : shuffled(prompts.filter(key=>!previous.includes(key)),rand);
  if (players.length<6 || (!state && deck.length<count)) throw Error("drawing setup");
  const ids=state ? [] : shuffled(players.map(p=>p.id),rand), assignments=[], groups=[];
  const triples=count*4-players.length;
  for (let i=0;i<count;i++) {
    const saved=state?.groups[i];
    const artists=saved?.artists ?? ids.splice(0,i<triples ? 3 : 4);
    const group={artists,prompt:saved?.prompt ?? deck[i],votes:new Map(saved?.votes),counts:saved?.counts.slice() ?? artists.map(()=>0)};
    artists.forEach(id=>{ assignments[id]=group; });
    groups.push(group);
  }
  const durations={ready:5000,draw:60000,vote:20000,reveal:10000,rest:5000,done:0};
  let stage="ready", index=0, paused=false, since=start, left=durations.ready;
  const current=()=>groups[index];
  const running=()=>timed && !paused && stage!=="done";
  const remaining=now=>Math.max(0,left-(running() ? now-since : 0));
  const expired=now=>running() && remaining(now)===0;
  const submitted=new Set(state?.submitted);
  if (state) ({stage,index,paused,since,left,timed}=state);
  function snapshot() {
    return {stage,index,paused,since,left,timed,submitted:[...submitted],
      groups:groups.map(g=>({...g,votes:[...g.votes]}))};
  }
  function canDraw(id,now) {
    return stage==="draw" && Number.isInteger(id) && !!assignments[id] && !submitted.has(id) &&
      Number.isFinite(now) && now>=since && !expired(now);
  }
  function submit(id,now) {
    if (!canDraw(id,now)) return false;
    submitted.add(id);
    return true;
  }
  // Only a running clock may move the host on automatically.
  const shouldAdvance=now=>expired(now) || (running() && stage==="draw" && submitted.size===players.length);
  function setTimer(now,enabled,hold=false) {
    left=remaining(now);
    since=now;
    timed=enabled;
    paused=enabled && hold;
  }
  function record(id,choice) {
    const g=current();
    if (!Number.isInteger(id) || !assignments[id] || g.artists.includes(id) || g.votes.has(id) ||
        !Number.isInteger(choice) || choice<0 || choice>=g.artists.length) return false;
    g.votes.set(id,choice);
    g.counts[choice]++;
    return true;
  }
  function vote(ballot,id,choice,now) {
    if (stage!=="vote" || ballot!==index || !Number.isFinite(now) || now<since || expired(now)) return false;
    return record(id,choice);
  }
  // The playground supplies the set of phones handled by humans. With no
  // simulation requested, absent votes never enter the denominator.
  function advance(now,manual) {
    if (stage==="done") return;
    if (stage==="vote" && manual) {
      for (const {id} of players) {
        if (!manual.has(id)) record(id,Math.floor(rand()*current().artists.length));
      }
    }
    if (stage==="rest") index++;
    stage=({ready:"draw",draw:"vote",vote:"reveal",rest:"vote",
      reveal:index===count-1 ? "done" : "rest"})[stage];
    since=now;
    left=durations[stage];
    paused=false;
  }
  function rank(rows) {
    rows.sort((a,b)=>b.points-a.points);
    rows.forEach((row,i)=>{ row.place=i && row.points===rows[i-1].points ? rows[i-1].place : i+1; });
    return rows;
  }
  function standings() {
    const individual=rank(players.map(({id,team})=>{
      const g=assignments[id], votes=g.counts[g.artists.indexOf(id)], total=g.votes.size;
      return {id,team,votes,total,points:total ? Math.round(1000*votes/total) : 0};
    }));
    const averages=[];
    for (const team of teams) {
      const members=individual.filter(p=>p.team===team);
      if (members.length) averages.push({team,points:Math.round(total(members.map(p=>p.points))/members.length)});
    }
    return {individual,averages:rank(averages)};
  }
  return {snapshot,groups,assignments,remaining,expired,setTimer,canDraw,submit,shouldAdvance,vote,advance,standings,
    hasSubmitted:id=>submitted.has(id),get submittedCount(){return submitted.size;},
    get stage(){return stage;},get index(){return index;},get current(){return current();},
    get paused(){return paused;},get timed(){return timed;}};
}

// Pure, serializable rules shared with DeetsParty/src/rules.mjs.
const teams=[0,1,2,3];
const total=values=>values.reduce((a,b)=>a+b,0);

// A packed line is [color,x,y,...]. Keep unchanged lines and extend a
// stroke in progress. Undo, clear and resampling can replace any suffix.
export function draftPatch(saved,ink) {
  if (!saved) return {keep:0,extend:[],ink};
  let keep=0, extend=[];
  while (keep<saved.length && keep<ink.length) {
    const line=saved[keep], next=ink[keep];
    if (line.length>next.length || !line.every((n,i)=>n===next[i])) break;
    keep++;
    if (line.length<next.length) {
      extend=next.slice(line.length);
      break;
    }
  }
  if (!extend.length && keep===saved.length && keep===ink.length) return null;
  return {keep,extend,ink:ink.slice(keep)};
}

// The receiver validates the entire reconstructed drawing before saving.
export function applyDraft(saved,{keep,extend,ink}) {
  if (!Number.isInteger(keep) || keep<0 || keep>saved.length ||
      !Array.isArray(ink) || !Array.isArray(extend) || extend.length%2 ||
      (!keep && extend.length)) return null;
  const lines=saved.slice(0,keep);
  if (extend.length) lines[keep-1]=lines[keep-1].concat(extend);
  return lines.concat(ink);
}

// Each completed Drawing contributes its final team averages once.
// A team's points stay with its color if the lobby roster changes.
export function drawingScores(scores,results) {
  return teams.map(t=>(scores?.[t] ?? 0)+(results.averages.find(row=>row.team===t)?.points ?? 0));
}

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

// Deal each team in one continuous pass over the sets. Keeping the cursor
// between teams balances set sizes; dealing oversized teams first also
// spreads their unavoidable extra seats before any set takes another.
function drawingSets(players,count,rand) {
  const sets=Array.from({length:count},()=>[]);
  const order=shuffled(teams,rand).map(team=>players.filter(p=>p.team===team))
    .sort((a,b)=>b.length-a.length);
  order.push(players.filter(p=>p.team===null));
  let cursor=0;
  for (const members of order) {
    for (const {id} of shuffled(members,rand)) sets[cursor++ % count].push(id);
  }
  // Keep triples first and randomize both ballot order and letter positions.
  return shuffled(sets,rand).sort((a,b)=>a.length-b.length).map(ids=>shuffled(ids,rand));
}

// Each artist gets one ballot. Teams accumulate points but rank by average.
export function drawingGame(players, prompts, start, {previous=[], timed=true, rand=Math.random,state=null}={}) {
  const count=Math.ceil(players.length/4);
  // The first six NYE prompts are the party favorites. Shuffle within tiers.
  // On rematches use all fresh options before drawing any repeats.
  const deck=[];
  if (!state) {
    const fresh=prompts.filter(key=>!previous.includes(key));
    const favorites=new Set(prompts.slice(0,6).filter(key=>String(key).startsWith("nye-")));
    deck.push(...shuffled(fresh.filter(key=>favorites.has(key)),rand),
      ...shuffled(fresh.filter(key=>!favorites.has(key)),rand));
    if (deck.length<count) deck.push(...shuffled(prompts.filter(key=>previous.includes(key)),rand));
  }
  if (!players.length || (!state && deck.length<count)) throw Error("drawing setup");
  const sets=state ? null : drawingSets(players,count,rand), assignments=[], groups=[];
  for (let i=0;i<count;i++) {
    const saved=state?.groups[i];
    const artists=saved ? saved.artists : sets[i];
    const group={artists,prompt:saved?.prompt ?? deck[i],votes:new Map(saved?.votes),counts:saved?.counts.slice() ?? artists.map(()=>0)};
    artists.forEach(id=>{ assignments[id]=group; });
    groups.push(group);
  }
  const durations={ready:5000,draw:120000,vote:30000,reveal:45000,rest:5000,done:0};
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
  // One shared prompt leaves no outside voters. Let artists pick a peer.
  function choices(id) {
    const g=current();
    if (!Number.isInteger(id) || !assignments[id] || g.votes.has(id) ||
        (count>1 && g.artists.includes(id))) return [];
    return g.artists.flatMap((artist,i)=>artist===id ? [] : [i]);
  }
  function record(id,choice) {
    const g=current();
    if (!choices(id).includes(choice)) return false;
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
        if (manual.has(id)) continue;
        const options=choices(id);
        if (options.length) record(id,options[Math.floor(rand()*options.length)]);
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
  // Reconstruct the running totals from settled ballots, including after a reconnect.
  // Expose only the current slot's award and team, never an artist identity.
  function awards() {
    if (stage!=="reveal") return;
    const scores=new Map(standings().individual.map(({id,team,points})=>[id,{team,points}]));
    const totals=teams.filter(t=>players.some(p=>p.team===t)).map(team=>({team,points:0}));
    for (const group of groups.slice(0,index+1)) {
      for (const id of group.artists) {
        const {team,points}=scores.get(id);
        if (team!==null) totals.find(t=>t.team===team).points+=points;
      }
    }
    return {slots:current().artists.map(id=>scores.get(id)),totals};
  }
  return {snapshot,groups,assignments,remaining,expired,setTimer,canDraw,submit,shouldAdvance,choices,vote,advance,standings,awards,
    hasSubmitted:id=>submitted.has(id),get submittedCount(){return submitted.size;},
    get stage(){return stage;},get index(){return index;},get current(){return current();},
    get duration(){return durations[stage];},get paused(){return paused;},get timed(){return timed;}};
}

// Gallery v1. Each stroke starts at (0,0). Small signed movements use one
// byte per coordinate, larger jumps use two. Never resample submitted ink.
export function packGallery(entries) {
  const bytes=[];
  function put(n) {
    if (n>=128) bytes.push(128|(n&127),n>>7);
    else bytes.push(n);
  }
  put(entries.length);
  for (const drawing of entries) {
    put(drawing.length);
    for (const line of drawing) {
      put(line[0]);
      put((line.length-1)/2);
      for (let i=1;i<line.length;i++) {
        const d=line[i]-(i>2 ? line[i-2] : 0);
        put((d<<1)^(d>>31));
      }
    }
  }
  let binary="";
  for (let i=0;i<bytes.length;i+=8192) binary+=String.fromCharCode(...bytes.slice(i,i+8192));
  return btoa(binary);
}

export function unpackGallery(data) {
  const bytes=atob(data);
  let pos=0;
  function check(ok) { if (!ok) throw Error("Invalid gallery"); }
  function get() {
    const first=bytes.charCodeAt(pos++);
    if (first<128) return first;
    const high=bytes.charCodeAt(pos++);
    check(high>0 && high<128);
    return (first&127)+(high<<7);
  }
  const count=get();
  check(count>=1 && count<=4);
  const entries=Array.from({length:count},()=>{
    const lines=get();
    check(lines<=512);
    let points=0;
    return Array.from({length:lines},()=>{
      const color=get(), size=get(), line=[color];
      points+=size;
      check(color<=5 && size>0 && points<=6000);
      for (let i=1;i<=size*2;i++) {
        const n=get(), coord=(i>2 ? line[i-2] : 0)+((n>>>1)^-(n&1));
        check(coord>=0 && coord<=(i%2 ? 800 : 600));
        line.push(coord);
      }
      return line;
    });
  });
  check(pos===bytes.length);
  return entries;
}

// Rest still names the previous ballot. Keep the next set off screen
// until the server opens voting. A missing reference needs a new snapshot.
export function restoreGallery(game,previous) {
  if (!game || (!game.reuseEntries && game.gallery===undefined)) return;
  const rest=game.stage==="rest";
  let entries;
  if (game.reuseEntries) {
    const index=game.index+Number(rest);
    if (previous?.id===game.id) {
      if (previous.index===index) entries=previous.entries;
      if (previous.index+1===index) entries=previous.preload;
    }
    if (!entries) throw Error("Missing gallery");
  } else {
    entries=unpackGallery(game.gallery);
    delete game.gallery;
  }
  if (rest) game.preload=entries;
  else game.entries=entries;
}

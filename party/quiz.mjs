// Shared by the playground and the Party Worker. Keep family content in the Worker.
export const placeholders = Array.from("ABCDE",name=>({
  name, tiles:Array.from({length:5},(_,row)=>{
    const value=100*(row+1);
    return {value,clue:"Question "+name+" | "+value,answer:"Answer "+name+" | "+value};
  })
}));
export function quizStart(players,controller,timed=true,opening=[0,0,0,0]) {
  const teams=[0,1,2,3].filter(t=>players.some(p=>p.id!==controller && p.team===t));
  return {opening:opening.slice(),teams,picker:teams[0]??null,history:[],tile:null,attempt:0,phase:"setup",
    revision:0,timed,paused:false,left:0,since:0};
}
function remaining(q,now) {
  return Math.max(0,q.left-(q.timed && !q.paused ? now-q.since : 0));
}
const duration=q=>q.attempt ? 15000 : 45000;
function restart(q,now) {
  q.left=duration(q);
  q.since=now;
  q.paused=false;
}
// Keep totals exact even if all 25 awards go to one team.
const maxPoints=q=>Math.floor((Number.MAX_SAFE_INTEGER-Math.max(...(q.opening ?? [0])))/25);
export function quizMove(q,msg,now) {
  if (!msg || q.revision!==msg.revision) return false;
  const {action,team,tile}=msg;
  const valid=q.teams.includes(team);
  const {points}=msg;
  const ruling=points===undefined ? valid || team===null :
    valid && Number.isSafeInteger(points) && points>0 && points<=maxPoints(q);
  const asking=q.phase==="ask";
  const board=q.phase==="board";
  if (action==="begin" && q.phase==="setup") {
    const teams=msg.teams;
    if (!Array.isArray(teams) || teams.length<2 || teams.length>4 ||
        teams.some((t,i)=>![0,1,2,3].includes(t) || (i && t<=teams[i-1]))) return false;
    q.teams=teams.slice();
    q.picker=teams[0];
    q.phase="board";
  } else if (action==="picker" && board && valid) {
    q.picker=team;
  } else if (action==="pick" && board && Number.isInteger(tile) && tile>=0 && tile<25 &&
             !q.history.some(h=>h.tile===tile)) {
    q.tile=tile;
    q.phase="ask";
    q.attempt=0;
    restart(q,now);
  } else if (action==="pass" && asking && q.attempt+1<q.teams.length) {
    q.attempt++;
    restart(q,now);
  } else if (action==="timer" && asking && typeof msg.timed==="boolean" && typeof msg.paused==="boolean") {
    q.left=remaining(q,now);
    q.since=now;
    q.timed=msg.timed;
    q.paused=q.timed && msg.paused;
  } else if (action==="award" && asking && ruling) {
    const outcome={tile:q.tile,team,picker:q.picker};
    if (points!==undefined) outcome.points=points;
    q.history.push(outcome);
    q.left=remaining(q,now);
    q.paused=false;
    q.phase="reveal";
  } else if (action==="correct" && !asking && ruling && q.history.some(h=>h.tile===tile)) {
    const outcome=q.history.find(h=>h.tile===tile);
    outcome.team=team;
    if (points===undefined) delete outcome.points;
    else outcome.points=points;
  } else if (action==="undo" && asking) {
    if (q.attempt) {
      q.attempt--;
      restart(q,now);
    } else {
      q.phase="board";
      q.tile=null;
      q.paused=false;
    }
  } else if (action==="next" && q.phase==="reveal") {
    q.picker=q.teams[(q.teams.indexOf(q.picker)+1)%q.teams.length];
    q.phase=q.history.length===25 ? "results" : "board";
    q.tile=null;
  } else return false;
  q.revision++;
  return true;
}
export function quizView(q,now,privateView=false,bank=placeholders) {
  const {phase,revision,teams,picker,history,tile,attempt,timed,paused}=q;
  const scores=q.opening?.slice() ?? [0,0,0,0];
  const tiles=bank.flatMap(c=>c.tiles);
  for (const h of history) if (h.team!==null) scores[h.team]+=h.points ?? tiles[h.tile].value;
  const order=teams.slice(teams.indexOf(picker)).concat(teams.slice(0,teams.indexOf(picker)));
  return {phase,revision,teams,picker,history,scores,tile,attempt,timed,paused,order,
    // Older Workers ignore extra message fields. Only offer overrides when supported.
    maxPoints:privateView ? maxPoints(q) : undefined,
    categories:bank.map(c=>c.name),values:bank[0].tiles.map(t=>t.value),
    duration:duration(q),remaining:phase==="ask" ? remaining(q,now) : 0,
    clue:tiles[tile]?.clue,answer:privateView || phase==="reveal" ? tiles[tile]?.answer : undefined};
}

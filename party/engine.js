// Pure rules for the drawing playground and the original multi-game race.
(function (root) {
  "use strict";
  const teams = [0, 1, 2, 3];
  const rounds = 4;
  const demoMs = 5000;
  const bonus = round => (rounds - round) / (rounds - 1);
  const total = numbers => numbers.reduce((a, b) => a + b, 0);
  const best = values => teams.filter(t => values[t] === Math.max(...values));
  function createGame({ size = 5, mode = "pool" } = {}) {
    if (!Number.isSafeInteger(size) || size<1 || size*4>0xffffffff || !["pool","fixed"].includes(mode)) throw Error("settings");
    return {
      size, mode, round: 1, phase: "bet", distance: teams.map(() => 0), tickets: [],
      players: Array.from({length: 4 * size}, (_, id) => ({id, team: id % 4, chips: 100, locked: false,
        stats: {staked:0, paid:0, bets:0, wins:0, refunds:0}}))
    };
  }

  // Each pool is independent. Return winning stakes and split losing chips
  // using largest remainders. An entirely missed market refunds its stakes.
  function settle(g, market, values) {
    const tickets = g.tickets.filter(b => b.market === market);
    const picks = best(values.map(v => market % 2 ? -v : v));
    const winners = tickets.filter(b => picks.includes(b.team));
    const pot = total(tickets.map(b => b.amount));
    const stake = total(winners.map(b => b.amount));
    const credit = (b, n) => {
      g.players[b.id].chips += n;
      g.players[b.id].stats.paid += n;
    };
    for (const b of tickets) {
      const stats=g.players[b.id].stats;
      stats.bets++;
      stats.staked+=b.amount;
      if (picks.includes(b.team)) stats.wins++;
      else if (g.mode==="pool" && !stake) stats.refunds++;
    }
    if (g.mode === "pool" && !stake) tickets.forEach(b => credit(b, b.amount));
    let left = pot;
    for (const b of winners) {
      const base = g.mode === "pool" ? Math.floor(pot * b.amount / stake) : 3 * b.amount;
      left -= base;
      credit(b, base);
    }
    if (g.mode === "pool" && stake) {
      const remainder = b => pot * b.amount % stake;
      winners.sort((a,b) => remainder(b) - remainder(a)).slice(0, left).forEach(b => credit(b, 1));
    }
    // An extra, house-funded early call reward applies in both modes.
    if (market >= 2) winners.forEach(b => credit(b, Math.round(b.amount * bonus(b.round))));
    g.tickets = g.tickets.filter(b => b.market !== market);
  }

  function lock(g, id, bets) {
    const p = g.players[id];
    if (!Number.isInteger(id) || !p || p.locked || !Array.isArray(bets) || bets.length !== 4) return false;
    let cost = 0;
    for (const b of bets) {
      if (!b || !teams.includes(b.team) || !Number.isSafeInteger(b.amount) || b.amount < 0) return false;
      cost += b.amount;
    }
    if (cost > p.chips) return false;
    bets.forEach(({team, amount}, market) => {
      if (amount) g.tickets.push({id, market, team, amount, round:g.round});
    });
    p.chips -= cost;
    p.locked = true;
    return true;
  }

  // Tied teams take the lowest place they occupy.
  const racePoints = scores => scores.map(s => 1 + scores.filter(x => x < s).length);

  function applyAction(game, action, ctx = {}) {
    const g = structuredClone(game);
    const { type, id, bets, scores } = action;
    if (g.phase === "bet" && type === "lock") {
      if (!lock(g, id, bets)) return {err:"ticket"};
    } else if (g.phase === "bet" && type === "fill") {
      for (const p of g.players) {
        if (p.locked || p.id === id) continue;
        let available = p.chips;
        lock(g, p.id, teams.map(market => {
          const amount = Math.min(available, Math.floor(ctx.rand() * (market < 2 ? 11 : 5)));
          available -= amount;
          return {team: Math.floor(ctx.rand() * 4), amount};
        }));
      }
    } else if (g.phase === "bet" && type === "close") {
      g.phase = "score";
      g.players.forEach(p => { p.locked = true; });
    } else if (g.phase === "score" && type === "score") {
      if (!Array.isArray(scores) || scores.length !== 4 ||
          !teams.every(t => Number.isSafeInteger(scores[t]) && scores[t] >= 0)) return {err:"scores"};
      g.scores = scores.slice();
      g.steps = racePoints(scores);
      g.distance = g.distance.map((v,t) => v + g.steps[t]);
      const before = g.players.map(p => p.chips);
      settle(g, 0, scores);
      settle(g, 1, scores);
      g.phase = "results";
      if (g.round === rounds) {
        settle(g, 2, g.distance);
        settle(g, 3, g.distance);
        g.phase = "final";
        g.champions = best(g.distance);
        const top = Math.max(...g.players.map(p => p.chips));
        g.richest = g.players.filter(p => p.chips === top).map(p => p.id);
      }
      g.players.forEach(p => { p.returned = p.chips - before[p.id]; });
    } else if (g.phase === "results" && type === "next") {
      g.round++;
      g.phase = "bet";
      g.players.forEach(p => { p.locked = false; });
    } else return {err:"phase"};
    return {game:g, events:[]};
  }
  function mathDeck(rand) {
    const n = (lo,hi) => lo + Math.floor(rand()*(hi-lo+1));
    const deck = [];
    function add(prompt, answer) {
      // Choose the answer's numerical rank independently of its button position.
      const below = n(0,Math.min(3,answer));
      const gap = Math.min(5,Math.max(1,Math.ceil(answer/12)));
      const choices = [answer];
      for (let i=below; i>0; i--) {
        // Leave room for the remaining smaller options without going negative.
        choices.unshift(choices[0]-n(1,Math.min(gap,choices[0]-i+1)));
      }
      while (choices.length<4) choices.push(choices[choices.length-1]+n(1,gap));
      for (let i=3; i>0; i--) {
        const j = n(0,i);
        [choices[i],choices[j]] = [choices[j],choices[i]];
      }
      deck.push({prompt, choices, key:choices.indexOf(answer)});
    }
    for (const [a,b] of [[n(2,6),n(1,3)],[n(12,29),n(4,9)],[n(30,69),n(23,58)]]) add(a+" + "+b,a+b);
    for (const [a,b] of [[n(7,9),n(2,6)],[n(21,29),n(12,19)],[n(71,85),n(36,59)]]) add(a+" − "+b,a-b);
    for (const [a,b] of [[n(2,4),n(2,5)],[n(6,9),n(6,9)],[n(12,17),n(4,8)]]) add(a+" × "+b,a*b);
    for (const [a,b] of [[n(2,5),n(2,4)],[n(6,9),n(6,9)],[n(12,17),n(7,12)]]) add(a*b+" ÷ "+b,a);
    for (const [a,b] of [[n(3,6),2],[n(8,13),2],[n(4,7),3]]) add(a+(b===2?"²":"³"),a**b);
    const a=n(2,5), b=n(3,6), c=n(2,4), k=n(2,6);
    add(`x² + ${k}, x = ${a}`,a*a+k);
    add(`x² + 3x, x = ${b}`,b*b+3*b);
    add(`2x² + 3x − ${k}, x = ${c}`,2*c*c+3*c-k);
    return deck;
  }

  // One local round owns its own answer keys and receipt set. Times are monotonic ms.
  function mathRound(players, start, human, rand = Math.random, demo=false) {
    const duration=demo ? demoMs : 30000;
    const deck = mathDeck(rand), end = start + duration, cutoff = end + 3000;
    const scores = teams.map(() => 0);
    const rows = players.map(({id,team}) => ({
      id, team, correct:0, answers:new Map(), next:!demo && id===human ? Infinity : start+(600+rand()*2200)*duration/30000
    }));
    function receive({id,index,choice,at}, now) {
      const row = rows[id];
      if (!Number.isInteger(id) || !row || !Number.isInteger(index) || !deck[index] ||
          !Number.isInteger(choice) || choice<0 || choice>3 || !Number.isFinite(at) ||
          at<start || at>=end || at>now || now>=cutoff) return false;
      if (row.answers.has(index)) return row.answers.get(index)===choice;
      row.answers.set(index,choice);
      if (choice===deck[index].key) {
        row.correct++;
        scores[row.team]++;
      }
      return true;
    }
    // Replay scheduled mock answers at their due times if the browser throttles a tick.
    function simulate(now) {
      let changed = false;
      for (const row of rows) {
        while (row.next<=now && row.next<end && row.answers.size<deck.length) {
          const index=row.answers.size, key=deck[index].key;
          const choice=rand()<.92-index*.025 ? key : (key+1)%4;
          receive({id:row.id,index,choice,at:row.next},row.next);
          row.next += (650 + rand()*1400 + index*65)*duration/30000;
          changed = true;
        }
      }
      return changed;
    }
    return {questions:deck.map(({prompt,choices})=>({prompt,choices})), start,end,cutoff,rows,scores,receive,simulate};
  }

  function shuffled(items, rand) {
    const result=items.slice();
    for (let i=result.length-1;i>0;i--) {
      const j=Math.floor(rand()*(i+1));
      [result[i],result[j]]=[result[j],result[i]];
    }
    return result;
  }

  function triviaDeck(bank, rand) {
    const selected=[];
    for (let year=1980; year<=2020; year+=10) {
      const decade=bank.filter(f=>f.year>=year && f.year<year+10);
      if (decade.length<5) throw Error("Incomplete trivia decade: "+year);
      selected.push(...shuffled(decade,rand).slice(0,5));
    }
    const first=Math.floor(rand()*2);
    return shuffled(selected,rand).map((film,i)=>{
      const role=(first+i)%2 ? "actress" : "actor";
      const [name,character]=film[role];
      const others=shuffled(bank,rand).sort((a,b)=>Math.abs(a.year-film.year)-Math.abs(b.year-film.year));
      const wrong=[...new Set(others.map(f=>f[role][0]).filter(n=>n!==name))].slice(0,3);
      if (wrong.length!==3) throw Error("Not enough distinct performers");
      const choices=shuffled([name,...wrong],rand);
      return {title:film.title,year:film.year,role,character,choices,key:choices.indexOf(name)};
    });
  }

  function triviaRound(bank, captains, start, humanTeam, rand=Math.random, demo=false) {
    const duration=demo ? demoMs : 120000;
    const deck=triviaDeck(bank,rand), end=start+duration;
    const rows=teams.map(team=>({team,captain:captains[team],done:0,correct:0,skipped:0,
      next:!demo && team===humanTeam ? Infinity : start+(2500+rand()*3500)*duration/120000}));
    // The question index is also the sequence number. Repeated taps cannot advance twice.
    function answer(team,id,index,choice,now) {
      const row=rows[team];
      if (!Number.isFinite(now) || now<start || now>=end || !teams.includes(team) || id!==row.captain ||
          index!==row.done || !deck[index] || !Number.isInteger(choice) || choice< -1 || choice>3) return false;
      row.done++;
      if (choice===-1) row.skipped++;
      if (choice===deck[index].key) row.correct++;
      return true;
    }
    function simulate(now) {
      let changed=false;
      for (const row of rows) {
        while (row.next<=now && row.next<end && row.done<deck.length) {
          const key=deck[row.done].key, roll=rand();
          const choice=roll<.08 ? -1 : roll<.7 ? key : (key+1)%4;
          answer(row.team,row.captain,row.done,choice,row.next);
          row.next+=(2200+rand()*5500)*duration/120000;
          changed=true;
        }
      }
      return changed;
    }
    return {start,end,rows,questions:deck.map(({key,...q})=>q),answer,simulate,
      complete:now=>now>=end || !demo && rows.every(row=>row.done===deck.length)};
  }

  function memoryRound(players, human, start, rand=Math.random, demo=false) {
    const range=n=>Array.from({length:n},(_,i)=>i);
    const grid=shuffled(range(25),rand).slice(0,12);
    const digits=range(10).map(i=>i===0 || i===3 ? 2+Math.floor(rand()*8) : Math.floor(rand()*10));
    const shapes=shuffled(range(5),rand), colors=shuffled(range(5),rand);
    const recall=rand()<.5 ? "colors" : "shapes";
    const keys=[grid,digits,recall==="colors" ? colors : shapes];
    const rows=players.map(({id,team})=>({id,team,answers:[[],[],[]]}));
    // One absolute schedule for input gates, both clocks and mock deliveries.
    const schedule=[], opens=[];
    let end=start;
    function add(stage,part,duration) {
      end+=demo ? demoMs : duration;
      schedule.push({stage,part,until:end});
    }
    keys.forEach((key,part)=>{
      add(part===0 ? "intro" : "rest",part,10000);
      add("study",part,10000);
      add("ready",part,3000);
      opens.push(end);
      add("recall",part,20000);
    });
    function phase(now) {
      return schedule.find(step=>now<step.until) || {stage:"done",part:2,until:end};
    }
    function save(id,part,values,now) {
      if (!Number.isFinite(now) || !Number.isInteger(id) || !rows[id]) return false;
      const current=phase(now);
      if (current.stage!=="recall" || part!==current.part || !Array.isArray(values) ||
          values.length>keys[part].length) return false;
      const limit=[25,10,5][part];
      for (const v of values) if (!Number.isInteger(v) || v<0 || v>=limit) return false;
      if (part!==1 && new Set(values).size!==values.length) return false;
      rows[id].answers[part]=values.slice();
      return true;
    }
    // A mock phone delivers its draft once, at a scheduled point in each recall window.
    const queue=[];
    keys.forEach((key,part)=>{
      for (const {id} of rows) {
        if (!demo && id===human) continue;
        let values=key.slice();
        if (part===0) {
          const blanks=shuffled(range(25).filter(i=>!grid.includes(i)),rand);
          values=values.map(v=>rand()<.72 ? v : blanks.pop());
        } else if (part===1) {
          values=values.map(v=>rand()<.77 ? v : (v+1+Math.floor(rand()*9))%10);
        } else {
          for (let i=4;i>0;i--) if (rand()<.24) {
            const j=Math.floor(rand()*i);
            [values[i],values[j]]=[values[j],values[i]];
          }
        }
        queue.push({id,part,values,at:opens[part]+(3000+rand()*16000)*(demo ? demoMs/20000 : 1)});
      }
    });
    queue.sort((a,b)=>a.at-b.at);
    let cursor=0;
    function simulate(now) {
      while (cursor<queue.length && queue[cursor].at<=now) {
        const {id,part,values,at}=queue[cursor++];
        save(id,part,values,at);
      }
    }
    function points(id) {
      return rows[id].answers.map((values,part)=>values.filter((v,i)=>
        part===0 ? grid.includes(v) : keys[part][i]===v).length);
    }
    function scores() {
      const sums=teams.map(()=>0);
      for (const {id,team} of rows) sums[team]+=total(points(id));
      return sums;
    }
    return {grid,digits,shapes,colors,recall,rows,phase,save,simulate,points,scores,end};
  }

  // Each artist gets one ballot. Optional teams only affect the final averages.
  function drawingGame(players, prompts, start, {previous=[], timed=true, rand=Math.random}={}) {
    const count=Math.ceil(players.length/4);
    const deck=shuffled(prompts.filter(key=>!previous.includes(key)),rand);
    if (players.length<6 || deck.length<count) throw Error("drawing setup");
    const ids=shuffled(players.map(p=>p.id),rand), assignments=[], groups=[];
    const triples=count*4-players.length;
    for (let i=0;i<count;i++) {
      const artists=ids.splice(0,i<triples ? 3 : 4);
      const group={artists,prompt:deck[i],votes:new Map(),counts:artists.map(()=>0)};
      artists.forEach(id=>{ assignments[id]=group; });
      groups.push(group);
    }
    const durations={ready:5000,draw:60000,vote:20000,reveal:10000,rest:5000,done:0};
    let stage="ready", index=0, paused=false, since=start, left=durations.ready;
    const current=()=>groups[index];
    const running=()=>timed && !paused && stage!=="done";
    const remaining=now=>Math.max(0,left-(running() ? now-since : 0));
    const expired=now=>running() && remaining(now)===0;
    const submitted=new Set();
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
    return {groups,assignments,remaining,expired,setTimer,canDraw,submit,shouldAdvance,vote,advance,standings,
      hasSubmitted:id=>submitted.has(id),get submittedCount(){return submitted.size;},
      get stage(){return stage;},get index(){return index;},get current(){return current();},
      get paused(){return paused;},get timed(){return timed;}};
  }

  function artRound(players, start, prompts, rand=Math.random, demo=false) {
    const drawMs=demo ? demoMs : 60000, voteMs=demo ? demoMs : 20000;
    // Each column is a shuffled team. One row shares a prompt and a ballot.
    const columns=teams.map(team=>shuffled(players.filter(p=>p.team===team).map(p=>p.id),rand));
    const drawAt=start+5000, scores=teams.map(()=>0);
    const assignments=[], groups=[];
    let deck=[];
    for (let i=0;i<columns[0].length;i++) {
      if (!deck.length) deck=shuffled(prompts,rand);
      const artists=columns.map(column=>column[i]);
      artists.forEach(id=>{ assignments[id]=i; });
      const voters=players.filter(p=>!artists.includes(p.id)).map(p=>p.id);
      groups.push({artists,prompt:deck.pop(),voters,votes:new Map(),counts:teams.map(()=>0)});
    }
    let index=0, voteAt=drawAt+drawMs, closed=false;
    const current=()=>groups[index];
    function phase(now) {
      if (closed) return "done";
      if (now>=voteAt) return "vote";
      if (index) return "break";
      return now>=drawAt ? "draw" : "rest";
    }
    function canDraw(id,now) {
      return Number.isInteger(id) && assignments[id]!==undefined && phase(now)==="draw";
    }
    function vote(group,id,team,now) {
      if (group!==index || !Number.isFinite(now) || now>=voteAt+voteMs || phase(now)!=="vote" ||
          !current().voters.includes(id) || !teams.includes(team) || current().votes.has(id)) return false;
      current().votes.set(id,team);
      current().counts[team]++;
      scores[team]++;
      return true;
    }
    function closeBallot(now) {
      if (index===groups.length-1) closed=true;
      else {
        index++;
        voteAt=now+5000;
      }
    }
    // Only the current ballot needs simulated submissions.
    let simulated;
    function update(now,manual) {
      while (phase(now)==="vote") {
        const group=current();
        if (!simulated) simulated=group.voters.map(id=>({
          id,at:voteAt+(2000+rand()*16000)*voteMs/20000,team:Math.floor(rand()*4)
        })).sort((a,b)=>a.at-b.at);
        for (const {id,at,team} of simulated) {
          if (at>now) break;
          if (!manual.has(id) && !group.votes.has(id)) vote(index,id,team,at);
        }
        const full=group.voters.length && group.votes.size===group.voters.length;
        if ((demo || !full) && now<voteAt+voteMs) break;
        closeBallot(Math.min(now,voteAt+voteMs));
        simulated=null;
      }
    }
    function advance(now) {
      if (closed) return;
      if (now<voteAt) voteAt=now;
      else closeBallot(now);
      simulated=null;
    }
    function remaining(now) {
      const stage=phase(now);
      const until=stage==="rest" ? drawAt : stage==="vote" ? voteAt+voteMs : voteAt;
      return stage==="done" ? 0 : Math.ceil((until-now)/1000);
    }
    return {groups,assignments,drawAt,phase,canDraw,vote,scores,update,advance,remaining,
      get index(){ return index; },get current(){ return current(); }};
  }

  const api = {demoMs, drawingGame, artRound, memoryRound, triviaRound, racePoints, mathRound, teams, rounds, bonus, createGame, applyAction};
  if (typeof module === "undefined") root.PartyEngine = api;
  else {
    module.exports = api;
    if (require.main === module) require("./checks.cjs")(api);
  }
})(globalThis);

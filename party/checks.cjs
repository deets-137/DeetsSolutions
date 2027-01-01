module.exports = ({createGame, applyAction, rounds, bonus, racePoints, mathRound, triviaRound, memoryRound, artRound, drawingGame}) => {
  const assert = require("node:assert/strict");
  assert.equal(rounds,4);
  assert.deepEqual([1,2,3,4].map(bonus),[1,2/3,1/3,0]);
  for (const mode of ["pool","fixed"]) {
    let g = createGame({size:10, mode});
    const play = action => { const r = applyAction(g,action); assert.ok(!r.err); g = r.game; };
    const ticket = (id,amount) => ({type:"lock",id,bets:[0,3,0,3].map(team=>({team,amount}))});
    for (const bad of [26,-1,0.1,NaN]) assert.equal(applyAction(g,ticket(0,bad)).err,"ticket");
    play(ticket(0,10));
    assert.equal(applyAction(g,ticket(0,1)).err,"ticket");
    assert.equal(g.players[0].chips,60);
    for (let r=1; r<=rounds; r++) {
      if (r===rounds) play(ticket(1,10));
      play({type:"close"});
      assert.equal(applyAction(g,ticket(2,10)).err,"phase");
      play({type:"score",scores:[4,3,2,1]});
      if (r===1) assert.equal(g.players[0].chips,mode==="pool"?80:120);
      if (r<rounds) play({type:"next"});
    }
    assert.equal(g.phase,"final");
    assert.equal(applyAction(g,{type:"next"}).err,"phase");
    assert.deepEqual(g.distance,[16,12,8,4]);
    assert.equal(g.players[0].chips-g.players[1].chips,20);
    assert.deepEqual(g.richest,[0]);
    assert.deepEqual(g.champions,[0]);
    assert.equal(g.tickets.length,0);
    assert.deepEqual(g.players[0].stats,{bets:4,wins:4,refunds:0,staked:40,paid:mode==="pool"?60:140});
    for (const p of g.players) assert.equal(p.chips,100+p.stats.paid-p.stats.staked);
  }
  let g=createGame({size:1});
  for (let id=0;id<4;id++) g=applyAction(g,{type:"lock",id,bets:[id,0,0,0].map((team,m)=>({team,amount:m<2?id+1:0}))}).game;
  g=applyAction(g,{type:"close"}).game;
  g=applyAction(g,{type:"score",scores:[3,3,2,1]}).game;
  assert.deepEqual(g.steps,[3,3,2,1]);
  assert.deepEqual(g.distance,[3,3,2,1]);
  assert.deepEqual(racePoints([8,7,7,1]),[4,2,2,1]);
  assert.deepEqual(racePoints([4,1,3,1]),[4,1,3,1]);
  assert.deepEqual(racePoints([3,3,3,1]),[2,2,2,1]);
  assert.deepEqual(racePoints([1,1,1,1]),[1,1,1,1]);
  assert.deepEqual(g.players.map(p=>p.chips),[102,105,97,96]);
  assert.deepEqual(g.players[2].stats,{bets:2,wins:0,refunds:1,staked:6,paid:3});
  // 60 phones answering the same question together, with retries and late delivery.
  const roster=createGame({size:15}).players;
  const math=mathRound(roster,3000,0,()=>0);
  const solutions=[3,16,53,5,9,35,4,36,48,2,6,12,9,64,64,6,18,12];
  assert.equal(math.questions.length,18);
  math.questions.forEach(({choices},i)=>{
    assert.equal(new Set(choices).size,4);
    assert.ok(choices.includes(solutions[i]));
  });
  // Vary both the value rank and the button, checking the actual scoring key.
  const ranks=new Set(), buttons=new Set();
  let seed=137;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  for (let i=0;i<100;i++) {
    const test=mathRound(roster,3000,0,rand);
    const {prompt,choices}=test.questions[0];
    const sum=prompt.split(" + ").map(Number).reduce((a,b)=>a+b);
    const choice=choices.indexOf(sum);
    assert.ok(test.receive({id:0,index:0,choice,at:3000},3000));
    assert.equal(test.scores[0],1);
    buttons.add(choice);
    ranks.add(choices.filter(value=>value<sum).length);
    for (const q of test.questions) {
      assert.equal(new Set(q.choices).size,4);
      assert.ok(q.choices.every(value=>Number.isInteger(value) && value>=0));
    }
  }
  assert.equal(ranks.size,4);
  assert.equal(buttons.size,4);
  const answer={id:0,index:0,choice:math.questions[0].choices.indexOf(3),at:3000};
  assert.equal(math.receive({...answer,at:2999},3000),false);
  for (const {id} of roster) {
    assert.ok(math.receive({...answer,id},3000));
    assert.ok(math.receive({...answer,id},3001));
  }
  assert.deepEqual(math.scores,[15,15,15,15]);
  assert.equal(math.receive({...answer,choice:(answer.choice+1)%4},4000),false);
  assert.equal(math.receive({...answer,index:1,at:math.end},math.end),false);
  assert.ok(math.receive({...answer,index:2,at:math.end-1},math.cutoff-1));
  assert.equal(math.receive({...answer,index:1},math.cutoff),false);
  const crowd=mathRound(createGame({size:25}).players,3000,0,()=>0);
  crowd.simulate(crowd.end);
  assert.equal(crowd.rows[0].answers.size,0);
  assert.ok(crowd.rows.slice(1).every(row=>row.correct===18));
  require("./tamil.js");
  const bank=globalThis.PARTY_FILMS, captains=[0,5,10,15];
  assert.equal(new Set(bank.map(f=>f.year)).size,bank.length);
  for (let i=0;i<50;i++) {
    const quiz=triviaRound(bank,captains,3000,0,rand);
    assert.equal(quiz.end,123000);
    assert.equal(quiz.questions.length,25);
    assert.equal(new Set(quiz.questions.map(q=>q.year)).size,25);
    for (const year of [1980,1990,2000,2010,2020]) {
      assert.equal(quiz.questions.filter(q=>q.year>=year && q.year<year+10).length,5);
    }
    assert.equal(quiz.answer(0,0,0,0,2999),false);
    assert.equal(quiz.answer(0,4,0,0,3000),false);
    assert.equal(quiz.answer(0,0,0,4,3000),false);
    assert.equal(quiz.answer(0,0,1,0,3000),false);
    quiz.questions.forEach((q,j)=>{
      assert.equal(new Set(q.choices).size,4);
      if (j) assert.notEqual(q.role,quiz.questions[j-1].role);
      const [name,character]=bank.find(f=>f.year===q.year)[q.role];
      assert.equal(character,q.character);
      const key=q.choices.indexOf(name);
      assert.ok(key>=0);
      assert.ok(quiz.answer(0,0,j,key,3000+j));
      assert.equal(quiz.answer(0,0,j,key,3001+j),false);
      assert.ok(quiz.answer(1,5,j,-1,5000+j));
      assert.ok(quiz.answer(2,10,j,(key+1)%4,6000+j));
    });
    assert.deepEqual(quiz.rows.map(r=>r.correct),[25,0,0,0]);
    assert.equal(quiz.rows[1].skipped,25);
    assert.deepEqual(quiz.rows.map(r=>r.done),[25,25,25,0]);
    assert.equal(quiz.complete(122999),false);
    assert.equal(quiz.answer(3,15,0,1,123000),false);
    assert.ok(quiz.complete(123000));
  }
  const fast=triviaRound(bank,captains,3000,0,()=>0);
  for (let i=0;i<25;i++) fast.answer(0,0,i,-1,3000+i);
  fast.simulate(100000);
  assert.ok(fast.complete(100000));
  assert.ok(fast.rows.every(row=>row.skipped===25));
  const variants=new Set();
  for (let i=0;i<50;i++) {
    const memory=memoryRound(roster,0,0,rand);
    const {grid,digits,colors,shapes,recall,phase,save}=memory;
    variants.add(recall);
    assert.equal(memory.end,129000);
    assert.equal(new Set(grid).size,12);
    assert.ok(grid.every(v=>v>=0 && v<25));
    assert.match(digits.join(""),/^[2-9][0-9]{2}[2-9][0-9]{6}$/);
    for (const sequence of [colors,shapes]) assert.deepEqual(sequence.slice().sort(),[0,1,2,3,4]);
    const solutions=[grid.slice().reverse(),digits,memory[recall]];
    for (let part=0;part<3;part++) {
      const base=part*43000;
      for (const [offset,stage,until] of [[0,part?"rest":"intro",10000],[10000,"study",20000],
          [20000,"ready",23000],[23000,"recall",43000]]) {
        assert.deepEqual(phase(base+offset),{stage,part,until:base+until});
        assert.equal(phase(base+until-1).stage,stage);
      }
      const submit=(values,offset)=>save(0,part,values,base+offset);
      assert.equal(submit(solutions[part],22999),false);
      assert.equal(submit([99],23000),false);
      assert.equal(submit([0,0],23000),part===1);
      assert.equal(submit([...solutions[part],0],23000),false);
      assert.ok(submit(solutions[part].slice(0,2),23000));
      assert.equal(memory.points(0)[part],2);
      assert.ok(submit(solutions[part],42999));
      assert.equal(submit([],43000),false);
    }
    assert.equal(phase(memory.end).stage,"done");
    assert.deepEqual(memory.points(0),[12,10,5]);
    assert.deepEqual(memory.scores(),[27,0,0,0]);
    memory.simulate(memory.end);
    assert.ok(memory.rows.every(row=>row.answers.every((v,j)=>v.length===solutions[j].length)));
    const scores=memory.scores();
    memory.simulate(memory.end+1);
    assert.deepEqual(memory.scores(),scores);
  }
  assert.equal(variants.size,2);
  const art=artRound(roster,0,["cat","bear"],rand);
  assert.equal(art.phase(4999),"rest");
  assert.equal(art.phase(5000),"draw");
  assert.equal(art.remaining(5000),60);
  assert.equal(art.phase(64999),"draw");
  assert.equal(art.phase(65000),"vote");
  assert.equal(art.remaining(65000),20);
  assert.equal(art.groups.length,15);
  assert.equal(new Set(art.groups.flatMap(g=>g.artists)).size,60);
  assert.notEqual(art.groups[0].prompt,art.groups[1].prompt);
  for (const {id} of roster) {
    assert.ok(art.canDraw(id,5000));
    assert.ok(art.canDraw(id,64999));
    assert.equal(art.canDraw(id,65000),false);
  }
  const manual=new Set(roster.map(p=>p.id));
  const voter=art.current.voters[0];
  assert.equal(art.vote(0,voter,0,64999),false);
  assert.equal(art.vote(0,voter,4,65000),false);
  assert.equal(art.vote(0,-1,0,65000),false);
  assert.equal(art.vote(0,voter,0,85000),false);
  let now=65000;
  for (let i=0;i<art.groups.length;i++) {
    const group=art.current;
    assert.equal(art.index,i);
    assert.equal(art.phase(now),"vote");
    assert.equal(art.vote(i-1,group.voters[0],0,now),false);
    group.artists.forEach((id,t)=>{
      assert.equal(roster[id].team,t);
      assert.equal(art.assignments[id],i);
      assert.equal(art.vote(i,id,t,now),false);
    });
    for (const id of group.voters) {
      assert.ok(art.vote(i,id,id%4,now));
      assert.equal(art.vote(i,id,2,now),false);
    }
    assert.deepEqual(group.counts,[14,14,14,14]);
    art.update(now,manual);
    if (i<art.groups.length-1) {
      assert.equal(art.phase(now),"break");
      assert.equal(art.remaining(now),5);
      assert.equal(art.phase(now+4999),"break");
      assert.equal(art.vote(i+1,art.current.voters[0],0,now+4999),false);
      now+=5000;
    }
  }
  assert.equal(art.phase(now),"done");
  assert.deepEqual(art.scores,[210,210,210,210]);
  const timeout=artRound(createGame({size:2}).players,0,["cat","bear"],rand);
  timeout.update(85000,manual);
  assert.equal(timeout.phase(85000),"break");
  assert.equal(timeout.phase(90000),"vote");
  timeout.update(110000,manual);
  assert.equal(timeout.phase(110000),"done");
  const early=artRound(roster,0,["cat"],rand);
  early.advance(6000);
  assert.equal(early.phase(6000),"vote");
  early.advance(7000);
  assert.equal(early.phase(7000),"break");
  early.advance(8000);
  assert.equal(early.phase(8000),"vote");
  early.update(27000,new Set());
  assert.equal(early.scores.reduce((a,b)=>a+b),56);
  const solo=artRound(createGame({size:1}).players,0,["cat"],rand);
  assert.equal(solo.phase(65000),"vote");
  solo.update(85000,new Set());
  assert.equal(solo.phase(85000),"done");
  assert.deepEqual(solo.scores,[0,0,0,0]);
  // The full-game preview drives even the selected seat and preserves inspection time.
  const previewMath=mathRound(roster,5000,0,rand,true);
  previewMath.simulate(10000);
  assert.equal(previewMath.end,10000);
  assert.ok(previewMath.rows.every(row=>row.answers.size>0));
  const previewQuiz=triviaRound(bank,captains,5000,0,()=>0,true);
  previewQuiz.simulate(9999);
  assert.ok(previewQuiz.rows.every(row=>row.done===25));
  assert.equal(previewQuiz.complete(9999),false);
  assert.equal(previewQuiz.complete(10000),true);
  const previewMemory=memoryRound(roster,0,0,rand,true);
  assert.equal(previewMemory.end,60000);
  previewMemory.simulate(60000);
  assert.ok(previewMemory.rows.every(row=>row.answers.every(a=>a.length)));
  const previewArt=artRound(roster,0,["cat"],rand,true);
  assert.equal(previewArt.phase(5000),"draw");
  previewArt.update(14999,new Set());
  assert.equal(previewArt.phase(14999),"vote");
  assert.equal(previewArt.current.votes.size,56);
  previewArt.update(155000,new Set());
  assert.equal(previewArt.phase(155000),"done");
  assert.equal(previewArt.scores.reduce((a,b)=>a+b),15*56);
  // Standalone drawing: every supported roster, including three-person sets.
  const nye=Object.keys(require("node:vm").runInNewContext(
    require("node:fs").readFileSync(__dirname+"/strings.js","utf8")+";window.PARTY_STRINGS.prompts",{window:{}}));
  assert.equal(nye.length,20);
  for (const n of [3,24,40,41,80]) {
    const seats=Array.from({length:n},(_,id)=>({id,team:id%4}));
    const first=drawingGame(seats,nye,0).groups.map(g=>g.prompt);
    assert.ok(first.slice(0,6).every(key=>nye.slice(0,6).includes(key)));
    const second=drawingGame(seats,nye,0,{previous:first}).groups.map(g=>g.prompt);
    assert.equal(new Set(second).size,Math.ceil(n/4));
    assert.equal(second.filter(id=>first.includes(id)).length,Math.max(0,2*first.length-nye.length));
  }
  const prompts=Array.from({length:42},(_,i)=>i);
  assert.throws(()=>drawingGame([],prompts,0),/drawing setup/);
  for (let n=1;n<=5;n++) {
    const seats=Array.from({length:n},(_,id)=>({id,team:id%4}));
    const game=drawingGame(seats,prompts,0,{timed:false});
    game.advance(1);
    for(const p of seats) assert(game.submit(p.id,2));
    game.advance(3);
    while(game.stage!=="done") {
      if(game.stage==="vote") {
        for(const {id} of seats) {
          const own=game.current.artists.indexOf(id);
          assert(!game.vote(game.index,id,own,4));
          const options=game.choices(id);
          assert.equal(options.length,n<=4 ? n-1 : own<0 ? game.current.artists.length : 0);
          if (options.length) assert(game.vote(game.index,id,options[0],4));
        }
      }
      game.advance(4);
    }
    assert.equal(game.standings().individual.length,n);
    assert.equal(game.groups.reduce((sum,g)=>sum+g.votes.size,0),n===1 ? 0 : n);
  }
  for (let n=6;n<=80;n++) {
    const seats=Array.from({length:n},(_,id)=>({id,team:null}));
    const game=drawingGame(seats,prompts,0);
    const previous=game.groups.map(g=>g.prompt);
    assert.equal(new Set(previous).size,Math.ceil(n/4));
    assert.deepEqual(game.groups.flatMap(g=>g.artists).sort((a,b)=>a-b),seats.map(p=>p.id));
    assert.ok(game.groups.every(g=>[3,4].includes(g.artists.length)));
    assert.equal(game.groups.filter(g=>g.artists.length===3).length,4*Math.ceil(n/4)-n);
    const again=drawingGame(seats,prompts,0,{previous});
    assert.ok(again.groups.every(g=>!previous.includes(g.prompt)));
    assert.deepEqual(again.standings().averages,[]);
    assert.ok(again.standings().individual.every(p=>p.points===0 && p.place===1));
    for (const pattern of [[0,1,2,3],[0,0,0,1,1,2,3,null],[0,1,null,null],[0]]) {
      const roster=seats.map(({id})=>({id:id+1,team:pattern[id%pattern.length]}));
      const {groups}=drawingGame(roster,prompts,0);
      assert.deepEqual(groups.flatMap(g=>g.artists).sort((a,b)=>a-b),roster.map(p=>p.id));
      assert.deepEqual(groups.map(g=>g.artists.length),game.groups.map(g=>g.artists.length));
      for (const team of [0,1,2,3,null]) {
        const sizes=groups.map(g=>g.artists.filter(id=>roster[id-1].team===team).length);
        assert.ok(Math.max(...sizes)-Math.min(...sizes)<=1);
      }
    }
  }
  const people=Array.from({length:7},(_,id)=>({id,team:[0,0,1,1,1,null,null][id]}));
  // Exercise a saved pre-balancing game with known artists and slot numbers.
  const saved=drawingGame(people,prompts,0).snapshot();
  saved.groups[0].artists=[0,1,2];
  saved.groups[1].artists=[3,4,5,6];
  const drawing=drawingGame(people,prompts,0,{state:saved});
  assert.equal(drawing.submit(0,0),false);
  assert.equal(drawing.remaining(0),5000);
  drawing.advance(5000);
  assert.equal(drawing.submit(-1,5000),false);
  assert.equal(drawing.submit(1,125000),false);
  assert.ok(drawing.canDraw(0,5000));
  assert.ok(drawing.submit(0,5000));
  assert.equal(drawing.submit(0,5001),false);
  assert.equal(drawing.canDraw(0,5001),false);
  assert.ok(drawing.hasSubmitted(0));
  assert.equal(drawing.submittedCount,1);
  assert.ok(drawing.canDraw(1,5001));
  assert.equal(drawing.shouldAdvance(5001),false);
  assert.equal(drawing.remaining(5000),120000);
  drawing.setTimer(15000,true,true);
  assert.equal(drawing.remaining(95000),110000);
  drawing.setTimer(95000,true);
  assert.equal(drawing.expired(204999),false);
  assert.equal(drawing.expired(205000),true);
  drawing.advance(205000);
  assert.equal(drawing.submit(1,205000),false);
  assert.equal(drawing.remaining(205000),30000);
  assert.equal(drawing.vote(0,0,1,205000),false); // artist
  assert.equal(drawing.vote(0,3,3,205000),false); // only three entries
  assert.equal(drawing.vote(0,3,0,235000),false); // at deadline
  assert.ok(drawing.vote(0,3,0,206000));
  assert.equal(drawing.vote(0,3,1,206000),false);
  drawing.setTimer(210000,false);
  assert.equal(drawing.expired(310000),false);
  assert.ok(drawing.vote(0,4,0,310000));
  assert.ok(drawing.vote(0,5,2,310000));
  drawing.setTimer(310000,true);
  assert.equal(drawing.remaining(310000),25000);
  drawing.advance(335000);
  assert.equal(drawing.stage,"reveal");
  assert.equal(drawing.remaining(335000),45000);
  assert.deepEqual(drawing.awards(),{
    slots:[{team:0,points:667},{team:0,points:0},{team:1,points:333}],
    totals:[{team:0,points:667},{team:1,points:333}]
  });
  assert.equal(drawing.vote(0,6,0,335000),false);
  drawing.advance(380000);
  assert.equal(drawing.stage,"rest");
  assert.equal(drawing.remaining(380000),5000);
  drawing.advance(385000);
  assert.equal(drawing.stage,"vote");
  assert.equal(drawing.vote(0,2,0,385000),false); // stale ballot
  assert.ok(drawing.vote(1,0,0,385000));
  assert.ok(drawing.vote(1,1,1,385000));
  drawing.advance(415000);
  assert.equal(drawing.stage,"reveal");
  assert.deepEqual(drawing.awards().totals,[{team:0,points:667},{team:1,points:1333}]);
  assert.equal(drawing.awards().slots[2].team,null);
  const resumedReveal=drawingGame(people,prompts,415000,{state:drawing.snapshot()});
  assert.deepEqual(resumedReveal.awards(),drawing.awards());
  drawing.advance(460000);
  assert.equal(drawing.stage,"done");
  const scores=drawing.standings();
  assert.deepEqual(scores.individual.map(p=>p.points),[667,500,500,333,0,0,0]);
  assert.deepEqual(scores.individual.map(p=>p.place),[1,2,2,4,5,5,5]);
  assert.deepEqual(scores.averages.map(p=>p.points),[444,334]);
  const auto=drawingGame(roster,prompts,0,{timed:false});
  auto.advance(0);
  assert.equal(auto.stage,"draw");
  assert.equal(auto.submittedCount,0);
  for (const p of roster) assert.ok(auto.submit(p.id,0));
  assert.equal(auto.shouldAdvance(0),false);
  auto.setTimer(0,true,true);
  assert.equal(auto.shouldAdvance(0),false);
  auto.setTimer(0,true);
  assert.equal(auto.shouldAdvance(0),true);
  auto.advance(0);
  assert.equal(auto.shouldAdvance(0),false);
  for (const group of auto.groups) {
    assert.equal(auto.stage,"vote");
    assert.equal(auto.current,group);
    auto.advance(0,new Set());
    assert.equal(group.votes.size,56);
    auto.advance(0);
    if (auto.stage==="rest") auto.advance(0);
  }
  assert.equal(auto.stage,"done");
  const shared=require("./rules.mjs");
  // Cross both varint boundaries in each direction, including canvas edges,
  // single taps, blank submissions and the maximum point and stroke counts.
  const edge=[5,...Array.from({length:6000},(_,i)=>i%2 ? [800,600] : [0,0]).flat()];
  const taps=Array.from({length:512},(_,i)=>[i%6,i,511-i]);
  const gallery=[[],[edge],taps,[[0,63,64,0,0,64,65,0,0]]];
  const data=shared.packGallery(gallery);
  assert.deepEqual(shared.unpackGallery(data),gallery);
  assert.throws(()=>shared.unpackGallery(data.slice(0,-4)));
  assert.throws(()=>shared.unpackGallery(shared.packGallery([[[1,801,0]]])));
  const rest={stage:"rest",id:"a",index:0,gallery:data};
  shared.restoreGallery(rest);
  assert.equal(rest.entries,undefined);
  const ballot={stage:"vote",id:"a",index:1,reuseEntries:true};
  assert.throws(()=>shared.restoreGallery({...ballot,id:"b"},rest));
  assert.throws(()=>shared.restoreGallery({...ballot,index:2},rest));
  assert.throws(()=>shared.restoreGallery(ballot));
  shared.restoreGallery(ballot,rest);
  assert.deepEqual(ballot.entries,gallery);
  const reveal={stage:"reveal",id:"a",index:1,reuseEntries:true};
  shared.restoreGallery(reveal,ballot);
  assert.equal(reveal.entries,ballot.entries);
  // Exercise edits to large drafts against the same authenticated base.
  let editedDraft=[];
  for (const next of [[edge],[],taps,taps.slice(0,500),[[5,0,0]],[edge]]) {
    editedDraft=shared.applyDraft(editedDraft,shared.draftPatch(editedDraft,next));
    assert.deepEqual(editedDraft,next);
    assert.deepEqual(shared.unpackGallery(shared.packGallery([editedDraft])),[next]);
  }
  const firstStroke=[0,10,20,30,40], longer=[...firstStroke,50,60], newStroke=[2,8,9];
  assert.equal(shared.draftPatch([firstStroke],[[...firstStroke]]),null);
  assert.deepEqual(shared.draftPatch([firstStroke],[longer,newStroke]),
    {keep:1,extend:[50,60],ink:[newStroke]});
  let priorInk=[];
  for(const ink of [[firstStroke],[longer,newStroke],[longer],[],[longer],[firstStroke],[newStroke]]) {
    const patch=shared.draftPatch(priorInk,ink);
    assert.deepEqual(shared.applyDraft(priorInk,patch),ink);
    assert.deepEqual(shared.applyDraft(priorInk,shared.draftPatch(null,ink)),ink);
    priorInk=ink;
  }
  assert.equal(shared.applyDraft([],{keep:1,extend:[],ink:[]}),null);
  assert.equal(shared.applyDraft([firstStroke],{keep:1,extend:[2],ink:[]}),null);
  const players=[];
  let cursor=0;
  for(let i=0;i<80;i++) {
    const team=shared.nextTeam(players,cursor);
    assert.equal(team,i%4);
    players.push({id:i,team});
    cursor=(team+1)%4;
  }
  players[3].team=null;
  assert.equal(shared.nextTeam(players,cursor),3);
  assert.equal(players[3].team,null);
  const restored=shared.drawingGame(people,prompts,999999,{state:JSON.parse(JSON.stringify(drawing.snapshot()))});
  assert.deepEqual(restored.standings(),scores);
  const prior=[50,100,200,300];
  const opening=shared.drawingScores(prior,scores);
  assert.deepEqual(prior,[50,100,200,300]);
  for (const {team,points} of scores.averages) assert.equal(opening[team],prior[team]+points);
  checkConfirmation(assert);
  checkQuiz(assert);
  console.log("DeetsParty checks passed");
};

function checkQuiz(assert) {
  const {quizStart,quizMove,quizView}=require("./quiz.mjs");
  const q=quizStart([{id:1,team:0},{id:2,team:1},{id:3,team:null},{id:4,team:3}],1);
  assert.deepEqual(q.teams,[1,3]);
  const opening=[100,200,300,400];
  const resumed=quizStart([],1,false,opening);
  assert.deepEqual(quizView(resumed,0).scores,opening);
  assert(quizMove(resumed,{action:"begin",revision:0,teams:[0,1]},0));
  assert(quizMove(resumed,{action:"pick",revision:1,tile:0},0));
  assert(quizMove(resumed,{action:"award",revision:2,team:0},0));
  assert.deepEqual(quizView(resumed,0).scores,[200,200,300,400]);
  assert(quizMove(resumed,{action:"correct",revision:3,tile:0,team:1,points:50},0));
  assert.deepEqual(quizView(resumed,0).scores,[100,250,300,400]);
  assert.deepEqual(opening,[100,200,300,400]);
  let now=0;
  const move=(action,data={})=>quizMove(q,{revision:q.revision,action,...data},now);
  const view=()=>quizView(q,now);
  assert(!move("begin",{teams:[1,1]}));
  assert(move("begin",{teams:[0,1,2,3]}));
  assert(move("picker",{team:3}));
  assert(move("pick",{tile:1}));
  assert(!move("pick",{tile:2}));
  assert.equal(view().answer,undefined);
  assert.equal(quizView(q,now,true).answer,"Answer A | 200");
  now+=5000;
  assert(move("timer",{timed:true,paused:true}));
  now+=50000;
  assert.equal(view().remaining,40000);
  assert(move("pass"));
  assert.equal(view().remaining,15000);
  assert.equal(view().paused,false);
  assert.equal(view().order[1],0);
  assert(move("undo"));
  assert(move("timer",{timed:false,paused:false}));
  now+=60000;
  assert.equal(view().remaining,45000);
  assert(move("timer",{timed:true,paused:false}));
  now+=47000;
  assert.equal(view().remaining,0);
  assert.equal(view().phase,"ask");
  for(let i=0;i<3;i++) assert(move("pass"));
  assert(!move("pass"));
  for (const points of [-1,0,2.5,"250",null,Number.MAX_SAFE_INTEGER]) {
    assert(!move("award",{team:1,points}));
  }
  assert(!move("award",{team:null,points:250}));
  assert(move("award",{team:1,points:250}));
  assert.equal(view().scores[1],250);
  assert.equal(quizView(JSON.parse(JSON.stringify(q)),now,true).history[0].points,250);
  assert(!move("correct",{tile:1,team:3,points:-5}));
  assert(move("correct",{tile:1,team:3,points:600}));
  assert.deepEqual(view().scores,[0,0,0,600]);
  assert(move("correct",{tile:1,team:null}));
  assert.deepEqual(view().scores,[0,0,0,0]);
  assert.equal(view().answer,"Answer A | 200");
  assert(!move("award",{team:1}));
  assert(move("correct",{tile:1,team:2}));
  assert(move("next"));
  assert.equal(q.picker,0);
  assert(!move("pick",{tile:1}));
  for(let tile=0;tile<25;tile++) {
    if(tile===1) continue;
    assert(move("pick",{tile}));
    assert(move("pass"));
    assert(move("award",{team:view().order[1]}));
    assert(move("next"));
  }
  assert.equal(view().phase,"results");
  assert.equal(view().scores.reduce((a,b)=>a+b),7500);
  assert(move("correct",{tile:1,team:2,points:600}));
  assert.equal(view().scores.reduce((a,b)=>a+b),7900);
  assert(move("correct",{tile:1,team:null}));
  assert.equal(view().scores.reduce((a,b)=>a+b),7300);
}

function checkConfirmation(assert) {
  const vm=require("node:vm"),read=name=>require("node:fs").readFileSync(__dirname+"/"+name+".js","utf8");
  const handlers=new Map(), classes=new Set();
  let expire, accepted=0;
  const context={window:{},setTimeout(fn,ms){assert.equal(ms,2600);expire=fn;return 1;},clearTimeout(){expire=null;}};
  vm.runInNewContext(read("strings")+"\n"+read("lobby"),context);
  const doc={addEventListener:(k,f)=>handlers.set(k,f),removeEventListener:k=>handlers.delete(k)};
  const button={textContent:"Close room",ownerDocument:doc,contains:n=>n===button,
    classList:{add:c=>classes.add(c),remove:c=>classes.delete(c)},setAttribute(){},removeAttribute(){}};
  context.window.PartyLobby.confirmExit(button,()=>accepted++);
  button.onclick();
  assert(classes.has("is-armed"));
  expire();
  assert(!classes.has("is-armed"));
  button.onclick();
  handlers.get("keydown")({key:"Escape",preventDefault(){}});
  button.onclick();
  handlers.get("pointerdown")({target:{}});
  button.onclick();
  assert.equal(accepted,0);
  handlers.get("pointerdown")({target:button});
  button.onclick();
  assert.equal(accepted,1);
  assert.equal(handlers.size,0);
  assert.equal(expire,null);
}

module.exports = ({createGame, applyAction, rounds}) => {
  const assert = require("node:assert/strict");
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
    assert.equal(g.players[0].chips-g.players[1].chips,20);
    assert.deepEqual(g.richest,[0]);
    assert.deepEqual(g.champions,[0]);
    assert.equal(g.tickets.length,0);
  }
  let g=createGame({size:1});
  for (let id=0;id<4;id++) g=applyAction(g,{type:"lock",id,bets:[id,0,0,0].map((team,m)=>({team,amount:m<2?id+1:0}))}).game;
  g=applyAction(g,{type:"close"}).game;
  g=applyAction(g,{type:"score",scores:[3,3,2,1]}).game;
  assert.deepEqual(g.players.map(p=>p.chips),[102,105,97,96]);
  console.log("DeetsParty checks passed");
};

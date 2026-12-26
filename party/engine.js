// Local race model. Tickets are immutable once locked. All amounts are whole chips.
(function (root) {
  "use strict";
  const teams = [0, 1, 2, 3];
  const rounds = 8;
  const bonus = round => (rounds - round) / (rounds - 1);
  const total = numbers => numbers.reduce((a, b) => a + b, 0);
  const best = values => teams.filter(t => values[t] === Math.max(...values));
  function createGame({ size = 5, mode = "pool" } = {}) {
    if (![1,5,6,7,8,9,10].includes(size) || !["pool","fixed"].includes(mode)) throw Error("settings");
    return {
      size, mode, round: 1, phase: "bet", distance: teams.map(() => 0), tickets: [],
      players: Array.from({length: 4 * size}, (_, id) => ({id, team: id % 4, chips: 100, locked: false}))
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
    const credit = (b, n) => { g.players[b.id].chips += n; };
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
      g.steps = scores.map(s => 4 - scores.filter(x => x > s).length);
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
  const api = {teams, rounds, bonus, createGame, applyAction};
  if (typeof module === "undefined") root.PartyEngine = api;
  else {
    module.exports = api;
    if (require.main === module) require("./checks.cjs")(api);
  }
})(globalThis);

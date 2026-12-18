// The keepers' brains. A keeper plans its whole turn on a cloned state,
// greedily picking the play with the best lane swing, then the real game
// applies the plan one card at a time so the player can watch it unfold.

import { CARDS, COUNTERS } from './cards.js';
import { DIFFICULTIES, cardBonuses, lanePower, playCard } from './state.js';
import { tideForRound } from './tides.js';

function cloneForPlanning(G) {
  return {
    ...G,
    player: { ...G.player, hand: [...G.player.hand], deck: [...G.player.deck], discard: [...G.player.discard] },
    opp: { ...G.opp, hand: [...G.opp.hand], deck: [...G.opp.deck], discard: [...G.opp.discard] },
    lanes: G.lanes.map(l => ({ ...l, player: [...l.player], opp: [...l.opp] })),
    ondineSap: G.ondineSap ? { ...G.ondineSap } : null,
    log: [], stats: { ...G.stats },
  };
}

/** How much a position favours the keeper, in rough damage points. */
function evaluate(G) {
  let score = 0;
  for (let i = 0; i < 3; i++) {
    const mine = lanePower(G, i, 'opp');
    const theirs = lanePower(G, i, 'player');
    const diff = mine - theirs;
    // Winning a lane by a little is nearly as good as by a lot; losing narrowly still hurts.
    score += diff > 0 ? 4 + diff : diff * 1.15;
    // Anchors bank power into next round — and so do Anselm's Bloom
    // cards (Rooted Patience). Echo cards grow with the board, Sap
    // cards keep wilting the challenger's strongest chart, and a
    // live counter is worth defending, so all three earn a premium
    // beyond the power lanePower already counts.
    for (const inst of G.lanes[i].opp) {
      const def = CARDS[inst.defId];
      const b = cardBonuses(G, i, 'opp', inst);
      const rooted = def.ability === 'anchor' || (G.oppIndex === 1 && def.suit === 'bloom');
      if (rooted && !inst.anchored) score += 1.2;
      if (def.ability === 'echo') score += 0.5;
      if (def.ability === 'sap' && G.lanes[i].player.length > 0) score += 0.6;
      if (b.counter > 0) score += 0.4;
      // Rally, Tide and Pierce are already inside lanePower; these
      // premiums price what the power total cannot see — a banner
      // grows with every mate still to come, a tide card holds the
      // favoured ground, and Pierce makes the challenger's shield
      // worthless in this lane. Rook's ward and Ondine's sap land
      // through playCard, so their value shows up in shield/power.
      if (def.ability === 'rally') score += 0.35 + G.lanes[i].opp.length * 0.25;
      if (b.tide > 0) score += 0.3;
      if (def.ability === 'pierce' && G.player.shield > 0) score += Math.min(2.4, G.player.shield * 0.55);
    }
    // The challenger's Sap, Echo, banners and lancers threaten too.
    for (const inst of G.lanes[i].player) {
      const def = CARDS[inst.defId];
      const b = cardBonuses(G, i, 'player', inst);
      if (def.ability === 'sap' && G.lanes[i].opp.length > 0) score -= 0.5;
      if (def.ability === 'echo') score -= 0.4;
      if (def.ability === 'rally') score -= 0.35 + G.lanes[i].player.length * 0.25;
      if (b.tide > 0) score -= 0.3;
      if (def.ability === 'pierce' && G.opp.shield > 0) score -= Math.min(2.4, G.opp.shield * 0.55);
    }
  }
  // Life and shield on both sides, so Ward and Siphon plays are
  // priced honestly whichever duelist the planner is steering.
  score += G.opp.shield * 0.7 - G.player.shield * 0.7;
  score += (G.opp.maxLife - G.opp.life) * -0.4 + G.opp.life * 0.25;
  score += (G.player.maxLife - G.player.life) * 0.4 - G.player.life * 0.25;
  return score;
}

/**
 * Plan the keeper's turn. Returns [{uid, lane}] in play order.
 * casual: often plays at random; sharp: greedy; ruthless: greedy and
 * refuses to waste cards once every lane is already comfortably won.
 */
export function planKeeperTurn(G) {
  const quality = DIFFICULTIES[G.difficulty].ai;
  const sim = cloneForPlanning(G);
  const plan = [];
  for (let guard = 0; guard < 8; guard++) {
    const affordable = sim.opp.hand.filter(c => CARDS[c.defId].cost <= sim.opp.ink);
    if (affordable.length === 0) break;
    const openLanes = [0, 1, 2].filter(i => sim.lanes[i].opp.length < 4);
    if (openLanes.length === 0) break;

    if (quality === 'casual' && G.rng() < 0.45) {
      const card = affordable[Math.floor(G.rng() * affordable.length)];
      const lane = openLanes[Math.floor(G.rng() * openLanes.length)];
      playCard(sim, 'opp', card.uid, lane);
      plan.push({ uid: card.uid, lane });
      continue;
    }

    const base = evaluate(sim);
    let best = null;
    for (const card of affordable) {
      for (const lane of openLanes) {
        const trial = cloneForPlanning(sim);
        // Ward/siphon value depends on need; the evaluator already prices shield and life.
        playCard(trial, 'opp', card.uid, lane);
        const gain = evaluate(trial) - base - CARDS[card.defId].cost * 0.12;
        if (!best || gain > best.gain) best = { uid: card.uid, lane, gain };
      }
    }
    if (!best) break;
    const threshold = quality === 'ruthless' ? 0.4 : -0.6;
    if (best.gain < threshold && plan.length > 0) break;
    if (best.gain < threshold - 1.5) break; // keep the card for a better round
    playCard(sim, 'opp', best.uid, best.lane);
    plan.push({ uid: best.uid, lane: best.lane });
  }
  return plan;
}

/**
 * The keeper's tell. Keepers telegraph where their weight is headed:
 * we weigh every lane by the power in their hand that resonates with
 * it (suit matches and pairs count double, since that is how the
 * planner actually spends), then name the lane and suit carrying the
 * most of that weight. It never names a card — just enough for the
 * challenger to shore up the right lane or bait the wrong one.
 */
export function keeperIntent(G) {
  const hand = G.opp.hand;
  if (hand.length === 0) {
    return { lane: null, laneName: null, suit: null, text: 'Hand empty — the lanes are safe this round' };
  }
  const suitWeight = {};
  for (const inst of hand) {
    const def = CARDS[inst.defId];
    const pairBonus = hand.filter(c => CARDS[c.defId].suit === def.suit).length >= 2 ? 1.6 : 1;
    suitWeight[def.suit] = (suitWeight[def.suit] || 0) + def.power * pairBonus;
  }
  let best = null;
  for (let i = 0; i < 3; i++) {
    const lane = G.lanes[i];
    // A lane the keeper is already losing narrowly draws their eye;
    // one they hold comfortably does not need the help. A lane where
    // the challenger has parked the suit the keeper's hand counters
    // draws it too — the wheel is part of how keepers spend.
    const deficit = lanePower(G, i, 'player') - lanePower(G, i, 'opp');
    const counterBait = lane.player.reduce((n, inst) => {
      const prey = CARDS[inst.defId].suit;
      const hunter = Object.keys(COUNTERS).find(s => COUNTERS[s] === prey);
      return n + (suitWeight[hunter] ? 2.2 : 0);
    }, 0);
    // The Lane Tide pulls the keeper's eye too: a hand holding the
    // favoured suit wants the favoured lane while the tide stands.
    const tide = tideForRound(G.round);
    const tidePull = tide.lane === i && suitWeight[tide.suit] ? 2.6 : 0;
    const score = (suitWeight[lane.suit] || 0) + Math.max(0, deficit) * 0.8 + counterBait + tidePull;
    if (!best || score > best.score) best = { lane: i, score };
  }
  const lane = G.lanes[best.lane];
  const suitName = lane.suit[0].toUpperCase() + lane.suit.slice(1);
  return {
    lane: best.lane,
    laneName: lane.name,
    suit: lane.suit,
    text: `Eyeing the ${lane.name} · ${suitName}`,
  };
}

/** A simple greedy policy for the human side — used by the headless auto-play test. */
export function planChallengerTurn(G) {
  const sim = cloneForPlanning(G);
  const plan = [];
  for (let guard = 0; guard < 8; guard++) {
    const affordable = sim.player.hand.filter(c => CARDS[c.defId].cost <= sim.player.ink);
    if (affordable.length === 0) break;
    let best = null;
    const base = -evaluate(sim);
    for (const card of affordable) {
      for (let lane = 0; lane < 3; lane++) {
        if (sim.lanes[lane].player.length >= 4) continue;
        const trial = cloneForPlanning(sim);
        playCard(trial, 'player', card.uid, lane);
        const gain = -evaluate(trial) - base - CARDS[card.defId].cost * 0.1;
        if (!best || gain > best.gain) best = { uid: card.uid, lane, gain };
      }
    }
    if (!best || best.gain < -1) break;
    playCard(sim, 'player', best.uid, best.lane);
    plan.push({ uid: best.uid, lane: best.lane });
  }
  return plan;
}

// The keepers' brains. A keeper plans its whole turn on a cloned state,
// greedily picking the play with the best lane swing, then the real game
// applies the plan one card at a time so the player can watch it unfold.

import { CARDS } from './cards.js';
import { DIFFICULTIES, lanePower, playCard } from './state.js';

function cloneForPlanning(G) {
  return {
    ...G,
    player: { ...G.player, hand: [...G.player.hand], deck: [...G.player.deck], discard: [...G.player.discard] },
    opp: { ...G.opp, hand: [...G.opp.hand], deck: [...G.opp.deck], discard: [...G.opp.discard] },
    lanes: G.lanes.map(l => ({ ...l, player: [...l.player], opp: [...l.opp] })),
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
    // Anchors bank power into next round.
    for (const inst of G.lanes[i].opp) {
      if (CARDS[inst.defId].ability === 'anchor' && !inst.anchored) score += 1.2;
    }
  }
  score += G.opp.shield * 0.7;
  score += (G.opp.maxLife - G.opp.life) * -0.4 + G.opp.life * 0.25;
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

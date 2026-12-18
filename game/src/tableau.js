// Deterministic staged scenes for screenshots: ?shot=title|table|win|loss
// Each scene is a real game state, arranged by hand so the tableau shows
// both hands, all three lanes contested, life totals and the battle log.

import { makeInstance } from './cards.js';
import { createMatch, pushLog } from './state.js';

const inst = id => makeInstance(id);

function stagedTable() {
  const G = createMatch({ difficulty: 'cartographer', oppIndex: 1, chartsWon: 1, seed: 20261218 });
  G.round = 4;
  G.player.life = 17; G.player.shield = 3;
  G.player.ink = 4; G.player.inkMax = 6;
  G.opp.life = 14; G.opp.shield = 0;
  G.opp.ink = 1; G.opp.inkMax = 6;
  // Player hand: five readable charts, one selected and glowing.
  G.player.hand = ['ninth-comet', 'harbour-siren', 'fern-alchemist', 'brass-compass', 'petal-storm'].map(inst);
  G.selected = G.player.hand[1].uid;
  G.opp.hand = ['seedling-scribe', 'storm-herald', 'orrery-knight', 'comet-tail'].map(inst);
  G.player.deck = G.player.deck.slice(0, 11);
  G.opp.deck = G.opp.deck.slice(0, 12);
  G.player.discard = ['tidepool-imp', 'cogwheel-sentry', 'falling-star'].map(inst);
  // Harbour: wave resonance for the player vs a siren.
  G.lanes[0].player = ['coral-dread', 'maelstrom-oracle'].map(inst);
  G.lanes[0].opp = ['harbour-siren', 'tidepool-imp'].map(inst);
  G.lanes[0].player[0].anchored = true;
  // Highlands: bloom pair against a mossbound giant — surge live for the keeper.
  G.lanes[1].player = ['elder-rootkeep', 'verdant-atlas'].map(inst);
  G.lanes[1].opp = ['mossbound-giant', 'petal-storm'].map(inst);
  // Observatory: comet duel, player behind so the Falling Star surges.
  G.lanes[2].player = ['falling-star', 'night-astrolabe'].map(inst);
  G.lanes[2].opp = ['meteor-ledger', 'starfall-scribe'].map(inst);
  G.log = [];
  pushLog(G, '<b>Brother Anselm</b> takes the far side of the table.', '');
  pushLog(G, 'You take the Harbour 11–6: <span class="dmg">5 damage</span>.', 'good');
  pushLog(G, 'Anselm takes the Observatory 9–6: <span class="dmg">3 damage</span> (3 warded).', 'bad');
  pushLog(G, 'Round 4 — ink rises to <b>6</b>. Your move.', '');
  pushLog(G, 'You play <b>Coral Dreadnought</b> (6) into the Harbour.', 'good');
  pushLog(G, 'You play <b>Maelstrom Oracle</b> (6) into the Harbour.', 'good');
  pushLog(G, 'Wave resonance: both Harbour cards gain <b>+1</b>.', '');
  G.stats = { dealt: 10, taken: 7, played: 9, lanesWon: 4, lanesLost: 3, healed: 2 };
  return G;
}

function stagedEnd(won) {
  const G = createMatch({ difficulty: 'cartographer', oppIndex: won ? 1 : 2, chartsWon: won ? 2 : 2, seed: 777 });
  G.screen = won ? 'win' : 'loss';
  G.round = won ? 7 : 8;
  G.player.life = won ? 9 : 0;
  G.opp.life = won ? 0 : 6;
  G.stats = won
    ? { dealt: 24, taken: 15, played: 17, lanesWon: 11, lanesLost: 6, healed: 4 }
    : { dealt: 18, taken: 24, played: 19, lanesWon: 8, lanesLost: 12, healed: 6 };
  return G;
}

/** Returns {screen, G, ui} for a shot name, or null for normal play. */
export function stageShot(shot) {
  if (shot === 'title') {
    return { screen: 'title', G: null, ui: { difficulty: 'cartographer', chartsWon: 1, help: false, banner: null, laneFlash: null } };
  }
  if (shot === 'table') {
    return { screen: 'table', G: stagedTable(), ui: { difficulty: 'cartographer', chartsWon: 1, help: false, banner: null, laneFlash: null } };
  }
  if (shot === 'win' || shot === 'loss') {
    const G = stagedEnd(shot === 'win');
    return { screen: G.screen, G, ui: { difficulty: 'cartographer', chartsWon: G.chartsWon, help: false, banner: null, laneFlash: null } };
  }
  return null;
}

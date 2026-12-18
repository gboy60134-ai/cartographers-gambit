// Deterministic staged scenes for screenshots: ?shot=title|table|win|loss|draft
// Each scene is a real game state, arranged by hand so the tableau shows
// both hands, all three lanes contested, life totals, the keeper's
// intent tell, and the battle log with a Triad already on the books.

import { makeInstance } from './cards.js';
import { draftChoicesFor } from './draft.js';
import { createMatch, mulberry32, pushLog } from './state.js';

const inst = id => makeInstance(id);

function stagedTable() {
  // One drafted chart already rides in the deck from the harbour win.
  const G = createMatch({ difficulty: 'cartographer', oppIndex: 1, chartsWon: 1, bonusCards: ['petal-storm'], seed: 20261218 });
  G.round = 4;
  G.player.life = 17; G.player.shield = 3;
  G.player.ink = 4; G.player.inkMax = 6;
  G.opp.life = 14; G.opp.shield = 0;
  G.opp.ink = 1; G.opp.inkMax = 6;
  // Player hand: five readable charts, one selected and glowing.
  G.player.hand = ['ninth-comet', 'harbour-siren', 'fern-alchemist', 'brass-compass', 'petal-storm'].map(inst);
  G.selected = G.player.hand[1].uid;
  // Comet-heavy keeper hand, so the Intent chip honestly reads Observatory.
  G.opp.hand = ['comet-tail', 'meteor-ledger', 'falling-star', 'seedling-scribe'].map(inst);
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
  pushLog(G, '<b>Charted Pair</b> — two lanes claimed, so you draw a card.', 'good');
  pushLog(G, '<b>Triad!</b> Two lanes won, none lost — <span class="dmg">3 bonus damage</span>.', 'good');
  pushLog(G, 'Round 4 — ink rises to <b>6</b>. Your move.', '');
  pushLog(G, 'You play <b>Coral Dreadnought</b> (6) into the Harbour.', 'good');
  pushLog(G, 'You play <b>Maelstrom Oracle</b> (6) into the Harbour.', 'good');
  pushLog(G, 'Wave resonance: both Harbour cards gain <b>+1</b>.', '');
  G.stats = { dealt: 10, taken: 7, played: 9, lanesWon: 4, lanesLost: 3, healed: 2, triads: 1, pairs: 1 };
  return G;
}

function stagedEnd(won) {
  const G = createMatch({ difficulty: 'cartographer', oppIndex: won ? 1 : 2, chartsWon: won ? 2 : 2, seed: 777 });
  G.screen = won ? 'win' : 'loss';
  G.round = won ? 7 : 8;
  G.player.life = won ? 9 : 0;
  G.opp.life = won ? 0 : 6;
  G.stats = won
    ? { dealt: 24, taken: 15, played: 17, lanesWon: 11, lanesLost: 6, healed: 4, triads: 2, pairs: 3 }
    : { dealt: 18, taken: 24, played: 19, lanesWon: 8, lanesLost: 12, healed: 6, triads: 0, pairs: 2 };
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
    return { screen: G.screen, G, ui: { difficulty: 'cartographer', chartsWon: G.chartsWon, bonusCards: ['petal-storm'], help: false, banner: null, laneFlash: null } };
  }
  if (shot === 'draft') {
    const G = stagedEnd(true);
    const choices = draftChoicesFor(G.oppIndex, mulberry32(4242));
    return { screen: 'draft', G, ui: { difficulty: 'cartographer', chartsWon: G.chartsWon, bonusCards: ['petal-storm'], draftChoices: choices, help: false, banner: null, laneFlash: null } };
  }
  return null;
}

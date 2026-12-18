// Deterministic staged scenes for screenshots: ?shot=title|table|win|loss|draft|codex
// Each scene is a real game state, arranged by hand so the tableau shows
// both hands, all three lanes contested, life totals, the keeper's
// intent tell and signature, the counter wheel cashing in every lane,
// the relic tray, and the battle log with a Triad already on the books.

import { makeInstance } from './cards.js';
import { createMatch, pushLog } from './state.js';

const inst = id => makeInstance(id);

function stagedTable() {
  // Two charts claimed, two relics carried into Vesper's observatory:
  // the Counter Compass (counter +2) and the Triad Seal (Triad +2).
  const G = createMatch({
    difficulty: 'cartographer', oppIndex: 2, chartsWon: 2,
    bonusCards: ['petal-storm', 'orrery-knight'],
    relics: ['counter-compass', 'triad-seal'],
    seed: 20261218,
  });
  G.round = 5;
  G.player.life = 17; G.player.shield = 3;
  G.player.ink = 4; G.player.inkMax = 7;
  G.opp.life = 13; G.opp.shield = 0;
  G.opp.ink = 1; G.opp.inkMax = 7;
  // Player hand: five readable charts — Sap and Echo among them —
  // the Undertow Witch selected and glowing, ready to drop.
  G.player.hand = ['undertow-witch', 'spore-choir', 'rust-reaper', 'foam-dancers', 'ninth-comet'].map(inst);
  G.selected = G.player.hand[0].uid;
  // Comet-heavy keeper hand, so the Intent chip honestly reads Observatory.
  G.opp.hand = ['starfall-scribe', 'eclipse-astrologer', 'falling-star', 'seedling-scribe'].map(inst);
  G.player.deck = G.player.deck.slice(0, 10);
  G.opp.deck = G.opp.deck.slice(0, 11);
  G.player.discard = ['tidepool-imp', 'cogwheel-sentry', 'falling-star'].map(inst);
  // Harbour: Wave resonance countering Gear across the lane (+2 Compass).
  G.lanes[0].player = ['coral-dread', 'maelstrom-oracle'].map(inst);
  G.lanes[0].opp = ['orrery-knight', 'cogwheel-sentry'].map(inst);
  G.lanes[0].player[0].anchored = true;
  // Highlands: Bloom resonance rooting Comet — counter and resonance stack.
  G.lanes[1].player = ['elder-rootkeep', 'verdant-atlas'].map(inst);
  G.lanes[1].opp = ['meteor-ledger', 'comet-tail'].map(inst);
  // Observatory: Comet countering Wave, Echo fed by five allies, and
  // the Falling Star surging because the lane is behind the Drowning Chart.
  G.lanes[2].player = ['falling-star', 'omen-kite'].map(inst);
  G.lanes[2].opp = ['drowning-chart', 'harbour-siren'].map(inst);
  G.log = [];
  pushLog(G, '<b>Grand Cartographer Vesper</b> takes the far side of the table.', '');
  pushLog(G, 'Signature — <b>Starfall Edict</b>: Comet Surge strikes for +3.', 'bad');
  pushLog(G, '<b>Triad!</b> Two lanes won, none lost — <span class="dmg">5 bonus damage</span> (Triad Seal +2).', 'good');
  pushLog(G, 'Round 5 — ink rises to <b>7</b>. Your move.', '');
  pushLog(G, 'You play <b>Elder Rootkeeper</b> (7) into the Highlands.', 'good');
  pushLog(G, 'Counter — bloom roots comet: <b>+2 power</b> (Counter Compass).', 'good');
  pushLog(G, 'Wave resonance in the Harbour: both charts gain <b>+1</b>.', '');
  G.stats = { dealt: 16, taken: 9, played: 13, lanesWon: 7, lanesLost: 4, healed: 2, triads: 1, pairs: 1, counters: 5 };
  return G;
}

function stagedEnd(won) {
  const G = createMatch({
    difficulty: 'cartographer',
    oppIndex: won ? 0 : 2,
    chartsWon: won ? 1 : 2,
    bonusCards: won ? [] : ['petal-storm', 'orrery-knight'],
    relics: won ? [] : ['counter-compass', 'triad-seal'],
    seed: 777,
  });
  G.screen = won ? 'win' : 'loss';
  G.round = won ? 6 : 8;
  G.player.life = won ? 11 : 0;
  G.opp.life = won ? 0 : 6;
  G.stats = won
    ? { dealt: 24, taken: 13, played: 15, lanesWon: 10, lanesLost: 5, healed: 4, triads: 2, pairs: 2, counters: 6 }
    : { dealt: 18, taken: 24, played: 19, lanesWon: 8, lanesLost: 12, healed: 6, triads: 0, pairs: 2, counters: 4 };
  return G;
}

function stagedReward() {
  // The win screen's reward draft, mid-choice: a chart and a relic
  // already ticked, the button ready to face Brother Anselm.
  return {
    draftChoices: ['petal-storm', 'orrery-knight', 'storm-herald'],
    relicChoices: ['counter-compass', 'wardstone', 'triad-seal'],
    draftCard: 'petal-storm',
    draftRelic: 'counter-compass',
  };
}

/** Returns {screen, G, ui} for a shot name, or null for normal play. */
export function stageShot(shot) {
  if (shot === 'title') {
    return { screen: 'title', G: null, ui: { difficulty: 'cartographer', chartsWon: 1, help: false, banner: null, ribbon: null, laneFlash: null } };
  }
  if (shot === 'table' || shot === 'codex') {
    return {
      screen: 'table', G: stagedTable(),
      ui: {
        difficulty: 'cartographer', chartsWon: 2, relics: ['counter-compass', 'triad-seal'],
        help: shot === 'codex', banner: null, laneFlash: null,
        ribbon: '✦ TRIAD! Swept unbeaten — 5 bonus damage (Triad Seal) ✦',
        floaters: [{ text: '−5', kind: 'dmg', x: 318, y: 64 }],
      },
    };
  }
  if (shot === 'win' || shot === 'loss') {
    const G = stagedEnd(shot === 'win');
    return {
      screen: G.screen, G,
      ui: {
        difficulty: 'cartographer', chartsWon: G.chartsWon,
        bonusCards: G.bonusCards, relics: G.relics,
        ...(shot === 'win' ? stagedReward() : {}),
        help: false, banner: null, ribbon: null, laneFlash: null,
      },
    };
  }
  if (shot === 'draft') {
    const G = stagedEnd(true);
    return {
      screen: 'draft', G,
      ui: {
        difficulty: 'cartographer', chartsWon: G.chartsWon,
        bonusCards: [], relics: [], ...stagedReward(),
        help: false, banner: null, ribbon: null, laneFlash: null,
      },
    };
  }
  return null;
}

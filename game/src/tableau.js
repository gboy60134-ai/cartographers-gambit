// Deterministic staged scenes for screenshots: ?shot=title|table|win|loss|draft|codex
// Each scene is a real game state, arranged by hand so the tableau shows
// both hands, all three lanes contested, life totals, the keeper's
// intent tell and signature, the counter wheel cashing in every lane,
// the Lane Tide standing in the Observatory, Rally and Pierce cards in
// play, the relic tray, and the battle log with a Triad on the books.

import { makeInstance } from './cards.js';
import { createMatch, pushLog } from './state.js';

const inst = id => makeInstance(id);

function stagedTable() {
  // Four charts claimed, three relics carried into Vesper's observatory:
  // the Rally Banner (Rally +2), the Triad Seal (Triad +2) and the
  // Tideglass, in round 5 — when the Lane Tide favours Comet in the
  // Observatory, exactly where the player's Pierce lancer is standing.
  const G = createMatch({
    difficulty: 'cartographer', oppIndex: 4, chartsWon: 4,
    bonusCards: ['petal-storm', 'orrery-knight', 'canopy-herald', 'reef-herald'],
    relics: ['rally-banner', 'triad-seal', 'tideglass'],
    seed: 20261219,
  });
  G.round = 5;
  G.player.life = 17; G.player.shield = 3;
  G.player.ink = 4; G.player.inkMax = 7;
  G.opp.life = 13; G.opp.shield = 4;
  G.opp.ink = 1; G.opp.inkMax = 7;
  // Player hand: five readable charts — Sap, Pierce and Rally among
  // them — the Undertow Witch selected and glowing, ready to drop.
  G.player.hand = ['undertow-witch', 'harpoon-saint', 'starlight-banner', 'spore-choir', 'ninth-comet'].map(inst);
  G.selected = G.player.hand[0].uid;
  // Comet-heavy keeper hand, so the Intent chip honestly reads Observatory.
  G.opp.hand = ['starfall-scribe', 'eclipse-astrologer', 'falling-star', 'seedling-scribe'].map(inst);
  G.player.deck = G.player.deck.slice(0, 14);
  G.opp.deck = G.opp.deck.slice(0, 15);
  G.player.discard = ['tidepool-imp', 'cogwheel-sentry', 'falling-star'].map(inst);
  // Harbour: the Tide Drummer rallies the Coral Dreadnought (+2 Banner)
  // while Wave resonance counters the Gear across the lane.
  G.lanes[0].player = ['tide-drummer', 'coral-dread'].map(inst);
  G.lanes[0].opp = ['orrery-knight', 'cogwheel-sentry'].map(inst);
  G.lanes[0].player[1].anchored = true;
  // Highlands: Bloom resonance rooting Comet — counter and resonance stack.
  G.lanes[1].player = ['elder-rootkeep', 'verdant-atlas'].map(inst);
  G.lanes[1].opp = ['meteor-ledger', 'comet-tail'].map(inst);
  // Observatory: the tide favours Comet here. The Lance of Dawn pierces
  // Vesper's shield, the Omen Kite echoes off five allies, and both
  // ride Tide +2 (Tideglass) against the Drowning Chart.
  G.lanes[2].player = ['dawn-lance', 'omen-kite'].map(inst);
  G.lanes[2].opp = ['drowning-chart', 'harbour-siren'].map(inst);
  G.log = [];
  pushLog(G, '<b>Grand Cartographer Vesper</b> takes the far side of the table.', '');
  pushLog(G, 'Signature — <b>Starfall Edict</b>: Comet Surge strikes for +3.', 'bad');
  pushLog(G, '<b>Triad!</b> Two lanes won, none lost — <span class="dmg">5 bonus damage</span> (Triad Seal +2).', 'good');
  pushLog(G, 'The tide turns — the <b>Observatory</b> favours <b>Comet</b> charts: <b>+1 power</b> there this round.', '');
  pushLog(G, 'Round 5 — ink rises to <b>7</b>. Your move.', '');
  pushLog(G, '<b>Rally</b> — Tide Drummer lifts every other ally in the Harbour: <b>+2 power</b> (Rally Banner).', 'good');
  pushLog(G, '<b>Pierce</b> — Lance of Dawn will drive this lane\'s damage <b>through shield</b>.', 'good');
  G.stats = { dealt: 16, taken: 9, played: 13, lanesWon: 7, lanesLost: 4, healed: 2, triads: 1, pairs: 1, counters: 5 };
  return G;
}

function stagedEnd(won) {
  const G = createMatch({
    difficulty: 'cartographer',
    oppIndex: won ? 2 : 4,
    chartsWon: won ? 3 : 4,
    bonusCards: won ? ['petal-storm', 'canopy-herald'] : ['petal-storm', 'orrery-knight', 'canopy-herald', 'reef-herald'],
    relics: won ? ['rally-banner', 'wardstone'] : ['rally-banner', 'triad-seal', 'tideglass'],
    seed: 777,
  });
  G.screen = won ? 'win' : 'loss';
  G.round = won ? 7 : 9;
  G.player.life = won ? 11 : 0;
  G.opp.life = won ? 0 : 6;
  G.stats = won
    ? { dealt: 26, taken: 13, played: 17, lanesWon: 11, lanesLost: 5, healed: 4, triads: 2, pairs: 2, counters: 7 }
    : { dealt: 22, taken: 24, played: 21, lanesWon: 9, lanesLost: 12, healed: 6, triads: 1, pairs: 2, counters: 6 };
  return G;
}

function stagedReward() {
  // The win screen's reward draft, mid-choice: Captain Rook has fallen,
  // a Pierce lancer and the Tideglass already ticked, Sister Ondine next.
  return {
    draftChoices: ['abyssal-lancer', 'iron-standard', 'canopy-herald'],
    relicChoices: ['tideglass', 'piercing-quill', 'aegis-inkpot'],
    draftCard: 'abyssal-lancer',
    draftRelic: 'tideglass',
  };
}

/** Returns {screen, G, ui} for a shot name, or null for normal play. */
export function stageShot(shot) {
  if (shot === 'title') {
    return { screen: 'title', G: null, ui: { difficulty: 'cartographer', chartsWon: 2, help: false, banner: null, ribbon: null, laneFlash: null } };
  }
  if (shot === 'table' || shot === 'codex') {
    return {
      screen: 'table', G: stagedTable(),
      ui: {
        difficulty: 'cartographer', chartsWon: 4, relics: ['rally-banner', 'triad-seal', 'tideglass'],
        help: shot === 'codex', banner: null, laneFlash: null,
        ribbon: '✦ TRIAD! Swept unbeaten — 5 bonus damage (Triad Seal) ✦',
        floaters: [{ text: '−5', kind: 'dmg', x: 452, y: 44 }],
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
        bonusCards: G.bonusCards, relics: G.relics, ...stagedReward(),
        help: false, banner: null, ribbon: null, laneFlash: null,
      },
    };
  }
  return null;
}

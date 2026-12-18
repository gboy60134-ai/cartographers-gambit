// Headless tests for The Cartographer's Gambit. state.js / ai.js /
// draft.js / relics.js are DOM-free, so the whole game runs under
// Node: unit checks for the counter wheel, Sap, Echo, keeper
// signatures and relics, then AI-vs-AI auto-play across difficulties
// asserting every duel terminates with sane win rates.
// Run: node tests/autoplay.mjs

import { CARDS, CARD_IDS, COUNTERS, cardArtScene, makeInstance } from '../game/src/cards.js';
import {
  applyLaneCombos, cardBonuses, cardPower, createMatch, finishRound,
  lanePower, mulligan, mulberry32, playCard, resolveLane,
} from '../game/src/state.js';
import { planChallengerTurn, planKeeperTurn } from '../game/src/ai.js';
import { applyDraftPick, applyRelicPick, draftChoicesFor, relicChoicesFor } from '../game/src/draft.js';
import { RELIC_IDS } from '../game/src/relics.js';

let checks = 0, failures = 0;
function ok(cond, label) {
  checks++;
  if (!cond) { failures++; console.error('FAIL:', label); }
}
function eq(actual, expected, label) {
  ok(actual === expected, `${label} (got ${actual}, want ${expected})`);
}
const inst = id => makeInstance(id);

/* ---- catalogue shape ---- */
eq(CARD_IDS.length, 32, 'catalogue has 32 cards');
for (const suit of ['comet', 'gear', 'bloom', 'wave']) {
  eq(CARD_IDS.filter(id => CARDS[id].suit === suit).length, 8, `${suit} has 8 cards`);
}
eq(CARD_IDS.filter(id => CARDS[id].ability === 'sap').length, 4, 'four Sap cards');
eq(CARD_IDS.filter(id => CARDS[id].ability === 'echo').length, 4, 'four Echo cards');
eq(RELIC_IDS.length, 8, 'eight relics');
for (const id of CARD_IDS) {
  const svg = cardArtScene(CARDS[id]);
  ok(svg.startsWith('<svg') && svg.length > 600, `${id} has a real scene (${svg.length} chars)`);
}
const scenes = new Set(CARD_IDS.map(id => cardArtScene(CARDS[id])));
eq(scenes.size, 32, 'every card scene is unique');

/* ---- counter wheel ---- */
{
  const G = createMatch({ seed: 1 });
  G.lanes[0].player = [inst('harbour-siren')];        // wave 4
  G.lanes[0].opp = [inst('cogwheel-sentry')];          // gear: wave rusts gear
  eq(cardBonuses(G, 0, 'player', G.lanes[0].player[0]).counter, 1, 'wave counters gear +1');
  eq(cardPower(G, 0, 'player', G.lanes[0].player[0]), 5, 'counter adds to power');
  eq(cardBonuses(G, 0, 'opp', G.lanes[0].opp[0]).counter, 0, 'gear does not counter wave');
  G.lanes[1].player = [inst('elder-rootkeep')];        // bloom
  G.lanes[1].opp = [inst('meteor-ledger')];            // comet: bloom roots comet
  eq(cardBonuses(G, 1, 'player', G.lanes[1].player[0]).counter, 1, 'bloom counters comet');
  G.lanes[2].player = [inst('falling-star')];          // comet
  G.lanes[2].opp = [inst('tidepool-imp')];             // wave: comet boils wave
  eq(cardBonuses(G, 2, 'player', G.lanes[2].player[0]).counter, 1, 'comet counters wave');
  // Counter Compass relic: +2 for the challenger only.
  const G2 = createMatch({ seed: 1, relics: ['counter-compass'] });
  G2.lanes[0].player = [inst('harbour-siren')];
  G2.lanes[0].opp = [inst('cogwheel-sentry')];
  eq(cardBonuses(G2, 0, 'player', G2.lanes[0].player[0]).counter, 2, 'Counter Compass makes it +2');
  eq(COUNTERS.comet, 'wave', 'wheel: comet>wave');
  eq(COUNTERS.wave, 'gear', 'wheel: wave>gear');
  eq(COUNTERS.gear, 'bloom', 'wheel: gear>bloom');
  eq(COUNTERS.bloom, 'comet', 'wheel: bloom>comet');
}

/* ---- resonance + lens, echo, sap ---- */
{
  const G = createMatch({ seed: 2, relics: ['cartographers-lens'] });
  G.lanes[0].player = [inst('harbour-siren'), inst('tidepool-imp')];
  eq(cardBonuses(G, 0, 'player', G.lanes[0].player[0]).resonance, 2, 'Lens resonance +2');
  const G3 = createMatch({ seed: 2 });
  G3.lanes[0].player = [inst('harbour-siren'), inst('tidepool-imp')];
  eq(cardBonuses(G3, 0, 'player', G3.lanes[0].player[0]).resonance, 1, 'plain resonance +1');

  // Echo: +1 per other ally in play, capped at +3.
  G3.lanes[0].player = [inst('omen-kite')];
  G3.lanes[1].player = [inst('brass-compass'), inst('seedling-scribe')];
  eq(cardBonuses(G3, 0, 'player', G3.lanes[0].player[0]).echo, 2, 'echo counts other allies');
  G3.lanes[2].player = [inst('tidepool-imp'), inst('falling-star')];
  eq(cardBonuses(G3, 0, 'player', G3.lanes[0].player[0]).echo, 3, 'echo caps at +3');

  // Sap: strongest opposing card in the lane −2, no stacking, floor 0.
  const G4 = createMatch({ seed: 3 });
  G4.lanes[0].player = [inst('undertow-witch')];       // sap, wave
  G4.lanes[0].opp = [inst('meteor-ledger'), inst('falling-star')]; // comet 6 and 2
  // Both foes gain +1 resonance (comet pair) and +1 counter (comet
  // boils the witch's wave); Sap then wilts only the strongest: 6+1+1-2.
  eq(cardPower(G4, 0, 'opp', G4.lanes[0].opp[0]), 6, 'sap wilts the strongest foe (6+1+1-2)');
  eq(cardPower(G4, 0, 'opp', G4.lanes[0].opp[1]), 4, 'sap spares the weaker foe (2+1+1)');
  ok(cardBonuses(G4, 0, 'opp', G4.lanes[0].opp[0]).sapped, 'strongest foe flagged sapped');
  ok(!cardBonuses(G4, 0, 'opp', G4.lanes[0].opp[1]).sapped, 'weaker foe not flagged');
  G4.lanes[0].player.push(inst('thorn-warden'));       // second sap
  eq(cardPower(G4, 0, 'opp', G4.lanes[0].opp[0]), 6, 'sap does not stack');
}

/* ---- keeper signatures ---- */
{
  // Mira: first Wave card each round +1, second one plain.
  const G = createMatch({ oppIndex: 0, seed: 4 });
  G.opp.hand = [inst('harbour-siren'), inst('storm-herald')];
  G.opp.ink = 8;
  playCard(G, 'opp', G.opp.hand[0].uid, 0);
  eq(cardPower(G, 0, 'opp', G.lanes[0].opp[0]), 5, 'Tidebound: first wave 4+1');
  playCard(G, 'opp', G.opp.hand[0].uid, 1);
  eq(cardPower(G, 1, 'opp', G.lanes[1].opp[0]), 4, 'Tidebound: second wave plain (surge idle)');

  // Anselm: his first Bloom card each round anchors, others do not.
  const G2 = createMatch({ oppIndex: 1, seed: 5 });
  G2.lanes[0].opp = [inst('fern-alchemist'), inst('seedling-scribe'), inst('harbour-siren')];
  finishRound(G2);
  eq(G2.lanes[0].opp.length, 1, 'Rooted Patience keeps exactly one bloom card');
  eq(G2.lanes[0].opp[0].defId, 'fern-alchemist', 'the rooted card is the first bloom one');
  finishRound(G2);
  eq(G2.lanes[0].opp.length, 0, 'rooted card leaves after its second round');

  // Vesper: Comet Surge +3 while behind.
  const G3 = createMatch({ oppIndex: 2, seed: 6 });
  G3.lanes[0].opp = [inst('falling-star')];            // comet surge 2
  G3.lanes[0].player = [inst('meteor-ledger')];        // 6, so lane behind
  // counter: comet boils wave — no wave here; surge only.
  eq(cardPower(G3, 0, 'opp', G3.lanes[0].opp[0]), 5, 'Starfall Edict surge 2+3');
  const G4 = createMatch({ oppIndex: 0, seed: 6 });
  G4.lanes[0].opp = [inst('falling-star')];
  G4.lanes[0].player = [inst('meteor-ledger')];
  eq(cardPower(G4, 0, 'opp', G4.lanes[0].opp[0]), 4, 'plain surge 2+2 for other keepers');
}

/* ---- relics ---- */
{
  const G = createMatch({ seed: 7, relics: ['brass-inkwell', 'wardstone'] });
  eq(G.player.ink, 4, 'Brass Inkwell: 4 ink round one');
  eq(G.player.shield, 2, 'Wardstone: 2 shield at start');
  G.player.life = 20;
  const G2 = createMatch({ seed: 7, relics: ['wardstone', 'second-wind-flask', 'surveyors-satchel'] });
  G2.player.life = 20;
  const handBefore = G2.player.hand.length;
  finishRound(G2);
  eq(G2.player.shield, 4, 'Wardstone: +2 shield next round');
  eq(G2.player.life, 22, 'Second Wind Flask: +2 life');
  eq(G2.player.hand.length, handBefore + 3, 'Surveyor Satchel: draw 3');

  // Triad Seal: 5 bonus damage.
  const G3 = createMatch({ seed: 8, relics: ['triad-seal'] });
  const lifeBefore = G3.opp.life;
  const combo = applyLaneCombos(G3, [{ result: 'win' }, { result: 'win' }, { result: 'tie' }]);
  eq(combo.bonus, 5, 'Triad Seal bonus is 5');
  eq(G3.opp.life, lifeBefore - 5, 'Triad Seal damage lands');
  const G4 = createMatch({ seed: 8 });
  eq(applyLaneCombos(G4, [{ result: 'win' }, { result: 'win' }, { result: 'tie' }]).bonus, 3, 'plain Triad is 3');

  // Wide Chart Table: mulligan draws six.
  const G5 = createMatch({ seed: 9, relics: ['wide-chart-table'] });
  eq(G5.player.hand.length, 5, 'opening hand five');
  ok(mulligan(G5), 'mulligan allowed');
  eq(G5.player.hand.length, 6, 'Wide Chart Table mulligan draws six');
}

/* ---- draft offers ---- */
{
  const rng = mulberry32(99);
  for (let i = 0; i < 200; i++) {
    const cards = draftChoicesFor(i % 2, rng);
    eq(cards.length, 3, 'draft offers three charts');
    eq(new Set(cards.map(id => CARDS[id].suit)).size, 3, 'draft suits all differ');
    const relics = relicChoicesFor(['wardstone'], rng);
    eq(relics.length, 3, 'draft offers three relics');
    ok(!relics.includes('wardstone'), 'owned relic never re-offered');
  }
  const campaign = { bonusCards: [], relics: [] };
  ok(applyDraftPick(campaign, 'petal-storm'), 'draft pick banks');
  ok(applyRelicPick(campaign, 'wardstone'), 'relic pick banks');
  eq(applyRelicPick(campaign, 'nonsense'), null, 'bogus relic rejected');
}

/* ---- deck sampling ---- */
{
  const rng = mulberry32(1234);
  for (let i = 0; i < 50; i++) {
    const G = createMatch({ seed: i });
    const all = [...G.player.deck, ...G.player.hand];
    eq(all.length, 24, 'deck is 24 of the 32');
    for (const suit of ['comet', 'gear', 'bloom', 'wave']) {
      eq(all.filter(c => CARDS[c.defId].suit === suit).length, 6, `six ${suit} sampled`);
    }
  }
  void rng;
}

/* ---- auto-play simulation ---- */
function simulate({ difficulty, oppIndex, relics = [], bonusCards = [], seed, randomChallenger = false }) {
  const G = createMatch({ difficulty, oppIndex, relics, bonusCards, seed });
  const rng = mulberry32(seed ^ 0x9e3779b9);
  for (let round = 0; round < 80; round++) {
    if (randomChallenger) {
      // Random legal plays: the floor a careless human sets.
      for (let guard = 0; guard < 8; guard++) {
        const affordable = G.player.hand.filter(c => CARDS[c.defId].cost <= G.player.ink);
        if (!affordable.length) break;
        const card = affordable[Math.floor(rng() * affordable.length)];
        const lane = Math.floor(rng() * 3);
        if (!playCard(G, 'player', card.uid, lane)) break;
      }
    } else {
      for (const move of planChallengerTurn(G)) playCard(G, 'player', move.uid, move.lane);
    }
    G.phase = 'ai';
    for (const move of planKeeperTurn(G)) playCard(G, 'opp', move.uid, move.lane);
    const results = [0, 1, 2].map(i => resolveLane(G, i));
    applyLaneCombos(G, results);
    const end = finishRound(G);
    if (end) return { end, rounds: G.round };
  }
  return { end: 'timeout', rounds: G.round };
}

const scenarios = [
  { label: 'apprentice vs Mira', difficulty: 'apprentice', oppIndex: 0 },
  { label: 'cartographer vs Mira', difficulty: 'cartographer', oppIndex: 0 },
  { label: 'cartographer vs Anselm', difficulty: 'cartographer', oppIndex: 1 },
  { label: 'cartographer vs Vesper', difficulty: 'cartographer', oppIndex: 2 },
  { label: 'grand vs Vesper', difficulty: 'grand', oppIndex: 2 },
  { label: 'cartographer vs Vesper + 2 relics + 2 drafts', difficulty: 'cartographer', oppIndex: 2,
    relics: ['counter-compass', 'triad-seal'], bonusCards: ['petal-storm', 'orrery-knight'] },
  { label: 'random challenger vs Mira (cartographer)', difficulty: 'cartographer', oppIndex: 0, randomChallenger: true },
];
const GAMES = 160;
for (const sc of scenarios) {
  let wins = 0, timeouts = 0, rounds = 0;
  for (let i = 0; i < GAMES; i++) {
    const r = simulate({ ...sc, seed: 100000 + i * 7919 });
    if (r.end === 'win') wins++;
    if (r.end === 'timeout') timeouts++;
    rounds += r.rounds;
  }
  const rate = Math.round((wins / GAMES) * 100);
  console.log(`${sc.label}: challenger wins ${wins}/${GAMES} (${rate}%), avg ${(rounds / GAMES).toFixed(1)} rounds, timeouts ${timeouts}`);
  eq(timeouts, 0, `${sc.label}: every duel terminates`);
  ok(rate > 0 && rate < 100, `${sc.label}: win rate sane (${rate}%)`);
}

console.log(`\n${checks} checks, ${failures} failures`);
if (failures > 0) process.exit(1);
console.log('ALL TESTS PASS');

// Headless tests for The Cartographer's Gambit. state.js / ai.js /
// draft.js / relics.js / keepers.js / tides.js are DOM-free, so the
// whole game runs under Node: unit checks for the counter wheel, Sap,
// Echo, Rally, Pierce, Lane Tides, all five keeper signatures and
// relics, then AI-vs-AI auto-play across difficulties and a full
// five-keeper campaign asserting every duel terminates sanely.
// Run: node tests/autoplay.mjs

import { CARDS, CARD_IDS, COUNTERS, cardArtScene, makeInstance } from '../game/src/cards.js';
import {
  applyLaneCombos, cardBonuses, cardPower, createMatch, finishRound,
  lanePower, mulligan, mulberry32, playCard, resolveLane,
} from '../game/src/state.js';
import { planChallengerTurn, planKeeperTurn } from '../game/src/ai.js';
import { applyDraftPick, applyRelicPick, draftChoicesFor, relicChoicesFor } from '../game/src/draft.js';
import { RELIC_IDS } from '../game/src/relics.js';
import { KEEPERS, KEEPER_COUNT } from '../game/src/keepers.js';
import { tideBonusFor, tideForRound, tideLabel } from '../game/src/tides.js';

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
eq(CARD_IDS.length, 48, 'catalogue has 48 cards');
for (const suit of ['comet', 'gear', 'bloom', 'wave']) {
  eq(CARD_IDS.filter(id => CARDS[id].suit === suit).length, 12, `${suit} has 12 cards`);
}
eq(CARD_IDS.filter(id => CARDS[id].ability === 'sap').length, 5, 'five Sap cards');
eq(CARD_IDS.filter(id => CARDS[id].ability === 'echo').length, 5, 'five Echo cards');
ok(CARD_IDS.filter(id => CARDS[id].ability === 'rally').length >= 5, 'Rally cards in every suit run');
ok(CARD_IDS.filter(id => CARDS[id].ability === 'pierce').length >= 4, 'Pierce cards in the catalogue');
for (const suit of ['comet', 'gear', 'bloom', 'wave']) {
  ok(CARD_IDS.some(id => CARDS[id].suit === suit && CARDS[id].ability === 'rally'), `${suit} has a Rally card`);
  ok(CARD_IDS.some(id => CARDS[id].suit === suit && CARDS[id].ability === 'pierce'), `${suit} has a Pierce card`);
}
eq(RELIC_IDS.length, 12, 'twelve relics');
eq(KEEPER_COUNT, 5, 'five keepers');
eq(KEEPERS[4].name, 'Grand Cartographer Vesper', 'Vesper is the final keeper');
for (const id of CARD_IDS) {
  const svg = cardArtScene(CARDS[id]);
  ok(svg.startsWith('<svg') && svg.length > 600, `${id} has a real scene (${svg.length} chars)`);
}
const scenes = new Set(CARD_IDS.map(id => cardArtScene(CARDS[id])));
eq(scenes.size, 48, 'every card scene is unique');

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

  // Rook: first Gear card each round gains Ward shield, second does not.
  const GR = createMatch({ oppIndex: 2, seed: 41 });
  GR.opp.hand = [inst('cogwheel-sentry'), inst('brass-compass')];
  GR.opp.ink = 8;
  const rookShieldBefore = GR.opp.shield;
  playCard(GR, 'opp', GR.opp.hand[0].uid, 0); // ward ability +3, Iron Ward +3
  eq(GR.opp.shield, rookShieldBefore + 6, 'Iron Ward stacks with the Ward ability');
  playCard(GR, 'opp', GR.opp.hand[0].uid, 1); // chart, no second ward
  eq(GR.opp.shield, rookShieldBefore + 6, 'Iron Ward fires once per round');

  // Ondine: first Wave card Saps the strongest opposing card in its
  // lane by 1; the mark is named at play time and clears next round.
  const GO = createMatch({ oppIndex: 3, seed: 42 });
  GO.round = 2; // tide: Observatory/gear — no interference in lane 0
  GO.lanes[0].player = [inst('brass-meridian'), inst('cogwheel-sentry')]; // gear 9 and 3
  GO.opp.hand = [inst('harbour-siren'), inst('storm-herald')];
  GO.opp.ink = 8;
  const meteorBefore = cardPower(GO, 0, 'player', GO.lanes[0].player[0]);
  playCard(GO, 'opp', GO.opp.hand[0].uid, 0);
  eq(cardBonuses(GO, 0, 'player', GO.lanes[0].player[0]).signatureSap, 1, 'Undertow Psalm marks the strongest');
  eq(cardPower(GO, 0, 'player', GO.lanes[0].player[0]), meteorBefore - 1, 'Undertow Psalm drags it down 1');
  eq(cardBonuses(GO, 0, 'player', GO.lanes[0].player[1]).signatureSap, 0, 'weaker card unmarked');
  playCard(GO, 'opp', GO.opp.hand[0].uid, 0);
  eq(GO.ondineSap.uid, GO.lanes[0].player[0].uid, 'second Wave card does not re-mark');
  finishRound(GO);
  eq(GO.ondineSap, null, 'Undertow mark clears with the round');

  // Vesper: Comet Surge +3 while behind.
  const G3 = createMatch({ oppIndex: 4, seed: 6 });
  G3.lanes[0].opp = [inst('falling-star')];            // comet surge 2
  G3.lanes[0].player = [inst('meteor-ledger')];        // 6, so lane behind
  // counter: comet boils wave — no wave here; surge only.
  eq(cardPower(G3, 0, 'opp', G3.lanes[0].opp[0]), 5, 'Starfall Edict surge 2+3');
  const G4 = createMatch({ oppIndex: 0, seed: 6 });
  G4.lanes[0].opp = [inst('falling-star')];
  G4.lanes[0].player = [inst('meteor-ledger')];
  eq(cardPower(G4, 0, 'opp', G4.lanes[0].opp[0]), 4, 'plain surge 2+2 for other keepers');
}

/* ---- lane tides ---- */
{
  // Deterministic rotation: lane steps east, suit walks the wheel.
  eq(tideForRound(1).lane, 1, 'round 1 tide lane is Highlands');
  eq(tideForRound(1).suit, 'comet', 'round 1 tide favours Comet');
  eq(tideForRound(5).lane, 2, 'round 5 tide lane is Observatory');
  eq(tideForRound(5).suit, 'comet', 'round 5 tide favours Comet again');
  eq(tideForRound(2).suit, 'wave', 'round 2 tide favours Wave');
  eq(tideLabel(5), 'TIDE · Comet +1', 'tide chip label');
  const G = createMatch({ seed: 51 });
  G.round = 5;
  G.lanes[2].player = [inst('dawn-lance')];       // comet pierce 4
  G.lanes[2].opp = [inst('falling-star')];        // comet surge 2
  G.lanes[0].player = [inst('omen-kite')];        // comet, wrong lane
  eq(cardBonuses(G, 2, 'player', G.lanes[2].player[0]).tide, 1, 'tide +1 in the favoured lane');
  eq(cardBonuses(G, 2, 'opp', G.lanes[2].opp[0]).tide, 1, 'tide lifts the keeper too');
  eq(cardBonuses(G, 0, 'player', G.lanes[0].player[0]).tide, 0, 'no tide outside the favoured lane');
  eq(tideBonusFor(G, 2, 'player', CARDS['harbour-siren']), 0, 'no tide for the wrong suit');
  // Tideglass: +2 for the challenger only.
  const G2 = createMatch({ seed: 51, relics: ['tideglass'] });
  G2.round = 5;
  G2.lanes[2].player = [inst('dawn-lance')];
  G2.lanes[2].opp = [inst('falling-star')];
  eq(cardBonuses(G2, 2, 'player', G2.lanes[2].player[0]).tide, 2, 'Tideglass makes the tide +2');
  eq(cardBonuses(G2, 2, 'opp', G2.lanes[2].opp[0]).tide, 1, 'Tideglass does not lift the keeper');
}

/* ---- rally + pierce ---- */
{
  const G = createMatch({ seed: 52 });
  G.round = 2; // tide Observatory/Wave — lane 0 stays clean
  G.lanes[0].player = [inst('tide-drummer'), inst('coral-dread')]; // rally 1 + anchor 6
  eq(cardBonuses(G, 0, 'player', G.lanes[0].player[1]).rally, 1, 'Rally lifts the lane-mate +1');
  eq(cardBonuses(G, 0, 'player', G.lanes[0].player[0]).rally, 0, 'Rally never lifts itself');
  eq(cardPower(G, 0, 'player', G.lanes[0].player[1]), 6 + 1 + 1, 'rally + resonance stack on power');
  G.lanes[0].player.push(inst('briar-banner'));    // second banner, bloom
  eq(cardBonuses(G, 0, 'player', G.lanes[0].player[1]).rally, 2, 'two banners stack');
  eq(cardBonuses(G, 0, 'player', G.lanes[0].player[0]).rally, 1, 'banners lift each other');
  // Rally Banner relic: +2 per banner for the challenger.
  const G2 = createMatch({ seed: 52, relics: ['rally-banner'] });
  G2.round = 2;
  G2.lanes[0].player = [inst('tide-drummer'), inst('coral-dread')];
  eq(cardBonuses(G2, 0, 'player', G2.lanes[0].player[1]).rally, 2, 'Rally Banner grants +2');

  // Pierce: lane damage ignores shield entirely, shield unspent.
  const G3 = createMatch({ seed: 53 });
  G3.round = 2;
  G3.lanes[0].player = [inst('harpoon-saint')];   // wave pierce 3
  G3.lanes[0].opp = [inst('seedling-scribe')];    // bloom 2; wave does not counter bloom
  G3.opp.shield = 5;
  const oppLife = G3.opp.life;
  const ev = resolveLane(G3, 0);
  eq(ev.pierced, true, 'pierce lane reports pierced');
  eq(ev.damage, 1, 'pierce damage lands in full (3-2)');
  eq(G3.opp.life, oppLife - 1, 'pierce damage reaches life');
  eq(G3.opp.shield, 5, 'pierce leaves shield unspent');
  // Without Pierce the same lane is warded.
  const G4 = createMatch({ seed: 53 });
  G4.round = 2;
  G4.lanes[0].player = [inst('harbour-siren')];   // wave 4, no pierce
  G4.lanes[0].opp = [inst('seedling-scribe')];
  G4.opp.shield = 5;
  const ev4 = resolveLane(G4, 0);
  eq(ev4.absorbed, 2, 'plain damage is warded by shield');
  eq(ev4.damage, 0, 'warded damage does not reach life');
  // Piercing Quill: +1 power on Pierce cards.
  const G5 = createMatch({ seed: 53, relics: ['piercing-quill'] });
  G5.round = 2;
  G5.lanes[0].player = [inst('harpoon-saint')];
  eq(cardBonuses(G5, 0, 'player', G5.lanes[0].player[0]).pierceBonus, 1, 'Piercing Quill +1 power');
  eq(cardPower(G5, 0, 'player', G5.lanes[0].player[0]), 4, 'quill power lands (3+1)');
  // Aegis Inkpot: +3 shield at duel start.
  const G6 = createMatch({ seed: 53, relics: ['aegis-inkpot'] });
  eq(G6.player.shield, 3, 'Aegis Inkpot: 3 shield at start');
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
    const cards = draftChoicesFor(i % 4, rng);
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
    eq(all.length, 36, 'deck is 36 of the 48');
    for (const suit of ['comet', 'gear', 'bloom', 'wave']) {
      eq(all.filter(c => CARDS[c.defId].suit === suit).length, 9, `nine ${suit} sampled`);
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
  { label: 'cartographer vs Rook', difficulty: 'cartographer', oppIndex: 2 },
  { label: 'cartographer vs Ondine', difficulty: 'cartographer', oppIndex: 3 },
  { label: 'cartographer vs Vesper', difficulty: 'cartographer', oppIndex: 4 },
  { label: 'grand vs Vesper', difficulty: 'grand', oppIndex: 4 },
  { label: 'cartographer vs Vesper + 4 relics + 4 drafts', difficulty: 'cartographer', oppIndex: 4,
    relics: ['rally-banner', 'triad-seal', 'tideglass', 'piercing-quill'],
    bonusCards: ['petal-storm', 'orrery-knight', 'canopy-herald', 'reef-herald'] },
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

/* ---- full five-keeper campaign ---- */
{
  // Walk the whole ladder the way boot.js does: beat a keeper, draft
  // a chart and a relic, face the next — every duel must terminate
  // and the campaign must end bound or beaten, never stuck.
  let bound = 0, beaten = 0;
  for (let run = 0; run < 24; run++) {
    const campaign = { bonusCards: [], relics: [] };
    const rng = mulberry32(555000 + run * 131);
    let charts = 0;
    for (let k = 0; k < KEEPER_COUNT; k++) {
      const r = simulate({
        difficulty: 'cartographer', oppIndex: k,
        relics: campaign.relics, bonusCards: campaign.bonusCards,
        seed: 900000 + run * 10007 + k * 7919,
      });
      ok(r.end === 'win' || r.end === 'loss', `campaign ${run} keeper ${k} duel terminates (${r.end})`);
      if (r.end !== 'win') break;
      charts++;
      if (k < KEEPER_COUNT - 1) {
        applyDraftPick(campaign, draftChoicesFor(k, rng)[0]);
        applyRelicPick(campaign, relicChoicesFor(campaign.relics, rng)[0]);
      }
    }
    eq(campaign.bonusCards.length, Math.min(charts, KEEPER_COUNT - 1), `campaign ${run} drafts banked`);
    eq(new Set(campaign.relics).size, campaign.relics.length, `campaign ${run} relics never repeat`);
    if (charts === KEEPER_COUNT) bound++; else beaten++;
  }
  console.log(`campaigns: atlas bound ${bound}/24, beaten on the ladder ${beaten}/24`);
  ok(bound + beaten === 24, 'every campaign reaches an ending');
}

console.log(`\n${checks} checks, ${failures} failures`);
if (failures > 0) process.exit(1);
console.log('ALL TESTS PASS');

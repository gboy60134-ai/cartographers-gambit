// Match state and rules for The Cartographer's Gambit.
// Pure logic — no DOM — so the same module drives the browser game
// and the headless auto-play test under Node.

import { CARDS, COUNTERS, COUNTER_VERBS, buildDeck, makeInstance } from './cards.js';
import { hasRelic } from './relics.js';
import { KEEPERS, keeperLifeBonus } from './keepers.js';
import { tideBonusFor, tideLogLine } from './tides.js';

/** The five keepers, re-exported so older callers keep one import. */
export const OPPONENTS = KEEPERS;

export const LANES = [
  { id: 'harbour',     name: 'Harbour',     suit: 'wave',  motto: 'Where every chart begins' },
  { id: 'highlands',   name: 'Highlands',   suit: 'bloom', motto: 'The green spine of the map' },
  { id: 'observatory', name: 'Observatory', suit: 'comet', motto: 'Where the stars are filed' },
];

export const DIFFICULTIES = {
  apprentice:   { label: 'Apprentice',        oppLife: 20, playerLife: 24, ai: 'casual',
                  blurb: 'The keepers go gently. Learn the lanes, the ink, the resonance.' },
  cartographer: { label: 'Cartographer',      oppLife: 24, playerLife: 24, ai: 'sharp',
                  blurb: 'An even duel, ink for ink. The keepers play to win their charts.' },
  grand:        { label: 'Grand Cartographer', oppLife: 28, playerLife: 24, ai: 'ruthless',
                  blurb: 'The keepers hold deeper life and waste nothing. For master hands.' },
};


export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleInPlace(deck, rng) {
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function newSide(life, rng, bonusDefIds = []) {
  // Drafted charts join the sampled 36, so a campaign deck grows
  // by one card for every keeper already beaten.
  const deck = buildDeck(rng);
  for (const defId of bonusDefIds) {
    if (CARDS[defId]) deck.push(makeInstance(defId));
  }
  return {
    life, maxLife: life, shield: 0,
    ink: 3, inkMax: 3,
    hand: [], deck: shuffleInPlace(deck, rng), discard: [],
  };
}

export function createMatch({ difficulty = 'cartographer', oppIndex = 0, chartsWon = 0, bonusCards = [], relics = [], seed = (Math.random() * 2 ** 31) | 0 } = {}) {
  const diff = DIFFICULTIES[difficulty];
  const rng = mulberry32(seed);
  const G = {
    screen: 'table', difficulty, oppIndex, chartsWon, seed,
    opponent: OPPONENTS[Math.max(0, Math.min(OPPONENTS.length - 1, oppIndex))],
    round: 1, phase: 'play', // play | ai | resolve | over
    player: newSide(diff.playerLife, rng, bonusCards),
    // Later keepers hold deeper life: the ladder itself is the ramp,
    // and the relics drafted on the way up are how you climb it.
    opp: newSide(diff.oppLife + keeperLifeBonus(oppIndex), rng),
    bonusCards: [...bonusCards],
    relics: [...relics],
    mulliganUsed: false,
    signatureUsedThisRound: false, // each keeper's signature, once per round
    ondineSap: null, // {lane, uid} Sister Ondine's Undertow Psalm target
    lanes: LANES.map(l => ({ ...l, player: [], opp: [] })),
    log: [], selected: null, banner: null,
    stats: { dealt: 0, taken: 0, played: 0, lanesWon: 0, lanesLost: 0, healed: 0, triads: 0, pairs: 0, counters: 0 },
    rng,
  };
  // Relics that bend the opening position do so before the first draw.
  if (hasRelic(G, 'brass-inkwell')) { G.player.ink += 1; G.player.inkMax += 1; }
  if (hasRelic(G, 'wardstone')) G.player.shield += 2;
  if (hasRelic(G, 'aegis-inkpot')) G.player.shield += 3;
  drawCards(G, 'player', 5);
  drawCards(G, 'opp', 5);
  pushLog(G, `<b>${G.opponent.name}</b> takes the far side of the table.`, '');
  pushLog(G, `Signature — <b>${G.opponent.signature.name}</b>: ${G.opponent.signature.text}`, 'bad');
  pushLog(G, tideLogLine(1), '');
  pushLog(G, `Round 1 — you hold <b>${G.player.ink} ink</b>. Play cards into the three lanes.`, '');
  return G;
}

export function pushLog(G, html, kind = '') {
  G.log.push({ html, kind });
  if (G.log.length > 40) G.log.splice(0, G.log.length - 40);
}

export function drawCards(G, side, n) {
  const S = G[side];
  let drawn = 0;
  for (let i = 0; i < n; i++) {
    if (S.hand.length >= 8) break;
    if (S.deck.length === 0) {
      if (S.discard.length === 0) break;
      S.deck = S.discard.splice(0);
      for (let k = S.deck.length - 1; k > 0; k--) {
        const j = Math.floor(G.rng() * (k + 1));
        [S.deck[k], S.deck[j]] = [S.deck[j], S.deck[k]];
      }
      pushLog(G, side === 'player' ? 'Your discard is reshuffled into the deck.' : 'The keeper reshuffles their discard.', '');
    }
    const card = S.deck.pop();
    card.fresh = true;
    S.hand.push(card);
    drawn++;
  }
  return drawn;
}

/**
 * Every standing bonus on one card, itemised for the UI chips and
 * summed by cardPower — one source of truth, so what the card shows
 * is exactly what the lane reads:
 *  - resonance: +1 (+2 with the Lens) beside a same-suit lane-mate
 *  - counter:   +1 (+2 with the Compass) when the far side of the
 *               lane holds the suit this card's suit beats on the wheel
 *  - echo:      +1 per other allied card anywhere on the table, max +3
 *  - rally:     +1 (+2 with the Rally Banner) per other Rally card
 *               standing in the same lane — banners lift their mates,
 *               never themselves, and two banners lift each other
 *  - tide:      +1 (+2 with the Tideglass) when the Lane Tide favours
 *               this card's suit in this lane this round
 *  - pierce:    the card's lane damage ignores shield; the Piercing
 *               Quill also banks it +1 power (pierceBonus)
 *  - signature: Mira's Tidebound +1, banked on the instance at play
 *               time; Ondine's Undertow Psalm −1 on her chosen target
 * Surge and Sap are conditional on the whole lane, so cardPower adds
 * those separately; `sapped` here only reports the −2 is landing.
 */
export function cardBonuses(G, laneIdx, side, inst, { withSap = true } = {}) {
  const def = CARDS[inst.defId];
  const foe = side === 'player' ? 'opp' : 'player';
  const mates = G.lanes[laneIdx][side];
  const foes = G.lanes[laneIdx][foe];
  const resonance = mates.filter(m => CARDS[m.defId].suit === def.suit).length >= 2
    ? (side === 'player' && hasRelic(G, 'cartographers-lens') ? 2 : 1) : 0;
  const counter = foes.some(m => CARDS[m.defId].suit === COUNTERS[def.suit])
    ? (side === 'player' && hasRelic(G, 'counter-compass') ? 2 : 1) : 0;
  const alliesInPlay = G.lanes.reduce((n, lane) => n + lane[side].length, 0);
  const echo = def.ability === 'echo' ? Math.min(3, Math.max(0, alliesInPlay - 1)) : 0;
  const rallyPerBanner = side === 'player' && hasRelic(G, 'rally-banner') ? 2 : 1;
  const rally = mates.filter(m => m !== inst && CARDS[m.defId].ability === 'rally').length * rallyPerBanner;
  const tide = tideBonusFor(G, laneIdx, side, def);
  const pierce = def.ability === 'pierce';
  const pierceBonus = pierce && side === 'player' && hasRelic(G, 'piercing-quill') ? 1 : 0;
  const signature = inst.sigBonus || 0;
  const signatureSap = withSap && side === 'player' && G.ondineSap &&
    G.ondineSap.lane === laneIdx && G.ondineSap.uid === inst.uid ? 1 : 0;
  const sapped = withSap && isSapTarget(G, laneIdx, side, inst);
  return { resonance, counter, echo, rally, tide, pierce, pierceBonus, signature, signatureSap, sapped };
}

/**
 * Sap: while a Sap card stands in a lane, the strongest card across
 * from it loses 2 power. "Strongest" is read before Sap itself (and
 * before Surge) so the target never flickers; ties break to the
 * earliest-played card. Multiple Saps do not stack.
 */
export function isSapTarget(G, laneIdx, side, inst) {
  const foe = side === 'player' ? 'opp' : 'player';
  if (!G.lanes[laneIdx][foe].some(m => CARDS[m.defId].ability === 'sap')) return false;
  let strongest = null, best = -Infinity;
  for (const m of G.lanes[laneIdx][side]) {
    const p = cardPower(G, laneIdx, side, m, { withSurge: false, withSap: false });
    if (p > best) { best = p; strongest = m; }
  }
  return strongest === inst;
}

/** Surge size: Vesper's Starfall Edict makes his Comet Surge +3. */
export function surgeAmount(G, side, def) {
  return side === 'opp' && G.oppIndex === OPPONENTS.length - 1 && def.suit === 'comet' ? 3 : 2;
}

/** True when a Pierce card stands on this side of the lane. */
export function laneHasPierce(G, laneIdx, side) {
  return G.lanes[laneIdx][side].some(m => CARDS[m.defId].ability === 'pierce');
}

/** Power of one card in context: base + standing bonuses − Sap + Surge. */
export function cardPower(G, laneIdx, side, inst, { withSurge = true, withSap = true } = {}) {
  const def = CARDS[inst.defId];
  const b = cardBonuses(G, laneIdx, side, inst, { withSap });
  let p = def.power + b.resonance + b.counter + b.echo + b.rally + b.tide + b.pierceBonus + b.signature;
  if (withSap && b.sapped) p -= 2;
  if (withSap) p -= b.signatureSap;
  if (withSurge && def.ability === 'surge') {
    const mine = lanePower(G, laneIdx, side, { withSurge: false });
    const theirs = lanePower(G, laneIdx, side === 'player' ? 'opp' : 'player', { withSurge: false });
    if (mine < theirs) p += surgeAmount(G, side, def);
  }
  return Math.max(0, p);
}

/** True when this card is currently cashing the counter wheel. */
export function counterActive(G, laneIdx, side, inst) {
  return cardBonuses(G, laneIdx, side, inst).counter > 0;
}

export function lanePower(G, laneIdx, side, opts) {
  return G.lanes[laneIdx][side].reduce((sum, inst) => sum + cardPower(G, laneIdx, side, inst, opts), 0);
}

export function laneHasResonance(G, laneIdx, side) {
  const suits = G.lanes[laneIdx][side].map(m => CARDS[m.defId].suit);
  return suits.some(s => suits.filter(x => x === s).length >= 2);
}

export function canAfford(G, side, inst) {
  return CARDS[inst.defId].cost <= G[side].ink;
}

/** Play a card from hand into a lane. Returns event list for sound/log/floaters. */
export function playCard(G, side, uid, laneIdx) {
  const S = G[side];
  const idx = S.hand.findIndex(c => c.uid === uid);
  if (idx < 0) return null;
  const inst = S.hand[idx];
  const def = CARDS[inst.defId];
  if (def.cost > S.ink) return null;
  if (G.lanes[laneIdx][side].length >= 4) return null;
  S.hand.splice(idx, 1);
  S.ink -= def.cost;
  inst.fresh = true;
  inst.anchored = false;
  // Mira's Tidebound: her first Wave card each round banks +1 power.
  // Recomputed on every real play, so AI planning clones (which share
  // instances) can never leak a phantom bonus into the true game.
  inst.sigBonus = 0;
  if (side === 'opp' && G.oppIndex === 0 && def.suit === 'wave' && !G.signatureUsedThisRound) {
    inst.sigBonus = 1;
    G.signatureUsedThisRound = true;
  }
  // Captain Rook's Iron Ward: his first Gear card each round raises
  // the same +3 shield a Ward card grants, on top of its own ability.
  let rookWard = false;
  if (side === 'opp' && G.oppIndex === 2 && def.suit === 'gear' && !G.signatureUsedThisRound) {
    G.signatureUsedThisRound = true;
    rookWard = true;
  }
  G.lanes[laneIdx][side].push(inst);
  // Sister Ondine's Undertow Psalm: her first Wave card each round
  // drags the strongest opposing card already in its lane down by 1.
  // The target is named at play time and keeps the mark all round.
  let ondineTarget = null;
  if (side === 'opp' && G.oppIndex === 3 && def.suit === 'wave' && !G.signatureUsedThisRound) {
    G.signatureUsedThisRound = true;
    let best = -Infinity;
    for (const m of G.lanes[laneIdx].player) {
      const p = cardPower(G, laneIdx, 'player', m, { withSurge: false, withSap: false });
      if (p > best) { best = p; ondineTarget = m; }
    }
    G.ondineSap = ondineTarget ? { lane: laneIdx, uid: ondineTarget.uid } : null;
  }
  const who = side === 'player' ? 'You play' : `${G.opponent.shortName || G.opponent.name.split(' ')[0]} plays`;
  pushLog(G, `${who} <b>${def.name}</b> (${def.power}) into the ${G.lanes[laneIdx].name}.`, side === 'player' ? 'good' : 'bad');
  const events = [{ type: 'play', side, lane: laneIdx, def }];
  if (inst.sigBonus > 0) {
    pushLog(G, `<b>Tidebound</b> — Mira's first Wave chart rides the swell: <b>+1 power</b>.`, 'bad');
    events.push({ type: 'signature', side, name: 'Tidebound' });
  }
  if (rookWard) {
    S.shield += 3;
    pushLog(G, `<b>Iron Ward</b> — Rook's first Gear chart raises his ward: <span class="heal">+3 shield</span>.`, 'bad');
    events.push({ type: 'signature', side, name: 'Iron Ward' });
    events.push({ type: 'shield', side, amount: 3 });
  }
  if (ondineTarget) {
    pushLog(G, `<b>Undertow Psalm</b> — Ondine drags <b>${CARDS[ondineTarget.defId].name}</b> down: <b>−1 power</b>.`, 'bad');
    events.push({ type: 'signature', side, name: 'Undertow Psalm' });
  }
  if (side === 'opp' && G.oppIndex === OPPONENTS.length - 1 && def.suit === 'comet' && def.ability === 'surge') {
    pushLog(G, `<b>Starfall Edict</b> — Vesper's Comet Surge will strike for <b>+3</b>.`, 'bad');
    events.push({ type: 'signature', side, name: 'Starfall Edict' });
  }
  if (def.ability === 'rally') {
    pushLog(G, `<b>Rally</b> — ${def.name} lifts every other ally in the ${G.lanes[laneIdx].name}: <b>+${side === 'player' && hasRelic(G, 'rally-banner') ? 2 : 1} power</b>.`, side === 'player' ? 'good' : 'bad');
    events.push({ type: 'rally', side, lane: laneIdx });
  }
  if (def.ability === 'pierce') {
    pushLog(G, `<b>Pierce</b> — ${def.name} will drive this lane's damage <b>through shield</b>.`, side === 'player' ? 'good' : 'bad');
    events.push({ type: 'pierce', side, lane: laneIdx });
  }
  const bonuses = cardBonuses(G, laneIdx, side, inst);
  if (bonuses.counter > 0) {
    if (side === 'player') G.stats.counters++;
    pushLog(G, `Counter — ${def.suit} ${COUNTER_VERBS[def.suit]} ${COUNTERS[def.suit]}: <b>+${bonuses.counter} power</b>.`, side === 'player' ? 'good' : 'bad');
    events.push({ type: 'counter', side, lane: laneIdx, amount: bonuses.counter });
  }
  if (bonuses.tide > 0) {
    pushLog(G, `<b>Lane Tide</b> — the ${G.lanes[laneIdx].name} favours ${def.suit}: <b>+${bonuses.tide} power</b>.`, side === 'player' ? 'good' : 'bad');
    events.push({ type: 'tide', side, lane: laneIdx, amount: bonuses.tide });
  }
  if (def.ability === 'sap') {
    pushLog(G, `<b>Sap</b> — the strongest chart across the ${G.lanes[laneIdx].name} wilts: <b>−2 power</b>.`, side === 'player' ? 'good' : 'bad');
    events.push({ type: 'sap', side, lane: laneIdx });
  }
  if (def.ability === 'ward') {
    S.shield += 3;
    pushLog(G, `${side === 'player' ? 'Your' : 'Their'} ward rises: <span class="heal">+3 shield</span>.`, '');
    events.push({ type: 'shield', side, amount: 3 });
  } else if (def.ability === 'siphon') {
    const healed = Math.min(2, S.maxLife - S.life);
    S.life += healed;
    if (side === 'player') G.stats.healed += healed;
    if (healed > 0) pushLog(G, `${def.name} siphons <span class="heal">${healed} life</span> back.`, '');
    events.push({ type: 'heal', side, amount: healed });
  } else if (def.ability === 'chart') {
    drawCards(G, side, 1);
    events.push({ type: 'draw', side });
  }
  if (side === 'player') G.stats.played++;
  return events;
}

function dealDamage(G, side, amount, { pierce = false } = {}) {
  const S = G[side];
  // Pierce drives the lane's whole difference past the ward: shield
  // is neither spent nor counted, the damage simply lands.
  const absorbed = pierce ? 0 : Math.min(S.shield, amount);
  S.shield -= absorbed;
  const through = amount - absorbed;
  S.life -= through;
  return { absorbed, through, pierced: pierce && amount > 0 };
}

/** Resolve one lane; returns an event describing damage, or null for a tie/empty. */
export function resolveLane(G, laneIdx) {
  const mine = lanePower(G, laneIdx, 'player');
  const theirs = lanePower(G, laneIdx, 'opp');
  const lane = G.lanes[laneIdx];
  if (mine === theirs) {
    if (mine > 0) pushLog(G, `${lane.name} is tied ${mine}–${theirs}. The chart stays blank.`, '');
    return { lane: laneIdx, result: 'tie', mine, theirs };
  }
  if (mine > theirs) {
    const dmg = mine - theirs;
    const pierce = laneHasPierce(G, laneIdx, 'player');
    const { absorbed, through, pierced } = dealDamage(G, 'opp', dmg, { pierce });
    G.stats.dealt += through; G.stats.lanesWon++;
    pushLog(G, `You take the ${lane.name} ${mine}–${theirs}: <span class="dmg">${through} damage</span>${pierced ? ' (<b>Pierce</b> — through shield)' : absorbed ? ` (${absorbed} warded)` : ''}.`, 'good');
    return { lane: laneIdx, result: 'win', mine, theirs, damage: through, absorbed, pierced, target: 'opp' };
  }
  const dmg = theirs - mine;
  const pierce = laneHasPierce(G, laneIdx, 'opp');
  const { absorbed, through, pierced } = dealDamage(G, 'player', dmg, { pierce });
  G.stats.taken += through; G.stats.lanesLost++;
  pushLog(G, `${G.opponent.shortName || G.opponent.name.split(' ')[0]} takes the ${lane.name} ${theirs}–${mine}: <span class="dmg">${through} damage</span>${pierced ? ' (<b>Pierce</b> — through shield)' : absorbed ? ` (${absorbed} warded)` : ''}.`, 'bad');
  return { lane: laneIdx, result: 'lose', mine, theirs, damage: through, absorbed, pierced, target: 'player' };
}

/**
 * Lane combos, read once every lane has resolved for the round.
 * A Triad is an unbeaten sweep — win at least two lanes and lose
 * none (taking all three outright is the purest form) — worth a flat
 * 3 bonus damage on top of the lane differences. Winning exactly
 * two while dropping the third is a Charted Pair, paid in card
 * advantage instead. Returns a combo event for the banner/floater
 * layer, or null when neither pattern lands.
 */
export function applyLaneCombos(G, laneResults) {
  const wins = laneResults.filter(r => r && r.result === 'win').length;
  const losses = laneResults.filter(r => r && r.result === 'lose').length;
  if (wins >= 2 && losses === 0) {
    const bonus = 3 + (hasRelic(G, 'triad-seal') ? 2 : 0);
    const { absorbed, through } = dealDamage(G, 'opp', bonus);
    G.stats.dealt += through;
    G.stats.triads++;
    pushLog(G, `<b>Triad!</b> ${wins === 3 ? 'All three lanes are yours' : 'Two lanes won, none lost'} — <span class="dmg">${through} bonus damage</span>${hasRelic(G, 'triad-seal') ? ' (Triad Seal +2)' : ''}${absorbed ? ` (${absorbed} warded)` : ''}.`, 'good');
    return { type: 'triad', damage: through, bonus, absorbed, target: 'opp' };
  }
  if (wins === 2) {
    const drawn = drawCards(G, 'player', 1);
    G.stats.pairs++;
    pushLog(G, `<b>Charted Pair</b> — two lanes claimed, so you draw ${drawn === 1 ? 'a card' : 'nothing (hand full)'}.`, 'good');
    return { type: 'pair', drawn };
  }
  return null;
}

/**
 * The one free redraw: before anything is played in round one, the
 * challenger may send the whole opening hand back and draw five
 * fresh charts. Once per duel, never after a card hits a lane.
 */
export function canMulligan(G) {
  return Boolean(G) && G.phase === 'play' && G.round === 1 &&
    !G.mulliganUsed && G.stats.played === 0;
}

export function mulligan(G) {
  if (!canMulligan(G)) return false;
  const sentBack = G.player.hand.splice(0);
  G.player.deck.push(...sentBack);
  shuffleInPlace(G.player.deck, G.rng);
  G.mulliganUsed = true;
  G.selected = null;
  // The Wide Chart Table relic deals one extra chart off the mulligan.
  drawCards(G, 'player', sentBack.length + (hasRelic(G, 'wide-chart-table') ? 1 : 0));
  pushLog(G, `You mulligan — ${sentBack.length} charts go back, ${G.player.hand.length} fresh ones come up${hasRelic(G, 'wide-chart-table') ? ' (Wide Chart Table +1)' : ''}.`, '');
  return true;
}

/**
 * After all lanes resolve: discard spent cards (Anchor cards hold
 * once — and so do Anselm's Bloom cards, Rooted Patience), then
 * advance the round and pay the start-of-round relics.
 */
export function finishRound(G) {
  let anselmRooted = 0;
  for (const lane of G.lanes) {
    for (const side of ['player', 'opp']) {
      const staying = [];
      for (const inst of lane[side]) {
        const def = CARDS[inst.defId];
        // Rooted Patience roots one Bloom chart a round — the first
        // that would otherwise leave — on top of natural Anchors.
        const rootedByAnselm = side === 'opp' && G.oppIndex === 1 && def.suit === 'bloom' &&
          def.ability !== 'anchor' && anselmRooted === 0;
        if ((def.ability === 'anchor' || rootedByAnselm) && !inst.anchored) {
          inst.anchored = true;
          if (rootedByAnselm) anselmRooted++;
          staying.push(inst);
        } else {
          inst.anchored = false;
          inst.sigBonus = 0;
          G[side].discard.push(inst);
        }
      }
      lane[side] = staying;
    }
  }
  if (anselmRooted > 0) {
    pushLog(G, '<b>Rooted Patience</b> — Anselm\'s Bloom chart roots in place for another round.', 'bad');
  }
  const end = checkEnd(G);
  if (end) return end;
  G.round++;
  G.signatureUsedThisRound = false;
  G.ondineSap = null;
  for (const side of ['player', 'opp']) {
    const S = G[side];
    S.inkMax = Math.min(8, S.inkMax + 1);
    S.ink = S.inkMax;
    const extraDraw = side === 'player' && hasRelic(G, 'surveyors-satchel') ? 1 : 0;
    drawCards(G, side, 2 + extraDraw);
  }
  if (hasRelic(G, 'wardstone')) {
    G.player.shield += 2;
    pushLog(G, '<b>Wardstone</b> — <span class="heal">+2 shield</span> for the new round.', 'good');
  }
  if (hasRelic(G, 'second-wind-flask') && G.player.life < G.player.maxLife) {
    const healed = Math.min(2, G.player.maxLife - G.player.life);
    G.player.life += healed;
    G.stats.healed += healed;
    pushLog(G, `<b>Second Wind Flask</b> — restore <span class="heal">${healed} life</span>.`, 'good');
  }
  G.phase = 'play';
  G.selected = null;
  pushLog(G, tideLogLine(G.round), '');
  pushLog(G, `Round ${G.round} — ink rises to <b>${G.player.inkMax}</b>. Your move.`, '');
  return null;
}

export function checkEnd(G) {
  if (G.opp.life <= 0 && G.player.life <= 0) {
    // Both charts burn: the challenger with more life left takes it; a dead heat is the gambit's.
    return G.player.life >= G.opp.life ? 'win' : 'loss';
  }
  if (G.opp.life <= 0) return 'win';
  if (G.player.life <= 0) return 'loss';
  return null;
}

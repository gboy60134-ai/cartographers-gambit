// Match state and rules for The Cartographer's Gambit.
// Pure logic — no DOM — so the same module drives the browser game
// and the headless auto-play test under Node.

import { CARDS, buildDeck } from './cards.js';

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

export const OPPONENTS = [
  { name: 'Mira the Harbourmaster', role: 'Keeper of the Harbour Chart', suit: 'wave',
    hue: '#e0654a', deep: '#5e2415', taunt: 'The tide took your chart, love. Come back at low water.',
    intro: 'Mira stamps your blank chart with a coral seal. "Win my harbour, if you can read it."' },
  { name: 'Brother Anselm', role: 'Keeper of the Highland Chart', suit: 'bloom',
    hue: '#2fa8a0', deep: '#0f423e', taunt: 'The high paths are not for hurried feet. Walk them again.',
    intro: 'Anselm unrolls a chart that smells of rain. "The highlands test patience, not power."' },
  { name: 'Grand Cartographer Vesper', role: 'Keeper of the Observatory Chart', suit: 'comet',
    hue: '#7d6bc4', deep: '#2e2654', taunt: 'I filed your defeat between the stars. It is catalogued now.',
    intro: 'Vesper dims the lamps. "Three charts make an atlas. You shall not finish yours."' },
];

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function newSide(life, rng) {
  return {
    life, maxLife: life, shield: 0,
    ink: 3, inkMax: 3,
    hand: [], deck: buildDeck(rng), discard: [],
  };
}

export function createMatch({ difficulty = 'cartographer', oppIndex = 0, chartsWon = 0, seed = (Math.random() * 2 ** 31) | 0 } = {}) {
  const diff = DIFFICULTIES[difficulty];
  const rng = mulberry32(seed);
  const G = {
    screen: 'table', difficulty, oppIndex, chartsWon, seed,
    opponent: OPPONENTS[oppIndex],
    round: 1, phase: 'play', // play | ai | resolve | over
    player: newSide(diff.playerLife, rng),
    opp: newSide(diff.oppLife, rng),
    lanes: LANES.map(l => ({ ...l, player: [], opp: [] })),
    log: [], selected: null, banner: null,
    stats: { dealt: 0, taken: 0, played: 0, lanesWon: 0, lanesLost: 0, healed: 0 },
    rng,
  };
  drawCards(G, 'player', 5);
  drawCards(G, 'opp', 5);
  pushLog(G, `<b>${G.opponent.name}</b> takes the far side of the table.`, '');
  pushLog(G, `Round 1 — you hold <b>3 ink</b>. Play cards into the three lanes.`, '');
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

/** Power of one card in context: base + resonance (+1) + surge (+2 if behind). */
export function cardPower(G, laneIdx, side, inst, { withSurge = true } = {}) {
  const def = CARDS[inst.defId];
  let p = def.power;
  const mates = G.lanes[laneIdx][side];
  if (mates.filter(m => CARDS[m.defId].suit === def.suit).length >= 2) p += 1;
  if (withSurge && def.ability === 'surge') {
    const mine = lanePower(G, laneIdx, side, { withSurge: false });
    const theirs = lanePower(G, laneIdx, side === 'player' ? 'opp' : 'player', { withSurge: false });
    if (mine < theirs) p += 2;
  }
  return p;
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
  G.lanes[laneIdx][side].push(inst);
  const who = side === 'player' ? 'You play' : `${G.opponent.name.split(' ')[0]} plays`;
  pushLog(G, `${who} <b>${def.name}</b> (${def.power}) into the ${G.lanes[laneIdx].name}.`, side === 'player' ? 'good' : 'bad');
  const events = [{ type: 'play', side, lane: laneIdx, def }];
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

function dealDamage(G, side, amount) {
  const S = G[side];
  const absorbed = Math.min(S.shield, amount);
  S.shield -= absorbed;
  const through = amount - absorbed;
  S.life -= through;
  return { absorbed, through };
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
    const { absorbed, through } = dealDamage(G, 'opp', dmg);
    G.stats.dealt += through; G.stats.lanesWon++;
    pushLog(G, `You take the ${lane.name} ${mine}–${theirs}: <span class="dmg">${through} damage</span>${absorbed ? ` (${absorbed} warded)` : ''}.`, 'good');
    return { lane: laneIdx, result: 'win', mine, theirs, damage: through, absorbed, target: 'opp' };
  }
  const dmg = theirs - mine;
  const { absorbed, through } = dealDamage(G, 'player', dmg);
  G.stats.taken += through; G.stats.lanesLost++;
  pushLog(G, `${G.opponent.name.split(' ')[0]} takes the ${lane.name} ${theirs}–${mine}: <span class="dmg">${through} damage</span>${absorbed ? ` (${absorbed} warded)` : ''}.`, 'bad');
  return { lane: laneIdx, result: 'lose', mine, theirs, damage: through, absorbed, target: 'player' };
}

/** After all lanes resolve: discard spent cards (anchors hold once), advance the round. */
export function finishRound(G) {
  for (const lane of G.lanes) {
    for (const side of ['player', 'opp']) {
      const staying = [];
      for (const inst of lane[side]) {
        const def = CARDS[inst.defId];
        if (def.ability === 'anchor' && !inst.anchored) {
          inst.anchored = true;
          staying.push(inst);
        } else {
          inst.anchored = false;
          G[side].discard.push(inst);
        }
      }
      lane[side] = staying;
    }
  }
  const end = checkEnd(G);
  if (end) return end;
  G.round++;
  for (const side of ['player', 'opp']) {
    const S = G[side];
    S.inkMax = Math.min(8, S.inkMax + 1);
    S.ink = S.inkMax;
    drawCards(G, side, 2);
  }
  G.phase = 'play';
  G.selected = null;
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

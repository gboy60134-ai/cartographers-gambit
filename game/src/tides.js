// Lane Tides: the map-room's slow weather. Every round one lane is
// tide-favoured for one suit — cards of that suit standing there gain
// +1 power — and the favour rotates deterministically, lane by lane
// and suit by suit around the counter wheel, so both duelists can
// plan a round ahead. Pure logic, no DOM: the rules, the keeper AI,
// the renderer and the headless tests all read the tide from here.

import { COUNTER_WHEEL, SUITS } from './cards.js';
import { hasRelic } from './relics.js';

/** The three lanes in table order, west to east. */
export const TIDE_LANES = ['Harbour', 'Highlands', 'Observatory'];

/**
 * Which lane and suit the tide favours in a given round (1-based).
 * The favoured lane steps east each round (round % 3) while the
 * favoured suit walks the counter wheel, so the pairing repeats on a
 * twelve-round cycle and never favours the same lane twice running.
 */
export function tideForRound(round) {
  const r = Math.max(1, Math.floor(round) || 1);
  return {
    lane: r % 3,
    suit: COUNTER_WHEEL[(r - 1) % COUNTER_WHEEL.length],
    amount: 1,
  };
}

/** True when this lane is the one the tide is standing in this round. */
export function isTideLane(G, laneIdx) {
  return Boolean(G) && tideForRound(G.round).lane === laneIdx;
}

/** True when a suit is the one the tide favours this round. */
export function isTideSuit(G, suit) {
  return Boolean(G) && tideForRound(G.round).suit === suit;
}

/**
 * The tide bonus one card actually banks: +1 when its suit matches
 * the favoured suit in the favoured lane, +2 for the challenger
 * carrying the Tideglass relic, otherwise nothing. Both duelists ride
 * the same tide — only the relic is one-sided.
 */
export function tideBonusFor(G, laneIdx, side, def) {
  if (!G || !def) return 0;
  const tide = tideForRound(G.round);
  if (!isTideLane(G, laneIdx) || !isTideSuit(G, def.suit)) return 0;
  return side === 'player' && hasRelic(G, 'tideglass') ? 2 : tide.amount;
}

/** Short nameplate text, e.g. "TIDE · Wave +1" for the lane chip. */
export function tideLabel(round) {
  const tide = tideForRound(round);
  return `TIDE · ${SUITS[tide.suit].name} +${tide.amount}`;
}

/** Battle-log line announcing where the tide has turned. */
export function tideLogLine(round) {
  const tide = tideForRound(round);
  return `The tide turns — the <b>${TIDE_LANES[tide.lane]}</b> favours <b>${SUITS[tide.suit].name}</b> charts: <b>+${tide.amount} power</b> there this round.`;
}

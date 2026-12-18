// The between-duels draft. Claiming a chart earns the challenger a
// pick of one card from three, and that card rides in their deck for
// every duel still to come in the campaign. Pure logic, no DOM: the
// boot layer owns the screen, this module owns the offer and the pick.

import { CARD_IDS, CARDS } from './cards.js';

// Later keepers guard stronger charts, so the reward pool deepens
// with each chart claimed: cheap tempo first, finishers last.
const POOL_BY_CHART = [
  CARD_IDS.filter(id => CARDS[id].cost >= 2 && CARDS[id].cost <= 4),
  CARD_IDS.filter(id => CARDS[id].cost >= 4),
];

/**
 * Offer three distinct cards after the given keeper (0-based) falls.
 * The three suits on the table are always different, so the pick is
 * a real choice about which resonance the deck leans into.
 */
export function draftChoicesFor(keeperIndex, rng = Math.random) {
  const pool = POOL_BY_CHART[Math.min(keeperIndex, POOL_BY_CHART.length - 1)];
  const shuffled = [...pool];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  const picks = [];
  const suitsSeen = new Set();
  for (const id of shuffled) {
    if (suitsSeen.has(CARDS[id].suit)) continue;
    suitsSeen.add(CARDS[id].suit);
    picks.push(id);
    if (picks.length === 3) break;
  }
  return picks;
}

/**
 * Bank a drafted card into the campaign. The campaign object is the
 * session state the boot layer carries between duels; its bonusCards
 * list is handed to createMatch so the pick actually shows up in the
 * next deck. Returns the card definition that was banked, or null
 * when the id is not a real chart.
 */
export function applyDraftPick(campaign, defId) {
  if (!CARDS[defId]) return null;
  if (!Array.isArray(campaign.bonusCards)) campaign.bonusCards = [];
  campaign.bonusCards.push(defId);
  return CARDS[defId];
}

/** Human line for the draft screen: what the pick is worth, in words. */
export function draftBlurb(keeperIndex) {
  return keeperIndex === 0
    ? 'Mira’s harbour pays its toll: one of these charts joins your deck for the highlands and beyond.'
    : 'Anselm’s high paths yield a stronger chart. Choose the one your deck will carry to Vesper.';
}

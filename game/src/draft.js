// The between-duels draft. Claiming a chart earns the challenger a
// pick of one card from three AND one relic from three: the card
// rides in their deck and the relic bends every rule it names, both
// for every duel still to come in the campaign. Pure logic, no DOM:
// the boot layer owns the screen, this module owns offer and pick.

import { CARD_IDS, CARDS } from './cards.js';
import { RELICS, RELIC_IDS } from './relics.js';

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

/**
 * Offer three distinct relics the challenger does not already own.
 * Relics never repeat, so the second claim is a fresh choice between
 * the five treasures still in the keepers' vaults.
 */
export function relicChoicesFor(ownedRelics = [], rng = Math.random) {
  const pool = RELIC_IDS.filter(id => !ownedRelics.includes(id));
  const shuffled = [...pool];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled.slice(0, 3);
}

/** Bank a drafted relic into the campaign. Returns it, or null. */
export function applyRelicPick(campaign, relicId) {
  if (!RELICS[relicId]) return null;
  if (!Array.isArray(campaign.relics)) campaign.relics = [];
  if (!campaign.relics.includes(relicId)) campaign.relics.push(relicId);
  return RELICS[relicId];
}

/** Human line for the draft screen: what the pick is worth, in words. */
export function draftBlurb(keeperIndex) {
  return keeperIndex === 0
    ? 'Mira’s harbour pays its toll: one chart for your deck, one relic for the road — both yours for the highlands and beyond.'
    : 'Anselm’s high paths yield a stronger chart and a deeper relic. Choose what your deck carries to Vesper.';
}

// The five chart-keepers of the atlas, in the order a challenger
// meets them. Each guards one chart and fights by one named signature
// passive built from the game's own mechanics — a banked power bonus,
// a rooted card, a ward shield, a sap, a hotter surge — so the ladder
// teaches a new rule at every rung. Pure data plus small lookups, no
// DOM: state.js applies the signatures, render.js chips them under
// each portrait, and the title ladder reads the same roster.

export const KEEPERS = [
  { name: 'Mira the Harbourmaster', shortName: 'Mira', role: 'Keeper of the Harbour Chart',
    chart: 'Harbour', suit: 'wave', hue: '#e0654a', deep: '#5e2415', lifeBonus: 0,
    taunt: 'The tide took your chart, love. Come back at low water.',
    intro: 'Mira stamps your blank chart with a coral seal. "Win my harbour, if you can read it."',
    signature: { name: 'Tidebound', text: 'First Wave card each round +1 power.' } },
  { name: 'Brother Anselm', shortName: 'Anselm', role: 'Keeper of the Highland Chart',
    chart: 'Highland', suit: 'bloom', hue: '#2fa8a0', deep: '#0f423e', lifeBonus: 1,
    taunt: 'The high paths are not for hurried feet. Walk them again.',
    intro: 'Anselm unrolls a chart that smells of rain. "The highlands test patience, not power."',
    signature: { name: 'Rooted Patience', text: 'His first Bloom card each round anchors.' } },
  { name: 'Captain Rook', shortName: 'Rook', role: 'Keeper of the Foundry Chart',
    chart: 'Foundry', suit: 'gear', hue: '#c9a24b', deep: '#5c430f', lifeBonus: 2,
    taunt: 'My foundry melts challengers down for rivets. You will make a fine hinge.',
    intro: 'Rook winds a brass key in his own shoulder. "Every gear I play raises my ward. Break it if you can."',
    signature: { name: 'Iron Ward', text: 'First Gear card each round gains Ward shield (+3).' } },
  { name: 'Sister Ondine', shortName: 'Ondine', role: 'Keeper of the Deepwater Chart',
    chart: 'Deepwater', suit: 'wave', hue: '#3f8fb5', deep: '#173d52', lifeBonus: 3,
    taunt: 'The deep keeps what it is owed, little cartographer. It is owed you.',
    intro: 'Ondine surfaces beside the table, dripping. "My first wave each round drags your strongest chart down."',
    signature: { name: 'Undertow Psalm', text: 'First Wave card each round Saps your strongest card in its lane by 1.' } },
  { name: 'Grand Cartographer Vesper', shortName: 'Vesper', role: 'Keeper of the Observatory Chart',
    chart: 'Observatory', suit: 'comet', hue: '#7d6bc4', deep: '#2e2654', lifeBonus: 4,
    taunt: 'I filed your defeat between the stars. It is catalogued now.',
    intro: 'Vesper dims the lamps. "Five charts make an atlas. You shall not finish yours."',
    signature: { name: 'Starfall Edict', text: 'Comet Surge strikes for +3.' } },
];

/** How many charts bind the atlas — the campaign's full length. */
export const KEEPER_COUNT = KEEPERS.length;

/** The keeper at a ladder rung, clamped so callers never overrun. */
export function keeperAt(oppIndex) {
  return KEEPERS[Math.max(0, Math.min(KEEPER_COUNT - 1, oppIndex))];
}

/** True only for the last keeper, whose fall binds the atlas. */
export function isFinalKeeper(oppIndex) {
  return oppIndex >= KEEPER_COUNT - 1;
}

/** The named signature passive a keeper fights by. */
export function keeperSignature(oppIndex) {
  return keeperAt(oppIndex).signature;
}

/** Extra life this keeper holds over the difficulty's base — the ladder ramp. */
export function keeperLifeBonus(oppIndex) {
  return keeperAt(oppIndex).lifeBonus || 0;
}

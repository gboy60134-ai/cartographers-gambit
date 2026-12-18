// The card catalogue: four suits of the map-room, six charts apiece.
// Pure data plus tiny SVG glyph builders — no DOM, no network, no emoji.

export const SUITS = {
  comet: { name: 'Comet', colour: '#7d6bc4', deep: '#453a7d', glow: '#b7a8ec' },
  gear:  { name: 'Gear',  colour: '#c9a24b', deep: '#7d5f1e', glow: '#eed28f' },
  bloom: { name: 'Bloom', colour: '#2fa8a0', deep: '#17635d', glow: '#8fe0d8' },
  wave:  { name: 'Wave',  colour: '#e0654a', deep: '#8f3520', glow: '#ffb59f' },
};

export const ABILITIES = {
  surge:  { label: 'Surge',  text: '<b>Surge</b> — +2 power if this lane is behind.' },
  ward:   { label: 'Ward',   text: '<b>Ward</b> — gain 3 shield against damage.' },
  siphon: { label: 'Siphon', text: '<b>Siphon</b> — restore 2 life.' },
  chart:  { label: 'Chart',  text: '<b>Chart</b> — draw a card.' },
  anchor: { label: 'Anchor', text: '<b>Anchor</b> — holds this lane next round.' },
  none:   { label: '',       text: 'No ability — raw charted power.' },
};

// id, name, suit, ink cost, power, ability, flavour line.
const ROWS = [
  ['falling-star',    'Falling Star',        'comet', 1, 2, 'surge',  'It signs the sky, then vanishes.'],
  ['comet-tail',      'Comet Tail',          'comet', 2, 3, 'chart',  'Follow it home, if you dare.'],
  ['night-astrolabe', 'Night Astrolabe',     'comet', 3, 4, 'ward',   'It measures what guards you.'],
  ['meteor-ledger',   'Meteor Ledger',       'comet', 4, 6, 'none',   'Every fall, entered in ink.'],
  ['starfall-scribe', 'Starfall Scribe',     'comet', 5, 7, 'siphon', 'Writes with light borrowed from you.'],
  ['ninth-comet',     'The Ninth Comet',     'comet', 6, 9, 'surge',  'Eight were warnings.'],
  ['brass-compass',   'Brass Compass',       'gear',  1, 2, 'chart',  'North is a polite suggestion.'],
  ['cogwheel-sentry', 'Cogwheel Sentry',     'gear',  2, 3, 'ward',   'It never blinks. It cannot.'],
  ['sextant-engine',  'Sextant Engine',      'gear',  3, 5, 'anchor', 'Bolted to the meridian itself.'],
  ['orrery-knight',   'Orrery Knight',       'gear',  4, 6, 'ward',   'His shield is a small solar system.'],
  ['clockwork-levi',  'Clockwork Leviathan', 'gear',  5, 8, 'anchor', 'Wound once a century. Due soon.'],
  ['brass-meridian',  'The Brass Meridian',  'gear',  6, 9, 'none',   'All longitudes kneel to it.'],
  ['seedling-scribe', 'Seedling Scribe',     'bloom', 1, 2, 'siphon', 'Its ink is sap; its words grow.'],
  ['fern-alchemist',  'Fern Alchemist',      'bloom', 2, 3, 'siphon', 'Brews green gold from shade.'],
  ['mossbound-giant', 'Mossbound Giant',     'bloom', 3, 5, 'anchor', 'He sat down in 1402. Still there.'],
  ['petal-storm',     'Petal Storm',         'bloom', 4, 5, 'surge',  'Beautiful, until it is not.'],
  ['elder-rootkeep',  'Elder Rootkeeper',    'bloom', 5, 7, 'siphon', 'The forest lends; it collects.'],
  ['verdant-atlas',   'The Verdant Atlas',   'bloom', 6, 8, 'chart',  'Every page is a living map.'],
  ['tidepool-imp',    'Tidepool Imp',        'wave',  1, 2, 'surge',  'Small water, sharp opinions.'],
  ['harbour-siren',   'Harbour Siren',       'wave',  2, 4, 'none',   'Her song is a shipping forecast.'],
  ['storm-herald',    'Storm Herald',        'wave',  3, 4, 'surge',  'Arrives loudly, leaves wreckage.'],
  ['coral-dread',     'Coral Dreadnought',   'wave',  4, 6, 'anchor', 'It does not sail. It stays.'],
  ['maelstrom-oracle','Maelstrom Oracle',    'wave',  5, 6, 'chart',  'Reads futures in the whirlpool.'],
  ['drowning-chart',  'The Drowning Chart',  'wave',  6, 9, 'siphon', 'The sea keeps what it maps.'],
];

export const CARDS = Object.fromEntries(ROWS.map(([id, name, suit, cost, power, ability, flavour]) =>
  [id, { id, name, suit, cost, power, ability, flavour }]));

export const CARD_IDS = ROWS.map(r => r[0]);

let uidCounter = 1;
export function makeInstance(defId) {
  return { uid: uidCounter++, defId, anchored: false, fresh: false };
}

/** A fresh 24-card deck: one of every chart in the catalogue, shuffled by rng. */
export function buildDeck(rng) {
  const deck = CARD_IDS.map(makeInstance);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

/* ---- drawn suit glyphs (inline SVG, sized by caller) ---- */
export function suitGlyph(suit, size, colour) {
  const c = colour || SUITS[suit].glow;
  const open = `<svg width="${size}" height="${size}" viewBox="0 0 64 64" fill="none" aria-hidden="true">`;
  if (suit === 'comet') {
    return open +
      `<circle cx="42" cy="24" r="10" fill="${c}"/>` +
      `<circle cx="42" cy="24" r="15" stroke="${c}" stroke-width="2" opacity=".55"/>` +
      `<path d="M36 32 L8 56 M42 34 L20 58 M32 26 L6 40" stroke="${c}" stroke-width="4" stroke-linecap="round" opacity=".85"/>` +
      `<path d="M52 8 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2 z" fill="${c}"/></svg>`;
  }
  if (suit === 'gear') {
    let teeth = '';
    for (let i = 0; i < 8; i++) {
      teeth += `<rect x="28.5" y="4" width="7" height="13" rx="2" fill="${c}" transform="rotate(${i * 45} 32 32)"/>`;
    }
    return open + teeth +
      `<circle cx="32" cy="32" r="19" fill="${c}"/>` +
      `<circle cx="32" cy="32" r="9" fill="#0d1526" opacity=".82"/>` +
      `<circle cx="32" cy="32" r="4" fill="${c}"/></svg>`;
  }
  if (suit === 'bloom') {
    let petals = '';
    for (let i = 0; i < 6; i++) {
      petals += `<ellipse cx="32" cy="17" rx="8" ry="14" fill="${c}" opacity="${i % 2 ? .75 : .95}" transform="rotate(${i * 60} 32 32)"/>`;
    }
    return open + petals + `<circle cx="32" cy="32" r="7" fill="#f4e8cf"/><circle cx="32" cy="32" r="3.5" fill="${c}"/></svg>`;
  }
  // wave
  return open +
    `<path d="M6 26 q9 -13 18 0 t18 0 t16 0" stroke="${c}" stroke-width="5.5" stroke-linecap="round"/>` +
    `<path d="M6 40 q9 -13 18 0 t18 0 t16 0" stroke="${c}" stroke-width="5.5" stroke-linecap="round" opacity=".7"/>` +
    `<path d="M14 53 q9 -11 18 0 t18 0" stroke="${c}" stroke-width="5" stroke-linecap="round" opacity=".45"/></svg>`;
}

/** Ink droplet behind a cost number. */
export function inkDrop(colour) {
  return `<svg viewBox="0 0 30 34" aria-hidden="true"><path d="M15 1 C15 1 3 15 3 22 a12 11 0 0 0 24 0 C27 15 15 1 15 1 Z" fill="${colour}" stroke="rgba(255,255,255,.65)" stroke-width="1.4"/><ellipse cx="10.5" cy="21" rx="3" ry="4.5" fill="rgba(255,255,255,.4)"/></svg>`;
}

/** Faint contour lines + compass rose watermark for the table felt. */
export function contourBackdrop() {
  let rings = '';
  for (let r = 60; r <= 420; r += 45) {
    rings += `<circle cx="640" cy="400" r="${r}" fill="none" stroke="rgba(201,162,75,.10)" stroke-width="1.2"/>`;
  }
  let spokes = '';
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6, long = i % 3 === 0;
    const r1 = long ? 300 : 345;
    spokes += `<line x1="${640 + Math.cos(a) * r1}" y1="${400 + Math.sin(a) * r1}" x2="${640 + Math.cos(a) * 420}" y2="${400 + Math.sin(a) * 420}" stroke="rgba(201,162,75,.16)" stroke-width="${long ? 2 : 1}"/>`;
  }
  return `<svg class="contours" width="1280" height="800" viewBox="0 0 1280 800" aria-hidden="true">${rings}${spokes}` +
    `<path d="M640 300 L656 384 L740 400 L656 416 L640 500 L624 416 L540 400 L624 384 Z" fill="rgba(201,162,75,.07)"/>` +
    `<text x="640" y="282" text-anchor="middle" font-family="Georgia,serif" font-size="26" fill="rgba(232,200,119,.28)">N</text></svg>`;
}

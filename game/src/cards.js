// The card catalogue: four suits of the map-room, twelve charts apiece —
// forty-eight in all, nine abilities between them.
// Pure data plus drawn SVG builders (suit glyphs and one unique scene
// per card) — no DOM, no network, no emoji, no external assets.

export const SUITS = {
  comet: { name: 'Comet', colour: '#7d6bc4', deep: '#453a7d', glow: '#b7a8ec' },
  gear:  { name: 'Gear',  colour: '#c9a24b', deep: '#7d5f1e', glow: '#eed28f' },
  bloom: { name: 'Bloom', colour: '#2fa8a0', deep: '#17635d', glow: '#8fe0d8' },
  wave:  { name: 'Wave',  colour: '#e0654a', deep: '#8f3520', glow: '#ffb59f' },
};

/**
 * The counter wheel: each suit preys on the next around the wheel.
 * Comet boils Wave, Wave rusts Gear, Gear saws Bloom, Bloom roots
 * Comet. A card whose lane-mates across the table include the suit
 * it beats gains +1 power (the Counter Compass relic makes it +2).
 */
export const COUNTERS = { comet: 'wave', wave: 'gear', gear: 'bloom', bloom: 'comet' };
export const COUNTER_VERBS = { comet: 'boils', wave: 'rusts', gear: 'saws', bloom: 'roots' };
export const COUNTER_WHEEL = ['comet', 'wave', 'gear', 'bloom'];

export const ABILITIES = {
  surge:  { label: 'Surge',  text: '<b>Surge</b> — +2 power if this lane is behind.' },
  ward:   { label: 'Ward',   text: '<b>Ward</b> — gain 3 shield against damage.' },
  siphon: { label: 'Siphon', text: '<b>Siphon</b> — restore 2 life.' },
  chart:  { label: 'Chart',  text: '<b>Chart</b> — draw a card.' },
  anchor: { label: 'Anchor', text: '<b>Anchor</b> — holds this lane next round.' },
  sap:    { label: 'Sap',    text: '<b>Sap</b> — strongest foe here −2 power.' },
  echo:   { label: 'Echo',   text: '<b>Echo</b> — +1 per other ally in play (max +3).' },
  rally:  { label: 'Rally',  text: '<b>Rally</b> — other allies in this lane +1 power.' },
  pierce: { label: 'Pierce', text: '<b>Pierce</b> — this lane’s damage ignores shield.' },
  none:   { label: '',       text: 'No ability — raw charted power.' },
};

// id, name, suit, ink cost, power, ability, flavour line.
const ROWS = [
  ['falling-star',    'Falling Star',        'comet', 1, 2, 'surge',  'It signs the sky, then vanishes.'],
  ['omen-kite',       'Omen Kite',           'comet', 1, 1, 'echo',   'It flies higher the more eyes watch.'],
  ['comet-tail',      'Comet Tail',          'comet', 2, 3, 'chart',  'Follow it home, if you dare.'],
  ['night-astrolabe', 'Night Astrolabe',     'comet', 3, 4, 'ward',   'It measures what guards you.'],
  ['meteor-ledger',   'Meteor Ledger',       'comet', 4, 6, 'none',   'Every fall, entered in ink.'],
  ['eclipse-astrologer','Eclipse Astrologer','comet', 4, 4, 'sap',    'She dims other people’s stars.'],
  ['starfall-scribe', 'Starfall Scribe',     'comet', 5, 7, 'siphon', 'Writes with light borrowed from you.'],
  ['ninth-comet',     'The Ninth Comet',     'comet', 6, 9, 'surge',  'Eight were warnings.'],
  ['starlight-banner','Starlight Banner',    'comet', 2, 2, 'rally',  'Raise it, and every chart stands taller.'],
  ['dawn-lance',      'Lance of Dawn',       'comet', 3, 4, 'pierce', 'It arrives before the ward wakes.'],
  ['aurora-oracle',   'Aurora Oracle',       'comet', 4, 5, 'echo',   'She reads the sky in ribbons.'],
  ['comet-choirmaster','Comet Choirmaster',  'comet', 5, 6, 'rally',  'He conducts falling stars in four-part harmony.'],
  ['brass-compass',   'Brass Compass',       'gear',  1, 2, 'chart',  'North is a polite suggestion.'],
  ['cogwheel-sentry', 'Cogwheel Sentry',     'gear',  2, 3, 'ward',   'It never blinks. It cannot.'],
  ['sprocket-swarm',  'Sprocket Swarm',      'gear',  2, 2, 'echo',   'One cog is a nuisance. Forty is a policy.'],
  ['sextant-engine',  'Sextant Engine',      'gear',  3, 5, 'anchor', 'Bolted to the meridian itself.'],
  ['orrery-knight',   'Orrery Knight',       'gear',  4, 6, 'ward',   'His shield is a small solar system.'],
  ['rust-reaper',     'Rust Reaper',         'gear',  4, 4, 'sap',    'Everything iron owes him a harvest.'],
  ['clockwork-levi',  'Clockwork Leviathan', 'gear',  5, 8, 'anchor', 'Wound once a century. Due soon.'],
  ['brass-meridian',  'The Brass Meridian',  'gear',  6, 9, 'none',   'All longitudes kneel to it.'],
  ['drum-major-engine','Drum-Major Engine',  'gear',  2, 2, 'rally',  'It beats time; the foundry marches.'],
  ['rivet-lancer',    'Rivet Lancer',        'gear',  3, 3, 'pierce', 'One rivet, driven through any ward.'],
  ['foundry-seer',    'Foundry Seer',        'gear',  4, 5, 'sap',    'She sees the flaw in every casting.'],
  ['iron-standard',   'The Iron Standard',   'gear',  6, 8, 'rally',  'Planted once, never lowered.'],
  ['seedling-scribe', 'Seedling Scribe',     'bloom', 1, 2, 'siphon', 'Its ink is sap; its words grow.'],
  ['fern-alchemist',  'Fern Alchemist',      'bloom', 2, 3, 'siphon', 'Brews green gold from shade.'],
  ['spore-choir',     'Spore Choir',         'bloom', 3, 3, 'echo',   'Every cap hums a different note.'],
  ['thorn-warden',    'Thorn Warden',        'bloom', 3, 3, 'sap',    'The hedge decides who passes.'],
  ['mossbound-giant', 'Mossbound Giant',     'bloom', 3, 5, 'anchor', 'He sat down in 1402. Still there.'],
  ['petal-storm',     'Petal Storm',         'bloom', 4, 5, 'surge',  'Beautiful, until it is not.'],
  ['elder-rootkeep',  'Elder Rootkeeper',    'bloom', 5, 7, 'siphon', 'The forest lends; it collects.'],
  ['verdant-atlas',   'The Verdant Atlas',   'bloom', 6, 8, 'chart',  'Every page is a living map.'],
  ['briar-banner',    'Briar Banner',        'bloom', 1, 1, 'rally',  'A thorn flag the whole hedge salutes.'],
  ['thorn-lancer',    'Thorn Lancer',        'bloom', 3, 4, 'pierce', 'Her lance grew through the castle wall.'],
  ['canopy-herald',   'Canopy Herald',       'bloom', 4, 4, 'chart',  'He announces spring from the highest bough.'],
  ['worldroot-warden','Worldroot Warden',    'bloom', 5, 7, 'anchor', 'The door in the root has one keeper.'],
  ['tidepool-imp',    'Tidepool Imp',        'wave',  1, 2, 'surge',  'Small water, sharp opinions.'],
  ['foam-dancers',    'Foam Dancers',        'wave',  2, 3, 'echo',   'The surf keeps time; they keep step.'],
  ['harbour-siren',   'Harbour Siren',       'wave',  2, 4, 'none',   'Her song is a shipping forecast.'],
  ['storm-herald',    'Storm Herald',        'wave',  3, 4, 'surge',  'Arrives loudly, leaves wreckage.'],
  ['undertow-witch',  'Undertow Witch',      'wave',  3, 3, 'sap',    'She pulls the strong down first.'],
  ['coral-dread',     'Coral Dreadnought',   'wave',  4, 6, 'anchor', 'It does not sail. It stays.'],
  ['maelstrom-oracle','Maelstrom Oracle',    'wave',  5, 6, 'chart',  'Reads futures in the whirlpool.'],
  ['drowning-chart',  'The Drowning Chart',  'wave',  6, 9, 'siphon', 'The sea keeps what it maps.'],
  ['tide-drummer',    'Tide Drummer',        'wave',  1, 1, 'rally',  'The surf marches to her shell-drum.'],
  ['harpoon-saint',   'Harpoon Saint',       'wave',  2, 3, 'pierce', 'Blessed harpoons ignore blessed shields.'],
  ['reef-herald',     'Reef Herald',         'wave',  4, 5, 'siphon', 'His conch call mends the fleet.'],
  ['abyssal-lancer',  'Abyssal Lancer',      'wave',  5, 6, 'pierce', 'She charges up from the lightless deep.'],
];

export const CARDS = Object.fromEntries(ROWS.map(([id, name, suit, cost, power, ability, flavour]) =>
  [id, { id, name, suit, cost, power, ability, flavour }]));

export const CARD_IDS = ROWS.map(r => r[0]);

let uidCounter = 1;
export function makeInstance(defId) {
  return { uid: uidCounter++, defId, anchored: false, fresh: false, sigBonus: 0 };
}

function shuffled(list, rng) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * A fresh 36-card deck drawn from the 48-card catalogue: nine of the
 * twelve charts of every suit, sampled by rng, so no two duels deal
 * quite the same atlas and every suit keeps its resonance depth.
 * Drafted charts are added on top by state.js.
 */
export function buildDeck(rng) {
  const picked = [];
  for (const suit of Object.keys(SUITS)) {
    const ofSuit = CARD_IDS.filter(id => CARDS[id].suit === suit);
    picked.push(...shuffled(ofSuit, rng).slice(0, 9));
  }
  return shuffled(picked, rng).map(makeInstance);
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

/* ==================================================================
   Unique scene art: one procedural SVG illustration per card.
   A suit-coloured sky (gradient, moon, stars, contour arcs), a
   suit landscape along the bottom (rooftops / brass skyline /
   hills / open sea) and a big dark silhouette motif with glow
   accents, so every chart reads differently even at thumbnail size.
   ================================================================== */

const SIL = '#101a30';        // silhouette ink
const LIGHT = '#f4e8cf';      // parchment light

function hashOf(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** Deterministic scatter (stars, spores, sparks) seeded by card id. */
function scatter(seed, count, colour, maxR = 1.8) {
  let s = seed || 1;
  const rnd = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
  let out = '';
  for (let i = 0; i < count; i++) {
    out += `<circle cx="${(rnd() * 200).toFixed(1)}" cy="${(rnd() * 82).toFixed(1)}" r="${(0.7 + rnd() * maxR).toFixed(1)}" fill="${colour}" opacity="${(0.35 + rnd() * 0.6).toFixed(2)}"/>`;
  }
  return out;
}

const star4 = (x, y, s, fill) =>
  `<path d="M${x} ${y - s} L${x + s * 0.28} ${y - s * 0.28} L${x + s} ${y} L${x + s * 0.28} ${y + s * 0.28} L${x} ${y + s} L${x - s * 0.28} ${y + s * 0.28} L${x - s} ${y} L${x - s * 0.28} ${y - s * 0.28} Z" fill="${fill}"/>`;

function gearAt(x, y, r, fill, hole = SIL) {
  let teeth = '';
  for (let i = 0; i < 8; i++) {
    teeth += `<rect x="${x - r * 0.14}" y="${y - r * 1.18}" width="${r * 0.28}" height="${r * 0.42}" rx="${r * 0.08}" fill="${fill}" transform="rotate(${i * 45} ${x} ${y})"/>`;
  }
  return teeth + `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/><circle cx="${x}" cy="${y}" r="${r * 0.42}" fill="${hole}"/><circle cx="${x}" cy="${y}" r="${r * 0.17}" fill="${fill}"/>`;
}

const waveBand = (y, fill, opacity) =>
  `<path d="M0 ${y} q25 -13 50 0 t50 0 t50 0 t50 0 V118 H0 Z" fill="${fill}" opacity="${opacity}"/>`;

/** Suit landscape + sky shared by every scene of that suit. */
function sceneBackdrop(def, P) {
  const seed = hashOf(def.id);
  const moonX = 34 + (seed % 5) * 33;
  let sky = `<circle cx="${moonX}" cy="26" r="15" fill="${LIGHT}" opacity=".85"/>` +
    `<circle cx="${moonX}" cy="26" r="21" fill="none" stroke="${P.glow}" stroke-width="1.4" opacity=".5"/>` +
    scatter(seed, def.suit === 'comet' ? 26 : 13, LIGHT);
  for (let r = 34; r <= 96; r += 21) {
    sky += `<circle cx="100" cy="118" r="${r}" fill="none" stroke="rgba(244,232,207,.14)" stroke-width="1.1"/>`;
  }
  let ground = '';
  if (def.suit === 'comet') {          // tiled rooftops under the sky
    ground = `<path d="M0 118 V96 L26 82 L52 96 L78 84 L104 97 L132 83 L158 96 L182 85 L200 95 V118 Z" fill="${SIL}"/>` +
      `<rect x="38" y="72" width="7" height="16" fill="${SIL}"/><rect x="146" y="70" width="7" height="18" fill="${SIL}"/>` +
      `<rect x="64" y="100" width="6" height="8" fill="${P.glow}"/><rect x="118" y="102" width="6" height="8" fill="${P.glow}"/><rect x="170" y="100" width="6" height="8" fill="${P.glow}"/>`;
  } else if (def.suit === 'gear') {    // brass skyline of towers and domes
    ground = `<path d="M0 118 V92 h20 V78 h14 v14 h18 V70 a12 12 0 0 1 24 0 v22 h20 V82 h16 v10 h22 V74 h14 v18 h20 V88 h32 v30 Z" fill="${SIL}"/>` +
      `<rect x="57" y="52" width="3" height="14" fill="${SIL}"/><circle cx="58.5" cy="50" r="3.4" fill="${P.glow}"/>` +
      `<rect x="26" y="98" width="5" height="7" fill="${P.glow}"/><rect x="104" y="98" width="5" height="7" fill="${P.glow}"/><rect x="160" y="96" width="5" height="7" fill="${P.glow}"/>`;
  } else if (def.suit === 'bloom') {   // rolling highland hills
    ground = `<path d="M0 118 V94 Q45 76 92 90 T200 86 V118 Z" fill="${SIL}"/>` +
      `<path d="M0 118 V104 Q60 92 118 102 T200 100 V118 Z" fill="#0a1220"/>` +
      `<path d="M22 98 q2 -9 6 -12 M30 99 q0 -10 -4 -14 M168 94 q2 -9 6 -12 M176 95 q0 -10 -4 -14" stroke="${P.glow}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  } else {                             // open sea, three swells
    ground = waveBand(88, SIL, 0.75) + waveBand(98, SIL, 0.9) + waveBand(108, '#0a1220', 1) +
      `<path d="M14 96 q12 -8 25 0 M96 90 q12 -8 25 0 M150 102 q12 -8 25 0" stroke="${P.glow}" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".8"/>`;
  }
  return sky + ground;
}

/** The motif itself: one recognisable silhouette per card. */
const SCENE_ART = {
  /* ---- comet ---- */
  'falling-star': P => star4(128, 34, 17, LIGHT) +
    `<path d="M118 44 L52 92 M130 48 L76 96 M112 38 L40 74" stroke="${P.glow}" stroke-width="4.5" stroke-linecap="round" opacity=".9"/>`,
  'omen-kite': P => `<path d="M100 12 L126 40 L100 74 L74 40 Z" fill="${SIL}" stroke="${P.glow}" stroke-width="2.4"/>` +
    `<path d="M100 12 V74 M74 40 H126" stroke="${P.glow}" stroke-width="1.6" opacity=".75"/>` +
    `<path d="M100 74 q-14 16 2 26 q14 9 4 18" stroke="${LIGHT}" stroke-width="2" fill="none"/>` +
    star4(88, 92, 6, P.glow) + star4(110, 104, 6, P.glow),
  'comet-tail': P => `<circle cx="146" cy="30" r="14" fill="${LIGHT}"/><circle cx="146" cy="30" r="20" fill="none" stroke="${P.glow}" stroke-width="2" opacity=".6"/>` +
    `<path d="M136 40 Q84 62 26 104 Q92 84 142 48 Z" fill="${P.glow}" opacity=".55"/>` +
    `<path d="M140 34 Q96 46 48 78 Q104 62 146 42 Z" fill="${LIGHT}" opacity=".5"/>`,
  'night-astrolabe': P => `<circle cx="100" cy="52" r="36" fill="none" stroke="${P.glow}" stroke-width="3.4"/>` +
    `<circle cx="100" cy="52" r="26" fill="none" stroke="${LIGHT}" stroke-width="1.8" opacity=".8"/>` +
    `<ellipse cx="100" cy="52" rx="36" ry="13" fill="none" stroke="${P.glow}" stroke-width="2" transform="rotate(-24 100 52)"/>` +
    `<path d="M100 16 V88 M64 52 H136" stroke="${P.glow}" stroke-width="1.6" opacity=".7"/>` +
    star4(100, 52, 10, LIGHT) + `<path d="M100 16 V4 M92 4 h16" stroke="${LIGHT}" stroke-width="3" stroke-linecap="round"/>`,
  'meteor-ledger': P => `<path d="M52 92 Q76 80 100 92 Q124 80 148 92 V52 Q124 40 100 52 Q76 40 52 52 Z" fill="${LIGHT}"/>` +
    `<path d="M100 52 V92" stroke="${P.deep}" stroke-width="2.4"/>` +
    `<path d="M60 60 q16 -6 32 0 M60 70 q16 -6 32 0 M108 60 q16 -6 32 0 M108 70 q16 -6 32 0" stroke="${P.deep}" stroke-width="2" fill="none" opacity=".65"/>` +
    `<path d="M150 12 L118 40 M168 22 L140 46" stroke="${P.glow}" stroke-width="4" stroke-linecap="round"/>` + star4(152, 12, 8, LIGHT),
  'eclipse-astrologer': P => `<circle cx="100" cy="36" r="21" fill="${SIL}"/><circle cx="100" cy="36" r="24" fill="none" stroke="${P.glow}" stroke-width="3"/>` +
    `<path d="M100 4 v8 M72 14 l6 6 M128 14 l-6 6 M66 36 h9 M125 36 h9" stroke="${P.glow}" stroke-width="3" stroke-linecap="round"/>` +
    `<path d="M84 118 L92 76 a8 8 0 0 1 16 0 L116 118 Z" fill="${SIL}"/><circle cx="100" cy="70" r="8" fill="${SIL}"/>` +
    `<path d="M116 118 L126 66" stroke="${LIGHT}" stroke-width="3" stroke-linecap="round"/>` + star4(128, 60, 8, P.glow),
  'starfall-scribe': P => `<path d="M128 10 Q84 30 66 84 Q104 76 132 34 Q138 20 128 10 Z" fill="${LIGHT}"/>` +
    `<path d="M126 16 Q92 44 68 82" stroke="${P.deep}" stroke-width="2.4" fill="none"/>` +
    `<path d="M52 118 L58 92 h26 L90 118 Z" fill="${SIL}"/><ellipse cx="71" cy="92" rx="13" ry="4" fill="${P.glow}"/>` +
    star4(44, 34, 8, P.glow) + star4(164, 52, 10, P.glow) + star4(150, 88, 6, LIGHT),
  'ninth-comet': P => `<circle cx="104" cy="44" r="23" fill="${LIGHT}"/><circle cx="104" cy="44" r="31" fill="none" stroke="${P.glow}" stroke-width="2.6" opacity=".7"/>` +
    `<path d="M88 60 L26 108 M100 66 L52 112 M80 52 L16 84" stroke="${P.glow}" stroke-width="5" stroke-linecap="round"/>` +
    [0, 1, 2, 3, 4, 5, 6, 7].map(i => star4(30 + i * 20, 16 + (i % 2) * 9, 5.5, P.glow)).join(''),
  'starlight-banner': P => `<path d="M62 112 V14" stroke="${LIGHT}" stroke-width="5" stroke-linecap="round"/>` +
    `<path d="M62 16 Q104 4 148 20 Q104 34 62 44 Z" fill="${SIL}" stroke="${P.glow}" stroke-width="2.6"/>` +
    star4(104, 24, 13, P.glow) + star4(140, 62, 7, LIGHT) + star4(44, 66, 6, P.glow) +
    `<path d="M62 44 q10 16 -2 28 M148 20 q8 14 -2 26" stroke="${P.glow}" stroke-width="2.4" fill="none"/>`,
  'dawn-lance': P => `<circle cx="156" cy="30" r="17" fill="${LIGHT}"/>` +
    `<path d="M156 4 v8 M182 30 h-8 M174 12 l-6 6 M138 12 l6 6" stroke="${P.glow}" stroke-width="3.4" stroke-linecap="round"/>` +
    `<path d="M28 104 L138 34" stroke="${LIGHT}" stroke-width="6" stroke-linecap="round"/>` +
    `<path d="M138 20 L158 30 L140 46 Z" fill="${P.glow}"/>` +
    `<path d="M44 88 l16 12 M34 96 l14 10" stroke="${P.glow}" stroke-width="4" stroke-linecap="round"/>`,
  'aurora-oracle': P => `<path d="M8 30 Q60 6 104 26 T196 18 L196 40 Q140 58 96 40 T8 52 Z" fill="${P.glow}" opacity=".5"/>` +
    `<path d="M8 52 Q64 30 112 48 T196 42 L196 60 Q136 78 88 62 T8 72 Z" fill="${LIGHT}" opacity=".38"/>` +
    `<path d="M84 118 L92 82 a8 8 0 0 1 16 0 L116 118 Z" fill="${SIL}"/><circle cx="100" cy="76" r="8" fill="${SIL}"/>` +
    `<ellipse cx="100" cy="98" rx="13" ry="8" fill="none" stroke="${P.glow}" stroke-width="2.6"/><circle cx="100" cy="98" r="3.6" fill="${P.glow}"/>`,
  'comet-choirmaster': P => `<circle cx="100" cy="40" r="16" fill="${LIGHT}"/>` +
    `<path d="M88 52 L40 98 M100 56 L66 104 M80 46 L28 78" stroke="${P.glow}" stroke-width="4.4" stroke-linecap="round"/>` +
    `<path d="M118 66 L158 34" stroke="${LIGHT}" stroke-width="4" stroke-linecap="round"/>` + star4(164, 30, 8, P.glow) +
    [52, 84, 116, 148].map((x, i) => `<circle cx="${x}" cy="${88 - (i % 2) * 10}" r="6" fill="${SIL}"/><path d="M${x + 6} ${88 - (i % 2) * 10} v-16" stroke="${SIL}" stroke-width="3.4"/>`).join(''),
  /* ---- gear ---- */
  'brass-compass': P => `<circle cx="100" cy="54" r="38" fill="${SIL}" stroke="${P.glow}" stroke-width="3"/>` +
    `<path d="M100 22 L108 46 L132 54 L108 62 L100 86 L92 62 L68 54 L92 46 Z" fill="${P.glow}"/>` +
    `<path d="M100 34 L104 50 L120 54 L104 58 L100 74 L96 58 L80 54 L96 50 Z" fill="${LIGHT}"/>` +
    `<circle cx="100" cy="54" r="5" fill="${SIL}"/>`,
  'cogwheel-sentry': P => gearAt(92, 50, 30, SIL) + gearAt(92, 50, 30, 'none') +
    `<circle cx="92" cy="50" r="13" fill="${LIGHT}"/><circle cx="92" cy="50" r="6" fill="${SIL}"/>` +
    `<path d="M138 118 L146 34" stroke="${LIGHT}" stroke-width="4" stroke-linecap="round"/>` +
    `<path d="M146 18 L152 36 L140 36 Z" fill="${P.glow}"/>`,
  'sprocket-swarm': P => gearAt(62, 42, 17, SIL) + gearAt(104, 30, 13, SIL) + gearAt(140, 48, 19, SIL) +
    gearAt(84, 74, 12, SIL) + gearAt(126, 82, 10, SIL) +
    `<circle cx="62" cy="42" r="4" fill="${P.glow}"/><circle cx="140" cy="48" r="4.5" fill="${P.glow}"/><circle cx="104" cy="30" r="3.4" fill="${LIGHT}"/>`,
  'sextant-engine': P => `<path d="M52 88 A56 56 0 0 1 150 34 L100 88 Z" fill="${SIL}" stroke="${P.glow}" stroke-width="2.2"/>` +
    `<path d="M64 80 A44 44 0 0 1 138 42" fill="none" stroke="${P.glow}" stroke-width="2" stroke-dasharray="4 5"/>` +
    `<path d="M100 88 L158 26" stroke="${LIGHT}" stroke-width="7" stroke-linecap="round"/>` +
    `<circle cx="100" cy="88" r="7" fill="${P.glow}"/>` + gearAt(66, 96, 11, SIL),
  'orrery-knight': P => `<path d="M100 14 L134 26 V58 Q134 92 100 108 Q66 92 66 58 V26 Z" fill="${SIL}" stroke="${P.glow}" stroke-width="3"/>` +
    `<ellipse cx="100" cy="58" rx="26" ry="10" fill="none" stroke="${P.glow}" stroke-width="2" transform="rotate(-18 100 58)"/>` +
    `<ellipse cx="100" cy="58" rx="26" ry="10" fill="none" stroke="${LIGHT}" stroke-width="1.6" opacity=".8" transform="rotate(24 100 58)"/>` +
    `<circle cx="100" cy="58" r="9" fill="${P.glow}"/><circle cx="124" cy="46" r="4.5" fill="${LIGHT}"/><circle cx="78" cy="72" r="3.6" fill="${LIGHT}"/>`,
  'rust-reaper': P => `<path d="M78 118 L86 64 a14 14 0 0 1 28 0 L122 118 Z" fill="${SIL}"/>` +
    `<circle cx="100" cy="56" r="13" fill="${SIL}"/><circle cx="95" cy="56" r="2.6" fill="${P.glow}"/><circle cx="105" cy="56" r="2.6" fill="${P.glow}"/>` +
    `<path d="M132 118 L140 30" stroke="${LIGHT}" stroke-width="4" stroke-linecap="round"/>` +
    `<path d="M140 30 Q176 34 182 66 Q158 44 138 44 Z" fill="${P.glow}"/>` + gearAt(58, 92, 12, SIL),
  'clockwork-levi': P => `<path d="M22 74 Q40 44 92 42 Q146 42 168 62 L186 44 L182 74 Q186 92 164 96 Q96 108 44 96 Q20 90 22 74 Z" fill="${SIL}"/>` +
    `<path d="M52 96 q6 14 20 16 q-4 -12 -8 -16 Z" fill="${SIL}"/>` +
    `<circle cx="52" cy="66" r="4.4" fill="${LIGHT}"/>` + gearAt(112, 70, 17, P.glow, SIL) +
    `<path d="M30 60 q-8 -12 -2 -22 M42 56 q-4 -14 4 -24" stroke="${P.glow}" stroke-width="3.4" fill="none" stroke-linecap="round"/>`,
  'brass-meridian': P => `<circle cx="100" cy="50" r="34" fill="${SIL}" stroke="${P.glow}" stroke-width="3"/>` +
    `<ellipse cx="100" cy="50" rx="15" ry="34" fill="none" stroke="${P.glow}" stroke-width="2.2"/>` +
    `<ellipse cx="100" cy="50" rx="34" ry="13" fill="none" stroke="${P.glow}" stroke-width="2.2"/>` +
    `<path d="M100 84 v14 M74 108 h52 M86 98 h28" stroke="${LIGHT}" stroke-width="4" stroke-linecap="round"/>` +
    star4(150, 24, 7, P.glow),
  'drum-major-engine': P => `<ellipse cx="100" cy="66" rx="42" ry="14" fill="${LIGHT}"/>` +
    `<path d="M58 66 v30 q42 16 84 0 V66 q-42 14 -84 0" fill="${SIL}" stroke="${P.glow}" stroke-width="2.6"/>` +
    `<path d="M66 78 l14 14 M86 84 l14 -14 M106 84 l14 14 M126 78 l10 10" stroke="${P.glow}" stroke-width="2.6"/>` +
    `<path d="M64 18 L92 54 M140 14 L112 52" stroke="${LIGHT}" stroke-width="5" stroke-linecap="round"/>` +
    `<circle cx="62" cy="16" r="7" fill="${P.glow}"/><circle cx="142" cy="12" r="7" fill="${P.glow}"/>`,
  'rivet-lancer': P => `<path d="M118 22 L152 32 V62 Q152 92 118 106 Q84 92 84 62 V32 Z" fill="${SIL}" stroke="${P.glow}" stroke-width="3"/>` +
    `<path d="M22 96 L142 44" stroke="${LIGHT}" stroke-width="6" stroke-linecap="round"/>` +
    `<path d="M142 30 L164 40 L146 58 Z" fill="${P.glow}"/>` +
    `<circle cx="118" cy="58" r="9" fill="${LIGHT}"/><circle cx="118" cy="58" r="4" fill="${SIL}"/>` +
    `<path d="M96 84 l-12 12 M132 88 l10 12" stroke="${P.glow}" stroke-width="3" stroke-linecap="round"/>`,
  'foundry-seer': P => `<path d="M48 112 V58 a52 44 0 0 1 104 0 v54 Z" fill="${SIL}" stroke="${P.glow}" stroke-width="2.6"/>` +
    `<path d="M72 112 V74 a28 24 0 0 1 56 0 v38 Z" fill="#0a1220"/>` +
    `<path d="M100 104 q-18 -20 -6 -38 q4 10 10 12 q-2 -14 8 -24 q16 22 4 40 q-6 10 -16 10" fill="${P.glow}"/>` +
    `<ellipse cx="100" cy="44" rx="16" ry="9" fill="none" stroke="${LIGHT}" stroke-width="2.6"/><circle cx="100" cy="44" r="4.4" fill="${LIGHT}"/>`,
  'iron-standard': P => `<path d="M56 114 V10" stroke="${LIGHT}" stroke-width="6" stroke-linecap="round"/>` +
    `<path d="M56 12 h96 l-18 22 18 22 H56 Z" fill="${SIL}" stroke="${P.glow}" stroke-width="3"/>` +
    gearAt(96, 34, 14, P.glow, SIL) +
    `<path d="M40 114 h34 M56 96 l-18 18 M56 96 l18 18" stroke="${SIL}" stroke-width="6" stroke-linecap="round"/>`,
  /* ---- bloom ---- */
  'seedling-scribe': P => `<path d="M74 118 L80 88 h40 L126 118 Z" fill="${SIL}"/>` +
    `<path d="M100 88 V54" stroke="${P.glow}" stroke-width="4.4" stroke-linecap="round"/>` +
    `<path d="M100 62 Q72 62 62 36 Q92 34 100 62 Z" fill="${LIGHT}"/><path d="M100 54 Q128 54 138 28 Q108 26 100 54 Z" fill="${P.glow}"/>` +
    `<path d="M68 42 q14 8 28 16 M132 34 q-14 8 -28 16" stroke="${P.deep}" stroke-width="1.8" fill="none" opacity=".7"/>`,
  'fern-alchemist': P => `<path d="M92 30 h16 M96 30 v22 L76 92 a8 8 0 0 0 8 12 h32 a8 8 0 0 0 8 -12 L104 52 V30" fill="${SIL}" stroke="${P.glow}" stroke-width="2.4"/>` +
    `<path d="M84 84 q16 -10 32 0 l6 10 a6 6 0 0 1 -6 8 H84 a6 6 0 0 1 -6 -8 Z" fill="${P.glow}" opacity=".85"/>` +
    `<circle cx="94" cy="92" r="3.4" fill="${LIGHT}"/><circle cx="108" cy="86" r="2.6" fill="${LIGHT}"/>` +
    `<path d="M58 104 Q44 66 58 34 M58 66 q-14 -4 -20 -16 M58 52 q12 -6 14 -18 M142 104 Q156 66 142 34 M142 66 q14 -4 20 -16" stroke="${P.glow}" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  'spore-choir': P => [[52, 88, 20], [100, 76, 27], [148, 90, 18]].map(([x, y, r]) =>
      `<path d="M${x - r} ${y} a${r} ${r * 0.72} 0 0 1 ${r * 2} 0 Z" fill="${SIL}" stroke="${P.glow}" stroke-width="2"/>` +
      `<path d="M${x - 6} ${y} h12 l3 22 h-18 Z" fill="${LIGHT}"/>` +
      `<circle cx="${x - r * 0.4}" cy="${y - r * 0.34}" r="3" fill="${P.glow}"/><circle cx="${x + r * 0.36}" cy="${y - r * 0.22}" r="2.4" fill="${P.glow}"/>`).join('') +
    `<path d="M40 44 q14 -12 28 0 M86 30 q14 -12 28 0 M132 44 q14 -12 28 0" stroke="${LIGHT}" stroke-width="2.6" fill="none" stroke-linecap="round" opacity=".85"/>`,
  'thorn-warden': P => `<path d="M48 118 Q44 44 100 30 Q156 44 152 118" fill="none" stroke="${SIL}" stroke-width="11"/>` +
    `<path d="M48 118 Q44 44 100 30 Q156 44 152 118" fill="none" stroke="${P.glow}" stroke-width="2" stroke-dasharray="3 9"/>` +
    `<path d="M58 70 l-14 -6 8 14 M74 46 l-12 -10 4 16 M126 46 l12 -10 -4 16 M142 70 l14 -6 -8 14" fill="${LIGHT}"/>` +
    `<path d="M100 58 L120 66 V86 Q120 104 100 112 Q80 104 80 86 V66 Z" fill="${SIL}" stroke="${P.glow}" stroke-width="2.6"/>` +
    `<path d="M100 70 q10 12 0 26 q-10 -14 0 -26" fill="${P.glow}"/>`,
  'mossbound-giant': P => `<circle cx="100" cy="42" r="17" fill="${SIL}"/>` +
    `<path d="M66 118 Q70 72 100 66 Q130 72 134 118 Z" fill="${SIL}"/>` +
    `<path d="M70 92 Q48 96 40 112 M130 92 Q152 96 160 112" stroke="${SIL}" stroke-width="13" stroke-linecap="round" fill="none"/>` +
    `<path d="M100 26 V10 M100 16 q-14 -8 -24 -2 M100 14 q14 -10 26 -4" stroke="${P.glow}" stroke-width="3.4" fill="none" stroke-linecap="round"/>` +
    `<circle cx="93" cy="42" r="2.8" fill="${P.glow}"/><circle cx="107" cy="42" r="2.8" fill="${P.glow}"/>` +
    `<path d="M78 84 q10 8 22 0 M104 96 q10 6 20 -2" stroke="${P.glow}" stroke-width="2.6" fill="none" opacity=".8"/>`,
  'petal-storm': P => [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => {
      const a = i * 0.85, r = 12 + i * 4.6;
      const x = 100 + Math.cos(a) * r * 1.25, y = 56 + Math.sin(a) * r * 0.72;
      return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="11" ry="5.6" fill="${i % 2 ? P.glow : LIGHT}" opacity="${0.55 + i * 0.045}" transform="rotate(${(a * 57 + 40).toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
    }).join('') + `<circle cx="100" cy="56" r="7" fill="${SIL}"/>`,
  'elder-rootkeep': P => `<path d="M94 118 Q96 84 88 64 M106 118 Q104 84 112 64 M100 118 V58" stroke="${SIL}" stroke-width="9" fill="none" stroke-linecap="round"/>` +
    `<circle cx="66" cy="44" r="24" fill="${SIL}"/><circle cx="104" cy="32" r="28" fill="${SIL}"/><circle cx="140" cy="48" r="21" fill="${SIL}"/>` +
    `<path d="M88 112 q-22 4 -34 6 M112 112 q22 4 34 6" stroke="${SIL}" stroke-width="6" fill="none" stroke-linecap="round"/>` +
    `<circle cx="70" cy="52" r="3.4" fill="${P.glow}"/><circle cx="108" cy="40" r="3.8" fill="${LIGHT}"/><circle cx="138" cy="56" r="3.2" fill="${P.glow}"/><circle cx="94" cy="66" r="2.8" fill="${P.glow}"/>`,
  'verdant-atlas': P => `<path d="M46 104 Q73 92 100 104 Q127 92 154 104 V64 Q127 52 100 64 Q73 52 46 64 Z" fill="${LIGHT}"/>` +
    `<path d="M100 64 V104" stroke="${P.deep}" stroke-width="2.4"/>` +
    `<path d="M100 66 V40 M100 48 q-16 -2 -24 -16 M100 44 q16 -4 22 -18" stroke="${SIL}" stroke-width="4.4" fill="none" stroke-linecap="round"/>` +
    `<circle cx="72" cy="30" r="13" fill="${SIL}"/><circle cx="100" cy="22" r="16" fill="${SIL}"/><circle cx="128" cy="28" r="12" fill="${SIL}"/>` +
    `<circle cx="88" cy="26" r="2.8" fill="${P.glow}"/><circle cx="116" cy="34" r="2.6" fill="${P.glow}"/>`,
  'briar-banner': P => `<path d="M64 112 Q58 58 70 14" stroke="${SIL}" stroke-width="6" fill="none" stroke-linecap="round"/>` +
    `<path d="M68 18 Q112 8 146 28 Q108 42 68 48 Z" fill="${LIGHT}"/>` +
    `<path d="M84 28 q14 2 22 10 M84 38 q16 -2 28 -8" stroke="${P.deep}" stroke-width="2.4" fill="none"/>` +
    `<path d="M64 74 l-16 -6 8 14 M66 52 l-15 -9 5 16 M140 62 q12 10 8 24" stroke="${P.glow}" stroke-width="3.4" fill="none" stroke-linecap="round"/>` +
    `<circle cx="106" cy="30" r="5" fill="${P.glow}"/>`,
  'thorn-lancer': P => `<path d="M26 104 Q86 66 146 30" stroke="${SIL}" stroke-width="7" fill="none" stroke-linecap="round"/>` +
    `<path d="M146 14 L170 26 L150 48 Z" fill="${P.glow}"/>` +
    `<path d="M62 82 l-4 -16 M92 64 l0 -17 M120 46 l6 -16" stroke="${LIGHT}" stroke-width="4" stroke-linecap="round"/>` +
    [0, 1, 2, 3, 4, 5].map(i => `<ellipse cx="${52 + (i % 3) * 14}" cy="${98 - Math.floor(i / 3) * 13}" rx="9" ry="5" fill="${i % 2 ? P.glow : LIGHT}" transform="rotate(${i * 60} 66 92)"/>`).join('') +
    `<circle cx="66" cy="92" r="5" fill="${SIL}"/>`,
  'canopy-herald': P => `<path d="M94 114 Q98 76 88 52 M108 114 Q106 76 116 52" stroke="${SIL}" stroke-width="8" fill="none" stroke-linecap="round"/>` +
    `<circle cx="62" cy="40" r="24" fill="${SIL}"/><circle cx="104" cy="28" r="28" fill="${SIL}"/><circle cx="146" cy="42" r="22" fill="${SIL}"/>` +
    `<path d="M100 74 L150 58 l4 14 L106 88 Z" fill="${P.glow}"/><path d="M150 58 q16 8 4 14" fill="${LIGHT}"/>` +
    `<circle cx="78" cy="48" r="3.4" fill="${P.glow}"/><circle cx="122" cy="36" r="3.6" fill="${LIGHT}"/>`,
  'worldroot-warden': P => `<path d="M100 8 V44 M100 26 Q66 14 44 34 M100 22 Q134 8 158 30" stroke="${SIL}" stroke-width="9" fill="none" stroke-linecap="round"/>` +
    `<path d="M62 114 Q64 58 100 50 Q136 58 138 114 Z" fill="${SIL}"/>` +
    `<path d="M82 114 V84 a18 16 0 0 1 36 0 v30 Z" fill="#0a1220" stroke="${P.glow}" stroke-width="2.6"/>` +
    `<circle cx="110" cy="96" r="3.4" fill="${P.glow}"/>` +
    `<path d="M62 114 q-24 2 -38 -6 M138 114 q24 2 38 -6" stroke="${SIL}" stroke-width="7" fill="none" stroke-linecap="round"/>`,
  /* ---- wave ---- */
  'tidepool-imp': P => `<ellipse cx="100" cy="94" rx="56" ry="15" fill="none" stroke="${P.glow}" stroke-width="3"/>` +
    `<ellipse cx="100" cy="94" rx="38" ry="9" fill="none" stroke="${LIGHT}" stroke-width="2" opacity=".75"/>` +
    `<circle cx="100" cy="58" r="17" fill="${SIL}"/>` +
    `<path d="M86 48 q-12 -14 -22 -14 q8 12 14 20 M114 48 q12 -14 22 -14 q-8 12 -14 20" fill="${SIL}"/>` +
    `<circle cx="93" cy="58" r="3" fill="${P.glow}"/><circle cx="107" cy="58" r="3" fill="${P.glow}"/>` +
    `<path d="M92 68 q8 6 16 0" stroke="${P.glow}" stroke-width="2.6" fill="none" stroke-linecap="round"/>` +
    `<path d="M64 82 q-4 -10 2 -18 M136 82 q4 -10 -2 -18" stroke="${LIGHT}" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  'foam-dancers': P => [58, 100, 142].map((x, i) =>
      `<circle cx="${x}" cy="${34 + (i % 2) * 8}" r="8" fill="${SIL}"/>` +
      `<path d="M${x} ${44 + (i % 2) * 8} q${i === 1 ? 0 : (i ? -14 : 14)} 22 ${i === 1 ? 0 : (i ? -20 : 20)} 40 l${i === 1 ? -9 : (i ? 24 : -24)} 2 q${i === 1 ? 4 : (i ? -6 : 6)} -24 ${i === 1 ? 5 : (i ? 2 : -2)} -42 Z" fill="${SIL}"/>` +
      `<path d="M${x - 16} ${52 + (i % 2) * 8} q16 -12 32 0" stroke="${P.glow}" stroke-width="3.4" fill="none" stroke-linecap="round"/>`).join('') +
    `<circle cx="44" cy="96" r="5" fill="${LIGHT}"/><circle cx="100" cy="100" r="6" fill="${LIGHT}"/><circle cx="156" cy="96" r="5" fill="${LIGHT}"/>`,
  'harbour-siren': P => `<path d="M52 118 L74 78 h52 L148 118 Z" fill="${SIL}"/>` +
    `<circle cx="100" cy="40" r="11" fill="${SIL}"/>` +
    `<path d="M88 36 q-6 26 4 40 M112 36 q6 26 -4 40" stroke="${SIL}" stroke-width="7" fill="none" stroke-linecap="round"/>` +
    `<path d="M92 52 q8 22 2 30 h12 q-6 -8 2 -30 Z" fill="${SIL}"/>` +
    `<path d="M126 34 q10 -8 18 0 M132 48 q8 -6 15 0 M58 40 q-10 -8 -18 0" stroke="${P.glow}" stroke-width="3" fill="none" stroke-linecap="round"/>` +
    star4(146, 26, 6, LIGHT),
  'storm-herald': P => `<path d="M44 52 a24 20 0 0 1 22 -22 a28 22 0 0 1 52 -6 a22 18 0 0 1 30 16 a18 15 0 0 1 -8 24 H56 a16 14 0 0 1 -12 -12 Z" fill="${SIL}"/>` +
    `<path d="M102 62 L82 94 h14 L88 116 L122 82 h-15 L116 62 Z" fill="${P.glow}"/>` +
    `<path d="M52 78 l-6 14 M70 82 l-6 14 M140 78 l-6 14" stroke="${LIGHT}" stroke-width="3.4" stroke-linecap="round"/>`,
  'undertow-witch': P => `<path d="M100 66 a30 24 0 1 1 30 24 a22 17 0 1 0 -22 -17 a14 11 0 1 1 14 11" fill="none" stroke="${P.glow}" stroke-width="4.4" stroke-linecap="round"/>` +
    `<path d="M64 58 Q100 44 136 58 Q100 70 64 58 Z" fill="${SIL}"/>` +
    `<path d="M84 54 L96 14 Q104 30 118 50 Q100 58 84 54 Z" fill="${SIL}"/>` +
    `<circle cx="100" cy="64" r="4" fill="${LIGHT}"/>`,
  'coral-dread': P => `<path d="M36 84 h128 l-16 26 H56 Z" fill="${SIL}"/>` +
    `<path d="M100 84 V26 M100 30 L136 66 H100 M100 38 L70 66 h30" stroke="${SIL}" stroke-width="4"/>` +
    `<path d="M103 30 L134 64 H103 Z" fill="${LIGHT}"/><path d="M97 40 L72 64 h25 Z" fill="${P.glow}"/>` +
    `<path d="M52 84 q-4 -18 -16 -24 M52 70 q-12 0 -18 -8 M150 84 q4 -18 16 -24 M150 70 q12 0 18 -8" stroke="${P.glow}" stroke-width="4" fill="none" stroke-linecap="round"/>` +
    `<circle cx="76" cy="96" r="4" fill="${P.glow}"/><circle cx="100" cy="96" r="4" fill="${P.glow}"/><circle cx="124" cy="96" r="4" fill="${P.glow}"/>`,
  'maelstrom-oracle': P => `<path d="M100 58 a42 34 0 1 1 42 34 a32 26 0 1 0 -32 -26 a22 18 0 1 1 22 18 a13 10 0 1 0 -13 -10" fill="none" stroke="${LIGHT}" stroke-width="5" stroke-linecap="round"/>` +
    `<path d="M100 58 a42 34 0 1 1 42 34" fill="none" stroke="${P.glow}" stroke-width="5" stroke-linecap="round" opacity=".55"/>` +
    `<ellipse cx="100" cy="58" rx="15" ry="9" fill="${SIL}"/><circle cx="100" cy="58" r="4.6" fill="${P.glow}"/>`,
  'drowning-chart': P => `<path d="M58 22 h72 l14 16 v58 H58 Z" fill="${LIGHT}" transform="rotate(-7 100 60)"/>` +
    `<path d="M130 22 v16 h14" fill="${P.glow}" transform="rotate(-7 100 60)"/>` +
    `<path d="M68 44 q18 -12 34 0 q16 10 30 -2 M68 62 q18 -12 34 0 M74 80 q14 -8 28 0" stroke="${P.deep}" stroke-width="2.6" fill="none" opacity=".75" transform="rotate(-7 100 60)"/>` +
    `<circle cx="52" cy="84" r="5" fill="none" stroke="${LIGHT}" stroke-width="2.2"/><circle cx="152" cy="72" r="4" fill="none" stroke="${LIGHT}" stroke-width="2.2"/><circle cx="160" cy="52" r="3" fill="none" stroke="${LIGHT}" stroke-width="2"/>`,
  'tide-drummer': P => `<path d="M58 78 a42 30 0 0 1 84 0 q-42 18 -84 0" fill="${LIGHT}"/>` +
    `<path d="M58 78 q42 18 84 0 l-8 22 q-34 12 -68 0 Z" fill="${SIL}" stroke="${P.glow}" stroke-width="2.6"/>` +
    `<path d="M72 88 q10 -8 20 0 M104 92 q10 -8 20 0" stroke="${P.glow}" stroke-width="3" fill="none" stroke-linecap="round"/>` +
    `<path d="M52 30 L88 64 M150 26 L114 62" stroke="${LIGHT}" stroke-width="5" stroke-linecap="round"/>` +
    `<circle cx="50" cy="28" r="7" fill="${P.glow}"/><circle cx="152" cy="24" r="7" fill="${P.glow}"/>`,
  'harpoon-saint': P => `<ellipse cx="100" cy="26" rx="26" ry="9" fill="none" stroke="${P.glow}" stroke-width="4"/>` +
    `<path d="M34 106 L132 40" stroke="${LIGHT}" stroke-width="6" stroke-linecap="round"/>` +
    `<path d="M132 24 L156 34 L138 56 M132 40 l-18 2 M138 48 l-14 12" stroke="${P.glow}" stroke-width="5" fill="none" stroke-linecap="round"/>` +
    `<path d="M58 88 q-18 14 -34 10 M76 76 q-10 18 -26 20" stroke="${SIL}" stroke-width="5" fill="none" stroke-linecap="round"/>`,
  'reef-herald': P => `<path d="M52 108 q-6 -34 12 -52 M52 84 q-16 -4 -22 -18 M58 66 q14 -2 20 -16" stroke="${P.glow}" stroke-width="7" fill="none" stroke-linecap="round"/>` +
    `<path d="M146 108 q6 -30 -8 -48 M146 86 q16 -6 20 -20" stroke="${SIL}" stroke-width="7" fill="none" stroke-linecap="round"/>` +
    `<path d="M84 92 Q88 58 124 44 L138 66 Q112 84 96 100 Z" fill="${LIGHT}"/>` +
    `<ellipse cx="130" cy="55" rx="13" ry="10" fill="${SIL}" transform="rotate(32 130 55)"/>` +
    `<path d="M92 84 q14 -18 34 -28" stroke="${P.deep}" stroke-width="2.6" fill="none"/>`,
  'abyssal-lancer': P => `<path d="M24 92 Q60 58 118 62 Q156 64 178 44 L172 74 Q178 96 150 102 Q84 114 40 104 Q20 100 24 92 Z" fill="${SIL}"/>` +
    `<path d="M52 104 L142 30" stroke="${LIGHT}" stroke-width="6" stroke-linecap="round"/>` +
    `<path d="M142 14 L166 26 L146 48 Z" fill="${P.glow}"/>` +
    `<circle cx="52" cy="82" r="4.6" fill="${P.glow}"/>` +
    `<path d="M120 62 q6 -22 24 -30" stroke="${SIL}" stroke-width="4" fill="none"/><circle cx="148" cy="30" r="6" fill="${P.glow}"/>`,
};

/**
 * The full scene for one card: gradient sky, suit landscape, motif.
 * Rendered into the card's art panel; the suit glyph rides as a small
 * corner mark in render.js so suits stay shape-coded too.
 */
export function cardArtScene(def) {
  const suit = SUITS[def.suit];
  const P = { glow: suit.glow, colour: suit.colour, deep: suit.deep };
  const motif = (SCENE_ART[def.id] || (() => ''))(P);
  return `<svg class="card-art" viewBox="0 0 200 118" preserveAspectRatio="xMidYMid slice" aria-hidden="true">` +
    `<defs><linearGradient id="ag-${def.id}" x1="0" y1="0" x2="0.7" y2="1">` +
    `<stop offset="0%" stop-color="${suit.colour}"/><stop offset="58%" stop-color="${suit.deep}"/>` +
    `<stop offset="100%" stop-color="#0d1526"/></linearGradient></defs>` +
    `<rect width="200" height="118" fill="url(#ag-${def.id})"/>` +
    sceneBackdrop(def, P) + motif + `</svg>`;
}

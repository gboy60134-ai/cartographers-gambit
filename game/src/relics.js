// Relics: permanent campaign treasures claimed alongside the draft
// after each keeper falls. One clear job — the catalogue of relics,
// their drawn medallion glyphs, and the "does the challenger own it"
// check every rule in state.js consults. Pure data, no DOM.

export const RELICS = {
  'brass-inkwell': {
    name: 'Brass Inkwell',
    text: 'Start every duel with +1 ink (4 ink on round one).',
    hue: '#c9a24b',
  },
  'triad-seal': {
    name: 'Triad Seal',
    text: 'A Triad sweep deals +2 extra bonus damage (5 total).',
    hue: '#e8c877',
  },
  'wide-chart-table': {
    name: 'Wide Chart Table',
    text: 'Your mulligan draws one extra chart (six fresh cards).',
    hue: '#8fe0d8',
  },
  'wardstone': {
    name: 'Wardstone',
    text: 'Gain 2 shield at the start of every round.',
    hue: '#2fa8a0',
  },
  'cartographers-lens': {
    name: "Cartographer's Lens",
    text: 'Your resonance grants +2 power instead of +1.',
    hue: '#b7a8ec',
  },
  'second-wind-flask': {
    name: 'Second Wind Flask',
    text: 'Restore 2 life at the start of every round.',
    hue: '#5fe0d2',
  },
  'counter-compass': {
    name: 'Counter Compass',
    text: 'Your counter-wheel bonus is +2 power instead of +1.',
    hue: '#ffb59f',
  },
  'surveyors-satchel': {
    name: "Surveyor's Satchel",
    text: 'Draw one extra card at the start of every round.',
    hue: '#e0654a',
  },
  'tideglass': {
    name: 'Tideglass',
    text: 'Your Lane Tide bonus is +2 power instead of +1.',
    hue: '#7fd4e8',
  },
  'rally-banner': {
    name: 'Rally Banner',
    text: 'Your Rally cards grant +2 power to lane-mates instead of +1.',
    hue: '#e8c877',
  },
  'piercing-quill': {
    name: 'Piercing Quill',
    text: 'Your Pierce cards gain +1 power (and still ignore shield).',
    hue: '#ffb59f',
  },
  'aegis-inkpot': {
    name: 'Aegis Inkpot',
    text: 'Start every duel with +3 shield.',
    hue: '#b7a8ec',
  },
};

export const RELIC_IDS = Object.keys(RELICS);

/** Does this match's challenger carry the named relic? */
export function hasRelic(G, relicId) {
  return Boolean(G) && Array.isArray(G.relics) && G.relics.includes(relicId);
}

/** Drawn medallion glyph for one relic (inline SVG, sized by caller). */
export function relicGlyph(relicId, size = 26) {
  const hue = (RELICS[relicId] || {}).hue || '#e8c877';
  const open = `<svg width="${size}" height="${size}" viewBox="0 0 48 48" fill="none" aria-hidden="true">` +
    `<circle cx="24" cy="24" r="21" fill="rgba(13,21,38,.82)" stroke="${hue}" stroke-width="2.2"/>` +
    `<circle cx="24" cy="24" r="16.5" fill="none" stroke="${hue}" stroke-width="1" stroke-dasharray="3 4" opacity=".65"/>`;
  const art = {
    'brass-inkwell': `<path d="M17 36 L19 24 h10 L31 36 Z" fill="${hue}"/><ellipse cx="24" cy="24" rx="5" ry="2" fill="#0d1526"/>` +
      `<path d="M30 12 q-8 6 -6 12" stroke="#f4e8cf" stroke-width="2.6" fill="none" stroke-linecap="round"/>`,
    'triad-seal': `<path d="M24 13 L35 33 H13 Z" fill="none" stroke="${hue}" stroke-width="3" stroke-linejoin="round"/>` +
      `<circle cx="24" cy="27" r="3.4" fill="#f4e8cf"/>`,
    'wide-chart-table': `<rect x="12" y="16" width="24" height="15" rx="2" fill="none" stroke="${hue}" stroke-width="2.6"/>` +
      `<path d="M16 26 q6 -6 12 0 q4 4 6 0 M16 31 h16" stroke="#f4e8cf" stroke-width="2" fill="none"/>`,
    'wardstone': `<path d="M24 12 L35 17 V26 Q35 34 24 38 Q13 34 13 26 V17 Z" fill="${hue}"/>` +
      `<path d="M24 18 l5 2.4 V26 q0 4.6 -5 6.6 q-5 -2 -5 -6.6 v-5.6 Z" fill="#0d1526"/>`,
    'cartographers-lens': `<circle cx="21" cy="21" r="9" fill="none" stroke="${hue}" stroke-width="3.2"/>` +
      `<path d="M28 28 L37 37" stroke="#f4e8cf" stroke-width="4" stroke-linecap="round"/>` +
      `<path d="M21 15 v12 M15 21 h12" stroke="${hue}" stroke-width="1.6" opacity=".8"/>`,
    'second-wind-flask': `<path d="M21 12 h6 M22 12 v8 L15 32 a4 4 0 0 0 4 5 h10 a4 4 0 0 0 4 -5 L26 20 v-8" fill="none" stroke="${hue}" stroke-width="2.6"/>` +
      `<path d="M18 29 q6 -4 12 0 l2 4 a3 3 0 0 1 -3 4 H19 a3 3 0 0 1 -3 -4 Z" fill="${hue}"/>`,
    'counter-compass': `<circle cx="24" cy="24" r="12" fill="none" stroke="${hue}" stroke-width="2.6"/>` +
      `<path d="M24 15 L28 24 L24 33 L20 24 Z" fill="${hue}"/><circle cx="24" cy="24" r="2.4" fill="#f4e8cf"/>`,
    'surveyors-satchel': `<rect x="13" y="19" width="22" height="17" rx="3" fill="${hue}"/>` +
      `<path d="M13 26 h22 M20 19 a4 4 0 0 1 8 0" stroke="#0d1526" stroke-width="2.4" fill="none"/>` +
      `<circle cx="24" cy="30" r="2.6" fill="#f4e8cf"/>`,
    'tideglass': `<path d="M18 12 h12 M20 12 v8 l-5 14 a4 4 0 0 0 4 6 h10 a4 4 0 0 0 4 -6 l-5 -14 v-8" fill="none" stroke="${hue}" stroke-width="2.6"/>` +
      `<path d="M16 30 q4 -4 8 0 t8 0" stroke="#f4e8cf" stroke-width="2.6" fill="none" stroke-linecap="round"/>`,
    'rally-banner': `<path d="M16 38 V12" stroke="#f4e8cf" stroke-width="3" stroke-linecap="round"/>` +
      `<path d="M16 13 h19 l-5 6 5 6 H16 Z" fill="${hue}"/><circle cx="24" cy="19" r="2.6" fill="#0d1526"/>`,
    'piercing-quill': `<path d="M34 10 Q20 16 16 34 Q30 30 36 16 Q37 12 34 10 Z" fill="${hue}"/>` +
      `<path d="M33 13 Q24 24 17 33" stroke="#0d1526" stroke-width="2" fill="none"/>` +
      `<path d="M14 38 l6 -4" stroke="#f4e8cf" stroke-width="2.6" stroke-linecap="round"/>`,
    'aegis-inkpot': `<path d="M24 11 L36 16 V26 Q36 35 24 39 Q12 35 12 26 V16 Z" fill="none" stroke="${hue}" stroke-width="2.8"/>` +
      `<path d="M24 18 c0 0 -5 6 -5 9 a5 4.6 0 0 0 10 0 c0 -3 -5 -9 -5 -9 Z" fill="${hue}"/>`,
  }[relicId] || `<circle cx="24" cy="24" r="7" fill="${hue}"/>`;
  return open + art + '</svg>';
}

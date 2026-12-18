// Rendering: every screen is built as HTML from state, then swapped in.
// Cards are parchment with a unique drawn scene per chart; the counter
// wheel, keeper signatures and relic tray are rendered from the same
// data the rules use, so what the table shows is what the game does.

import { ABILITIES, CARDS, COUNTERS, COUNTER_VERBS, COUNTER_WHEEL, SUITS, cardArtScene, contourBackdrop, inkDrop, makeInstance, suitGlyph } from './cards.js';
import { DIFFICULTIES, OPPONENTS, canMulligan, cardBonuses, cardPower, laneHasResonance, lanePower } from './state.js';
import { RELICS, relicGlyph } from './relics.js';
import { KEEPER_COUNT, isFinalKeeper } from './keepers.js';
import { tideForRound, tideLabel } from './tides.js';
import { keeperIntent } from './ai.js';
import { draftBlurb } from './draft.js';
import { isMuted } from './sound.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---- motion vocabulary: the named moves the table performs ----
   Each helper returns the class or markup one beat of animation
   needs; boot.js triggers them and style.css owns the keyframes.
   prefers-reduced-motion stills every one of them. */

/** A dealt card flips face-up into the hand with a slight overshoot. */
export function cardFlipInClass(fresh) {
  return fresh ? 'deal-in' : '';
}

/** A played card snaps up into its lane; the keeper's flips down. */
export function laneSnapClass(side, fresh) {
  return fresh ? (side === 'opp' ? 'keeper-in' : 'play-snap') : '';
}

/** The lane itself pulses brass the moment a card lands in it. */
export function laneSnapPulseClass(justPlayed) {
  return justPlayed ? 'lane-pulse' : '';
}

/** Triad shockwave: an expanding brass ring across the whole table. */
export function triadShockwaveHTML() {
  return '<div class="triad-shockwave" aria-hidden="true"><span class="shock-ring"></span><span class="shock-ring late"></span></div>';
}

/** A staged damage floater, pinned where the blow landed. */
export function damageFloaterHTML(floater) {
  return `<div class="floater staged ${floater.kind}" style="left:${floater.x}px;top:${floater.y}px">${esc(floater.text)}</div>`;
}

/** Pierce gets its own floater: the shield never even flickered. */
export function pierceFloaterText(damage) {
  return `Pierce −${damage}`;
}

/** Win-seal flourish: rotating chart-star rays, rings and sparks. */
export function winSealFlourishHTML() {
  let sparks = '';
  for (let i = 0; i < 18; i++) {
    const angle = (i / 18) * Math.PI * 2;
    const dist = 190 + (i % 3) * 46;
    sparks += `<span class="spark" style="--dx:${Math.round(Math.cos(angle) * dist)}px;--dy:${Math.round(Math.sin(angle) * dist * 0.72)}px;animation-delay:${(i % 6) * 0.14}s"></span>`;
  }
  return `<div class="win-flourish" aria-hidden="true"><span class="win-rays"></span><span class="ring r1"></span><span class="ring r2"></span>${sparks}</div>`;
}

/** The Lane Tide chip that rides the favoured lane's nameplate. */
export function tideChipHTML(G, laneIdx) {
  const tide = tideForRound(G.round);
  if (tide.lane !== laneIdx) return '';
  return `<span class="tide-chip" title="Lane Tide: ${SUITS[tide.suit].name} cards here gain +${tide.amount} power this round">${suitGlyph(tide.suit, 14, SUITS[tide.suit].glow)}${esc(tideLabel(G.round))}</span>`;
}

/** Portrait medallion: a hooded keeper silhouette in their suit colour. */
export function portrait(suit, deep, hue, size = 60) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">
    <defs><radialGradient id="pg-${suit}" cx="50%" cy="34%" r="75%">
      <stop offset="0%" stop-color="${hue}"/><stop offset="100%" stop-color="${deep}"/>
    </radialGradient></defs>
    <rect width="64" height="64" fill="url(#pg-${suit})"/>
    <circle cx="32" cy="32" r="27" fill="none" stroke="rgba(244,232,207,.35)" stroke-width="1" stroke-dasharray="3 4"/>
    <path d="M14 64 C16 48 24 44 32 44 C40 44 48 48 50 64 Z" fill="#0d1526" opacity=".88"/>
    <circle cx="32" cy="31" r="10.5" fill="#f4e8cf"/>
    <path d="M19 29 a13 13 0 0 1 26 0 l2 5 a15 8 0 0 1 -30 0 Z" fill="#0d1526" opacity=".88"/>
    <circle cx="28" cy="33" r="1.6" fill="#33270e"/><circle cx="36" cy="33" r="1.6" fill="#33270e"/>
    <path d="M28 38 q4 2.5 8 0" stroke="#8a6d2a" stroke-width="1.6" fill="none" stroke-linecap="round"/>
    <circle cx="32" cy="16" r="3.2" fill="#e8c877"/>
  </svg>`;
}

function playerPortrait(size = 60) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">
    <defs><radialGradient id="pg-you" cx="50%" cy="34%" r="75%">
      <stop offset="0%" stop-color="#2fa8a0"/><stop offset="100%" stop-color="#0f423e"/>
    </radialGradient></defs>
    <rect width="64" height="64" fill="url(#pg-you)"/>
    <circle cx="32" cy="32" r="27" fill="none" stroke="rgba(244,232,207,.35)" stroke-width="1" stroke-dasharray="3 4"/>
    <path d="M14 64 C16 48 24 44 32 44 C40 44 48 48 50 64 Z" fill="#13203c"/>
    <circle cx="32" cy="30" r="11" fill="#f4e8cf"/>
    <path d="M20 27 a12 12 0 0 1 24 0 l-2 -6 a14 9 0 0 0 -20 0 Z" fill="#c9a24b"/>
    <path d="M32 44 l-3 8 h6 Z" fill="#e8c877"/>
  </svg>`;
}

/**
 * One card. The art panel carries the chart's own scene; the suit
 * glyph rides in the corner so suits are told apart by shape as well
 * as colour. `tags` are the live bonus chips (Counter +1, Echo +2…)
 * computed by the lane from state.cardBonuses.
 */
export function cardHTML(inst, { size = 'hand', power = null, resonant = false, extraClass = '', keyHint = null, tags = [] } = {}) {
  const def = CARDS[inst.defId];
  const suit = SUITS[def.suit];
  const shownPower = power === null ? def.power : power;
  const boosted = shownPower > def.power;
  const weakened = shownPower < def.power;
  const tagHTML = tags.map(t => `<span class="bonus-tag ${t.cls}">${esc(t.text)}</span>`).join('');
  return `<div class="card ${size} ${resonant ? 'resonant' : ''} ${extraClass}" data-uid="${inst.uid}" title="${esc(def.name)} — ${suit.name}, cost ${def.cost} ink, power ${def.power}. ${esc(def.flavour)}">
    ${keyHint !== null ? `<div class="key-hint">${keyHint}</div>` : ''}
    <div class="cost-badge">${inkDrop('#1d7a73')}<span>${def.cost}</span></div>
    <div class="suit-band" style="background:${suit.colour}">${suit.name}</div>
    <div class="art">${cardArtScene(def)}<span class="art-suit" style="background:${suit.deep}">${suitGlyph(def.suit, 17, suit.glow)}</span></div>
    <div class="cname"><span class="suit-dot">${suitGlyph(def.suit, 15, suit.colour)}</span><span>${esc(def.name)}</span></div>
    <div class="ability">${ABILITIES[def.ability].text}</div>
    <div class="flavour">${esc(def.flavour)}</div>
    ${tagHTML ? `<div class="bonus-tags">${tagHTML}</div>` : ''}
    ${inst.anchored ? '<div class="anchor-tag">Anchored</div>' : ''}
    <div class="pow-badge ${boosted ? 'boosted' : ''} ${weakened ? 'weakened' : ''}" style="background:linear-gradient(180deg, ${suit.colour}, ${suit.deep})">${shownPower}</div>
  </div>`;
}

/**
 * The counter wheel as a one-line legend: Comet boils Wave, Wave
 * rusts Gear, Gear saws Bloom, Bloom roots Comet — +1 power when the
 * far side of your lane holds the suit yours beats.
 */
export function counterWheelLegend(compact = false) {
  const links = COUNTER_WHEEL.map(suit => {
    const prey = COUNTERS[suit];
    return `<span class="wheel-link">${suitGlyph(suit, 16, SUITS[suit].glow)}<b>${SUITS[suit].name}</b>` +
      `<span class="wheel-verb">${COUNTER_VERBS[suit]}</span>${suitGlyph(prey, 16, SUITS[prey].glow)}<b>${SUITS[prey].name}</b></span>`;
  }).join('<span class="wheel-dot">·</span>');
  return `<div class="counter-legend ${compact ? 'compact' : ''}" title="Counter wheel: a card gains +1 power when the opposing side of its lane holds the suit it beats">
    <span class="wheel-title">Counter wheel +1</span>${links}</div>`;
}

/** The keeper's named passive power, pinned under their portrait. */
export function keeperSignatureChip(opponent) {
  return `<div class="signature-chip" title="${esc(opponent.signature.text)}">
    <span class="sig-star">✦</span><span><b>${esc(opponent.signature.name)}</b> — ${esc(opponent.signature.text)}</span></div>`;
}

/** Owned relics as a medallion tray (empty state names the prize). */
export function relicTray(relicIds = [], label = 'Relics') {
  if (!relicIds.length) {
    return `<div class="relic-tray empty"><span class="relic-tray-label">${label}</span>
      <span class="relic-none">none yet — beat a keeper to claim one</span></div>`;
  }
  const items = relicIds.map(id =>
    `<span class="relic-item" title="${esc(RELICS[id].name)} — ${esc(RELICS[id].text)}">${relicGlyph(id, 30)}<span>${esc(RELICS[id].name)}</span></span>`).join('');
  return `<div class="relic-tray"><span class="relic-tray-label">${label}</span>${items}</div>`;
}

function lifeLine(side, label) {
  const pct = Math.max(0, Math.min(100, (side.life / side.maxLife) * 100));
  return `<div class="life-line">
    <span class="life-num" aria-label="${label} life ${side.life}">${Math.max(0, side.life)}</span>
    <div class="life-bar"><div class="life-fill" style="width:${pct}%"></div></div>
    ${side.shield > 0 ? `<span class="shield-chip">Shield ${side.shield}</span>` : ''}
  </div>`;
}

function inkPips(side) {
  let pips = '';
  for (let i = 0; i < side.inkMax; i++) {
    pips += `<span class="ink-pip">${inkDrop(i < side.ink ? '#2fa8a0' : 'rgba(169,180,204,.28)')}</span>`;
  }
  return `<div class="ink-row"><span class="ink-label">Ink</span><span class="ink-pips">${pips}</span>
    <span class="ink-num">${side.ink} / ${side.inkMax}</span></div>`;
}

/* ---------------- title ---------------- */
export function titleHTML(ui) {
  // Five real charts dealt face-up across the title — spread wide and
  // barely tilted, so every name, cost and power stays readable.
  const fanIds = ['ninth-comet', 'verdant-atlas', 'iron-standard', 'drowning-chart', 'abyssal-lancer'];
  const fan = fanIds.map((id, i) =>
    `<div class="title-fan-slot" style="--tilt:${(i - 2) * 3.5}deg;--lift:${Math.abs(i - 2) * 7}px;z-index:${i === 2 ? 5 : 3 - Math.abs(i - 2)}">${
      cardHTML(makeInstance(id), { size: 'hand', extraClass: 'title-card' })}</div>`).join('');
  const diffs = Object.entries(DIFFICULTIES).map(([id, d]) => `
    <button class="diff-card ${ui.difficulty === id ? 'sel' : ''}" data-action="difficulty" data-value="${id}">
      <h3>${d.label}</h3><p>${d.blurb}</p>
      <div class="diff-life">Keeper life ${d.oppLife} · Your life ${d.playerLife}</div>
    </button>`).join('');
  const ladder = OPPONENTS.map((o, i) =>
    `<span class="pip ${i < ui.chartsWon ? 'won' : ''}"></span><span>${esc(o.shortName)} <em>(${esc(o.signature.name)})</em></span>${i < OPPONENTS.length - 1 ? '<span>→</span>' : ''}`).join('');
  return `${contourBackdrop()}
  <div class="title-wrap">
    <div class="title-eyebrow">A brass-and-ink card duel</div>
    <h1 class="title-name">The Cartographer's <em>Gambit</em></h1>
    <div class="title-rule"><span>✦</span></div>
    <p class="title-sub">Three charted lanes. Five keepers with signature powers who will not surrender their maps.
      Spend ink, ride the counter wheel and the turning Lane Tide, rally your banners, pierce their wards,
      sweep lanes for Triads, and draft a chart <em>and</em> a relic after every keeper you beat.</p>
    <div class="title-fan">${fan}</div>
    <div class="stats-strip">48 charts · 5 keepers · 12 relics · 9 abilities</div>
    ${counterWheelLegend(true)}
    <div class="diff-row">${diffs}</div>
    <div class="title-actions">
      <button class="btn title-start" data-action="start">${ui.chartsWon > 0 ? 'Continue the Atlas' : 'Begin the Duel'}</button>
      <button class="btn ghost" data-action="help">Codex — Rules, Relics &amp; Signatures (H)</button>
    </div>
    <div class="campaign-strip">${ladder}</div>
    <div class="title-keys"><b>Click</b> a card, then a lane · <b>1–8</b> select · <b>Q W E</b> play to lane ·
      <b>X</b> mulligan · <b>Space</b> end turn · <b>H</b> codex · <b>M</b> sound</div>
  </div>
  ${ui.help ? renderCodex() : ''}`;
}

/* ---------------- table ---------------- */
function laneTags(G, laneIdx, side, inst) {
  const def = CARDS[inst.defId];
  const b = cardBonuses(G, laneIdx, side, inst);
  const tags = [];
  if (b.counter > 0) tags.push({ text: `Counter +${b.counter}`, cls: 'counter' });
  if (b.resonance > 0) tags.push({ text: `Resonance +${b.resonance}`, cls: 'resonance' });
  if (b.echo > 0) tags.push({ text: `Echo +${b.echo}`, cls: 'echo' });
  if (b.rally > 0) tags.push({ text: `RALLY +${b.rally}`, cls: 'rally' });
  if (b.tide > 0) tags.push({ text: `TIDE +${b.tide}`, cls: 'tide' });
  if (b.pierce) tags.push({ text: b.pierceBonus > 0 ? `PIERCE +${b.pierceBonus}` : 'PIERCE', cls: 'pierce' });
  if (b.signature > 0) tags.push({ text: `Tidebound +${b.signature}`, cls: 'signature' });
  if (b.signatureSap > 0) tags.push({ text: 'Undertow −1', cls: 'sapped' });
  if (b.sapped) tags.push({ text: 'Sapped −2', cls: 'sapped' });
  if (def.ability === 'surge') {
    const mine = lanePower(G, laneIdx, side, { withSurge: false });
    const theirs = lanePower(G, laneIdx, side === 'player' ? 'opp' : 'player', { withSurge: false });
    if (mine < theirs) tags.push({ text: `Surging +${side === 'opp' && isFinalKeeper(G.oppIndex) && def.suit === 'comet' ? 3 : 2}`, cls: 'surge' });
  }
  return tags;
}

function laneHTML(G, laneIdx, ui) {
  const lane = G.lanes[laneIdx];
  const mine = lanePower(G, laneIdx, 'player');
  const theirs = lanePower(G, laneIdx, 'opp');
  const resP = laneHasResonance(G, laneIdx, 'player');
  const resO = laneHasResonance(G, laneIdx, 'opp');
  const resonantUids = side => {
    const counts = {};
    for (const m of lane[side]) counts[CARDS[m.defId].suit] = (counts[CARDS[m.defId].suit] || 0) + 1;
    return new Set(lane[side].filter(m => counts[CARDS[m.defId].suit] >= 2).map(m => m.uid));
  };
  const resSetP = resonantUids('player'), resSetO = resonantUids('opp');
  const row = (side, resSet) => lane[side].length === 0
    ? `<div class="lane-empty">${side === 'player' ? 'Your cards land here' : 'The keeper answers here'}</div>`
    : lane[side].map(inst => cardHTML(inst, {
        size: 'lane-card', power: cardPower(G, laneIdx, side, inst),
        resonant: resSet.has(inst.uid),
        tags: laneTags(G, laneIdx, side, inst),
        // Your cards snap up from the hand; the keeper's flip face-up
        // as they slide down from the far side of the table.
        extraClass: laneSnapClass(side, inst.fresh),
      })).join('');
  const playable = G.phase === 'play' && G.selected !== null && lane.player.length < 4;
  const flash = ui.laneFlash && ui.laneFlash.lane === laneIdx ? ` flash-${ui.laneFlash.result}` : '';
  const justPlayed = lane.player.some(c => c.fresh) || lane.opp.some(c => c.fresh);
  return `<section class="lane ${playable ? 'playable' : ''}${flash} ${laneSnapPulseClass(justPlayed)}" data-action="lane" data-value="${laneIdx}" aria-label="${lane.name} lane">
    ${(resP || resO) ? '<div class="resonance-tag">Resonance</div>' : ''}
    <div class="lane-row">${row('opp', resSetO)}</div>
    <div class="lane-mid">
      <span class="lane-pow ${theirs > mine ? 'opp-leading' : ''}">${theirs}</span>
      <span class="lane-name"><span class="lane-title">${suitGlyph(lane.suit, 17, SUITS[lane.suit].glow)} ${lane.name}</span>${tideChipHTML(G, laneIdx)}</span>
      <span class="lane-pow ${mine > theirs ? 'leading' : ''}">${mine}</span>
    </div>
    <div class="lane-row player-side">${row('player', resSetP)}</div>
  </section>`;
}

export function tableHTML(G, ui) {
  const opp = G.opponent;
  const intent = keeperIntent(G);
  const oppBacks = G.opp.hand.map(() =>
    `<div class="card-back">${suitGlyph(opp.suit, 30, SUITS[opp.suit].glow)}</div>`).join('');
  const hand = G.player.hand.map((inst, i) => {
    const def = CARDS[inst.defId];
    const afford = def.cost <= G.player.ink && G.phase === 'play';
    const cls = [
      G.selected === inst.uid ? 'selected' : '',
      afford ? 'playable' : 'unaffordable',
      cardFlipInClass(inst.fresh),
    ].join(' ');
    return `<div class="hand-slot" data-action="hand" data-value="${inst.uid}">${
      cardHTML(inst, { size: 'hand', extraClass: cls, keyHint: i + 1 })}</div>`;
  }).join('');
  const log = G.log.slice(-9).map(e => `<div class="log-entry ${e.kind}">${e.html}</div>`).join('');
  const phaseText = {
    play: G.selected !== null ? 'Now choose a lane — Harbour, Highlands or Observatory.'
      : 'Your move: play cards with ink, then end the turn.',
    ai: `${opp.name} studies the chart…`,
    resolve: 'The lanes are read aloud…',
    over: 'The duel is decided.',
  }[G.phase];
  const stagedFloaters = (ui.floaters || []).map(damageFloaterHTML).join('');
  return `${contourBackdrop()}
  <div class="table">
    <header class="topbar">
      <div class="duelist" id="opp-box">
        <div class="medallion">${portrait(opp.suit, opp.deep, opp.hue)}</div>
        <div class="who"><h2>${esc(opp.name)}</h2><div class="role">${esc(opp.role)}</div>
        ${lifeLine(G.opp, 'Opponent')}
        <div class="chip-row">
          <div class="intent-chip" title="The keeper's tell: where their hand is heaviest">${suitGlyph(intent.suit || opp.suit, 14, SUITS[intent.suit || opp.suit].glow)}<span>Intent: ${esc(intent.text)}</span></div>
          ${keeperSignatureChip(opp)}
        </div></div>
      </div>
      <div class="opp-hand" aria-label="Opponent hand, ${G.opp.hand.length} cards">${oppBacks}</div>
      <div class="top-meta">
        <div class="charts"><div class="n">${G.chartsWon} / ${KEEPER_COUNT}</div><div class="lbl">Charts won</div></div>
        <div class="charts"><div class="n">${G.round}</div><div class="lbl">Round</div></div>
        <button class="icon-btn" data-action="mute" title="Sound (M)">${isMuted() ? '✕' : '♪'}</button>
        <button class="icon-btn" data-action="help" title="Codex (H)">?</button>
      </div>
    </header>
    <div class="lanes-wrap">
      ${counterWheelLegend(true)}
      ${ui.shockwave ? triadShockwaveHTML() : ''}
      ${ui.ribbon ? `<div class="combo-ribbon">${esc(ui.ribbon)}</div>` : ''}
      <div class="lanes">${[0, 1, 2].map(i => laneHTML(G, i, ui)).join('')}</div>
    </div>
    <aside class="log-rail">
      <h3><span>Battle Log</span><span>${esc(DIFFICULTIES[G.difficulty].label)}</span></h3>
      <div class="log-list">${log}</div>
    </aside>
    <footer class="bottombar">
      <div class="player-box" id="player-box">
        <div class="duelist" style="min-width:0">
          <div class="medallion">${playerPortrait()}</div>
          <div class="who"><h2>You, the Challenger</h2><div class="role">Would-be atlas binder</div>
          ${lifeLine(G.player, 'Your')}</div>
        </div>
        ${inkPips(G.player)}
        ${relicTray(G.relics)}
      </div>
      <div class="hand-zone"><div class="hand-fan ${G.player.hand.length > 6 ? 'many' : ''}">${hand || '<div class="lane-empty">Your hand is empty — end the turn.</div>'}</div></div>
      <div class="turn-box">
        <div class="deck-counts">Your deck <b>${G.player.deck.length}</b> · discard <b>${G.player.discard.length}</b><br>
          Keeper deck <b>${G.opp.deck.length}</b> · hand <b>${G.opp.hand.length}</b></div>
        <div class="phase-line">${phaseText}</div>
        ${canMulligan(G) ? '<button class="btn ghost small mulligan-btn" data-action="mulligan" title="Send this hand back and draw fresh charts (X)">Mulligan — redraw hand (X)</button>' : ''}
        <button class="btn end-turn" data-action="end-turn" ${G.phase !== 'play' ? 'disabled' : ''}>End Turn ⏎</button>
      </div>
    </footer>
  </div>
  ${stagedFloaters}
  ${ui.banner ? `<div class="banner"><div class="big">${esc(ui.banner.big)}</div><div class="sub">${esc(ui.banner.sub)}</div></div>` : ''}
  ${ui.help ? renderCodex() : ''}`;
}

/* ---------------- codex ---------------- */
export function renderCodex() {
  const abilityRows = ['surge', 'ward', 'siphon', 'chart', 'anchor', 'sap', 'echo', 'rally', 'pierce']
    .map(id => `<li>${ABILITIES[id].text}</li>`).join('');
  const relicRows = Object.entries(RELICS).map(([id, r]) =>
    `<li class="codex-relic">${relicGlyph(id, 30)}<span><b>${esc(r.name)}</b> — ${esc(r.text)}</span></li>`).join('');
  const signatureRows = OPPONENTS.map(o =>
    `<li><b>${esc(o.name)}</b> · <b>${esc(o.signature.name)}</b> — ${esc(o.signature.text)}</li>`).join('');
  return `<div class="overlay" data-action="close-help">
    <div class="panel codex" role="dialog" aria-label="Codex: how to play">
      <h2>The Cartographer's Codex</h2>
      <div class="codex-grid">
        <div>
          <h3>The duel</h3>
          <p>Win five charts from five keepers. Each round you spend <b>ink</b> (3 at first, +1 a round,
          to 8) to play cards into the <b>Harbour</b>, <b>Highlands</b> and <b>Observatory</b> lanes.
          The keeper answers, then every lane is read: the stronger side deals the difference as damage.
          48 charts in the catalogue, twelve per suit; each deck is dealt 36 of them, nine per suit.</p>
          <h3>Lane Tides</h3>
          <p>Every round the <b>Lane Tide</b> favours one suit in one lane: those cards gain <b>+1 power</b>
          there. The tide steps east and walks the counter wheel each round — the chip on the lane
          nameplate names it, so plan a round ahead.</p>
          <h3>Counter wheel &amp; resonance</h3>
          ${counterWheelLegend(true)}
          <p>A card gains <b>+1 Counter</b> when the far side of its lane holds the suit it beats.
          Two or more cards of one suit in a lane each gain <b>+1 Resonance</b>. Both stack.</p>
          <h3>Abilities</h3>
          <ul>${abilityRows}</ul>
          <h3>Lane combos</h3>
          <p><b>Triad</b> — sweep unbeaten (win two lanes, lose none; all three is best) for 3 bonus damage.
          <b>Charted Pair</b> — win two, drop the third, draw a card.</p>
                  <h3>Controls</h3>
          <p><span class="kbd">Click</span> card then lane, or <span class="kbd">1</span>–<span class="kbd">8</span> select and
          <span class="kbd">Q</span><span class="kbd">W</span><span class="kbd">E</span> play.
          <span class="kbd">X</span> mulligan, <span class="kbd">Space</span> ends the turn, <span class="kbd">H</span> this codex,
          <span class="kbd">P</span>/<span class="kbd">Esc</span> pause, <span class="kbd">M</span> sound.</p>
        </div>
        <div>
          <h3>Keeper signatures</h3>
          <ul>${signatureRows}</ul>
          <h3>Relics — draft one after each keeper</h3>
          <ul class="codex-relics">${relicRows}</ul>
          <h3>Draft, mulligan &amp; the tell</h3>
          <p>Beat a keeper and draft <b>one of three charts</b> into your deck <b>and one of three relics</b>
          into your campaign. Before your first play you may <b>mulligan</b> once. The <b>Intent</b> chip
          names the lane the keeper's hand leans toward; shore it up, or bait it.</p>
        </div>
      </div>
      <div class="panel-btns"><button class="btn" data-action="close-help">Back to the Table</button></div>
    </div>
  </div>`;
}

/** Back-compat alias: the help overlay is the codex now. */
export const helpHTML = renderCodex;

/* ---------------- draft / reward picker ---------------- */
/**
 * The between-duels reward: choose one of three charts for the deck
 * and one of three relics for the campaign. Shown on the win screen
 * itself (so the prize is visible the moment a chart falls) and on
 * the standalone draft screen.
 */
export function rewardPickerHTML(G, ui, { compact = false } = {}) {
  const cards = (ui.draftChoices || []).map((defId, i) => `
    <button class="draft-pick ${ui.draftCard === defId ? 'chosen' : ''}" data-action="draft-pick" data-value="${defId}" style="--tilt:${(i - 1) * 2.5}deg">
      ${cardHTML(makeInstance(defId), { size: 'hand', extraClass: 'draft-card' })}
      <span class="draft-pick-label">${ui.draftCard === defId ? '✓ ' : ''}Draft ${esc(CARDS[defId].name)}</span>
    </button>`).join('');
  const relics = (ui.relicChoices || []).map(relicId => `
    <button class="relic-pick ${ui.draftRelic === relicId ? 'chosen' : ''}" data-action="relic-pick" data-value="${relicId}">
      ${relicGlyph(relicId, 44)}
      <span class="relic-pick-text"><b>${ui.draftRelic === relicId ? '✓ ' : ''}${esc(RELICS[relicId].name)}</b>
      <span>${esc(RELICS[relicId].text)}</span></span>
    </button>`).join('');
  return `<div class="reward-picker ${compact ? 'compact' : ''}">
    <div class="reward-col">
      <div class="reward-head">Draft a chart for your deck</div>
      <div class="draft-row">${cards}</div>
    </div>
    <div class="reward-col relic-col">
      <div class="reward-head">Claim a relic for the campaign</div>
      <div class="relic-choices">${relics}</div>
      ${relicTray(ui.relics || G.relics || [], 'Relics owned')}
    </div>
  </div>`;
}

export function draftHTML(G, ui) {
  const next = OPPONENTS[Math.min(G.oppIndex + 1, KEEPER_COUNT - 1)];
  const ready = ui.draftCard && ui.draftRelic;
  return `${contourBackdrop()}
  <div class="draft-wrap">
    <div class="title-eyebrow">The keeper's toll</div>
    <h1 class="draft-title">Draft a Chart, <em>Claim a Relic</em></h1>
    <p class="end-sub">${esc(draftBlurb(G.oppIndex))}</p>
    ${rewardPickerHTML(G, ui)}
    <div class="next-keeper">
      <div class="medallion">${portrait(next.suit, next.deep, next.hue, 60)}</div>
      <div class="next-keeper-text">
        <div class="role">Next at the table</div>
        <h2>${esc(next.name)}</h2>
        <p>${esc(next.intro)}</p>
        ${keeperSignatureChip(next)}
      </div>
    </div>
    <div class="end-btns">
      <button class="btn" data-action="next" ${ready ? '' : 'disabled'}>Face ${esc(next.name.split(' ').slice(-1)[0])} →</button>
    </div>
    <div class="title-keys"><b>1</b> <b>2</b> <b>3</b> draft a chart · <b>4</b> <b>5</b> <b>6</b> claim a relic · both ride into every duel still to come</div>
  </div>
  ${ui.help ? renderCodex() : ''}`;
}

/* ---------------- end screens ---------------- */
const CHART_FAN = [
  ['drowning-chart', 'reef-herald', 'harpoon-saint'],
  ['elder-rootkeep', 'verdant-atlas', 'briar-banner'],
  ['iron-standard', 'clockwork-levi', 'rivet-lancer'],
  ['abyssal-lancer', 'drowning-chart', 'tide-drummer'],
  ['ninth-comet', 'starlight-banner', 'dawn-lance'],
];

export function endHTML(G, ui) {
  const won = G.screen === 'win';
  const opp = G.opponent;
  const atlasDone = won && isFinalKeeper(G.oppIndex);
  const next = won && !atlasDone ? OPPONENTS[G.oppIndex + 1] : null;
  const accuracy = G.stats.lanesWon + G.stats.lanesLost > 0
    ? Math.round((G.stats.lanesWon / (G.stats.lanesWon + G.stats.lanesLost)) * 100) : 0;
  const title = atlasDone ? 'The Atlas Is <em>Bound</em>'
    : won ? 'Chart <em>Claimed</em>' : 'The Chart <em>Slips Away</em>';
  const sub = atlasDone
    ? 'Harbour, Highland, Foundry, Deepwater and Observatory — all five charts are yours. The map-room falls silent, then applauds with compass needles.'
    : won ? `${opp.name} bows and surrenders the ${opp.chart} chart (${G.chartsWon} / ${KEEPER_COUNT}). Draft a chart and claim a relic before ${next.name} takes the far side.`
    : `“${opp.taunt}” — ${opp.name}`;
  const stats = [
    [G.chartsWon + ' / ' + KEEPER_COUNT, 'Charts claimed'],
    [G.round, 'Rounds duelled'],
    [G.stats.dealt, 'Damage dealt'],
    [accuracy + '%', 'Lanes won'],
    [G.stats.triads || 0, 'Triads swept'],
    [G.stats.counters || 0, 'Counters landed'],
  ].map(([v, k]) => `<div class="stat-box"><div class="v">${v}</div><div class="k">${k}</div></div>`).join('');
  // A win that still has keepers ahead shows the reward draft right
  // here; the atlas win and the loss fan the keeper's own charts.
  const showDraft = won && !atlasDone && (ui.draftChoices || []).length > 0;
  const fan = CHART_FAN[G.oppIndex].map((id, i) =>
    `<div class="end-fan-slot" style="--tilt:${(i - 1) * 5}deg;--lift:${Math.abs(i - 1) * 8}px;z-index:${i === 1 ? 4 : 2}">${
      cardHTML(makeInstance(id), { size: 'hand', extraClass: won ? 'end-card' : 'end-card dimmed' })}</div>`).join('');
  const ready = ui.draftCard && ui.draftRelic;
  const sidePanel = showDraft
    ? `<div class="next-keeper compact-keeper">
        <div class="medallion">${portrait(next.suit, next.deep, next.hue, 60)}</div>
        <div class="next-keeper-text">
          <div class="role">Next at the table</div>
          <h2>${esc(next.name)}</h2>
          ${keeperSignatureChip(next)}
        </div>
      </div>`
    : won
      ? `<div class="next-keeper atlas-note">
          <div class="medallion">${playerPortrait(60)}</div>
          <div class="next-keeper-text">
            <div class="role">Atlas binder</div>
            <h2>You, the Challenger</h2>
            <p>Five keepers beaten${ui.bonusCards && ui.bonusCards.length ? `, ${ui.bonusCards.length} drafted chart${ui.bonusCards.length > 1 ? 's' : ''} in the deck that did it` : ''}. Bind a new atlas whenever you are ready.</p>
            ${relicTray(ui.relics || [], 'Relics carried')}
          </div>
        </div>`
      : `<div class="next-keeper">
          <div class="medallion">${portrait(opp.suit, opp.deep, opp.hue, 60)}</div>
          <div class="next-keeper-text">
            <div class="role">Still holding the chart</div>
            <h2>${esc(opp.name)}</h2>
            <p>Watch the Intent chip, counter their suit on the wheel, and sweep a Triad to turn the duel.</p>
            ${keeperSignatureChip(opp)}
            ${relicTray(ui.relics || G.relics || [], 'Relics carried')}
          </div>
        </div>`;
  const buttons = showDraft
    ? `<button class="btn" data-action="next" ${ready ? '' : 'disabled'}>${ready ? `Face ${esc(next.name.split(' ').slice(-1)[0])} →` : 'Pick a chart + a relic'}</button><button class="btn ghost" data-action="rematch">Rematch</button>`
    : won
      ? `<button class="btn" data-action="restart">Bind a New Atlas</button><button class="btn ghost" data-action="title">Title Screen</button>`
      : `<button class="btn" data-action="rematch">Retry the Duel</button><button class="btn ghost" data-action="title">Title Screen</button>`;
  return `${contourBackdrop()}
  <div class="end-wrap ${showDraft ? 'with-draft' : ''}">
    ${won ? winSealFlourishHTML() : ''}
    <div class="end-head">
      <div class="end-seal" style="background:radial-gradient(circle at 50% 35%, ${opp.hue}, ${opp.deep})">
        ${suitGlyph(opp.suit, 66, '#f4e8cf')}
      </div>
      <div class="end-head-text">
        <h1 class="end-title ${won ? '' : 'loss'}">${title}</h1>
        <p class="end-sub">${esc(sub)}</p>
      </div>
    </div>
    ${showDraft ? rewardPickerHTML(G, ui, { compact: true }) : `<div class="end-fan">${fan}</div>`}
    <div class="stat-grid">${stats}</div>
    ${sidePanel}
    <div class="end-btns">${buttons}</div>
    <div class="title-keys">${showDraft ? '<b>1</b> <b>2</b> <b>3</b> chart · <b>4</b> <b>5</b> <b>6</b> relic · ' : ''}<b>R</b> rematch · <b>M</b> sound</div>
  </div>
  ${ui.help ? renderCodex() : ''}`;
}

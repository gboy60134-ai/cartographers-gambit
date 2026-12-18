// Rendering: every screen is built as HTML from state, then swapped in.
// Cards are parchment with a suit-coloured art panel and a drawn glyph;
// portraits are small SVG medallions, one per keeper.

import { ABILITIES, CARDS, SUITS, contourBackdrop, inkDrop, makeInstance, suitGlyph } from './cards.js';
import { DIFFICULTIES, OPPONENTS, canMulligan, cardPower, laneHasResonance, lanePower } from './state.js';
import { keeperIntent } from './ai.js';
import { draftBlurb } from './draft.js';
import { isMuted } from './sound.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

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

export function cardHTML(inst, { size = 'hand', power = null, resonant = false, extraClass = '', keyHint = null } = {}) {
  const def = CARDS[inst.defId];
  const suit = SUITS[def.suit];
  const shownPower = power === null ? def.power : power;
  const boosted = shownPower > def.power;
  const artBg = `background:radial-gradient(circle at 50% 38%, ${suit.glow}55, transparent 62%),` +
    `repeating-radial-gradient(circle at 50% 46%, transparent 0 13px, rgba(244,232,207,.13) 13px 14px),` +
    `linear-gradient(160deg, ${suit.colour}, ${suit.deep})`;
  return `<div class="card ${size} ${resonant ? 'resonant' : ''} ${extraClass}" data-uid="${inst.uid}" title="${esc(def.name)} — ${suit.name}, cost ${def.cost} ink, power ${def.power}">
    ${keyHint !== null ? `<div class="key-hint">${keyHint}</div>` : ''}
    <div class="cost-badge">${inkDrop('#1d7a73')}<span>${def.cost}</span></div>
    <div class="suit-band" style="background:${suit.colour}">${suit.name}</div>
    <div class="art" style="${artBg}">${suitGlyph(def.suit, size === 'hand' ? 62 : 46)}</div>
    <div class="cname"><span class="suit-dot">${suitGlyph(def.suit, 15, suit.colour)}</span><span>${esc(def.name)}</span></div>
    <div class="ability">${ABILITIES[def.ability].text}</div>
    <div class="flavour">${esc(def.flavour)}</div>
    ${inst.anchored ? '<div class="anchor-tag">Anchored</div>' : ''}
    ${def.ability === 'surge' && boosted ? '<div class="surge-tag">Surging +2</div>' : ''}
    <div class="pow-badge ${boosted ? 'boosted' : ''}" style="background:linear-gradient(180deg, ${suit.colour}, ${suit.deep})">${shownPower}</div>
  </div>`;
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
  // A fanned opening hand, dealt face-up on the title screen itself:
  // five real charts, one per suit plus the brass meridian, so the
  // game reads as a card game before a single duel starts.
  const fanIds = ['ninth-comet', 'verdant-atlas', 'brass-meridian', 'drowning-chart', 'clockwork-levi'];
  const fan = fanIds.map((id, i) =>
    `<div class="title-fan-slot" style="--tilt:${(i - 2) * 7}deg;--lift:${Math.abs(i - 2) * 10}px;z-index:${i === 2 ? 5 : 3 - Math.abs(i - 2)}">${
      cardHTML(makeInstance(id), { size: 'hand', extraClass: 'title-card' })}</div>`).join('');
  const diffs = Object.entries(DIFFICULTIES).map(([id, d]) => `
    <button class="diff-card ${ui.difficulty === id ? 'sel' : ''}" data-action="difficulty" data-value="${id}">
      <h3>${d.label}</h3><p>${d.blurb}</p>
      <div class="diff-life">Keeper life ${d.oppLife} · Your life ${d.playerLife}</div>
    </button>`).join('');
  const ladder = OPPONENTS.map((o, i) =>
    `<span class="pip ${i < ui.chartsWon ? 'won' : ''}"></span><span>${esc(o.name)}</span>${i < 2 ? '<span>→</span>' : ''}`).join('');
  return `${contourBackdrop()}
  <div class="title-wrap">
    <div class="title-eyebrow">A brass-and-ink card duel</div>
    <h1 class="title-name">The Cartographer's<br><em>Gambit</em></h1>
    <div class="title-rule"><span>✦</span></div>
    <p class="title-sub">Three charted lanes. Three keepers who will not surrender their maps.
      Spend ink, match suits for resonance, sweep lanes for Triads, and draft a new chart after every keeper you beat.</p>
    <div class="title-fan">${fan}</div>
    <div class="diff-row">${diffs}</div>
    <button class="btn title-start" data-action="start">${ui.chartsWon > 0 ? 'Continue the Atlas' : 'Begin the Duel'}</button>
    <div class="campaign-strip">${ladder}</div>
    <div class="title-keys"><b>Click</b> a card, then a lane · <b>1–8</b> select · <b>Q W E</b> play to lane ·
      <b>X</b> mulligan · <b>Space</b> end turn · <b>H</b> help · <b>M</b> sound</div>
  </div>`;
}

/* ---------------- table ---------------- */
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
        // Your cards deal up from the hand; the keeper's flip face-up
        // as they slide down from the far side of the table.
        extraClass: inst.fresh ? (side === 'opp' ? 'keeper-in' : 'deal-in') : '',
      })).join('');
  const playable = G.phase === 'play' && G.selected !== null && lane.player.length < 4;
  const flash = ui.laneFlash && ui.laneFlash.lane === laneIdx ? ` flash-${ui.laneFlash.result}` : '';
  return `<section class="lane ${playable ? 'playable' : ''}${flash}" data-action="lane" data-value="${laneIdx}" aria-label="${lane.name} lane">
    ${(resP || resO) ? '<div class="resonance-tag">Resonance +1</div>' : ''}
    <div class="lane-row">${row('opp', resSetO)}</div>
    <div class="lane-mid">
      <span class="lane-pow ${theirs > mine ? 'opp-leading' : ''}">${theirs}</span>
      <span class="lane-name">${suitGlyph(lane.suit, 17, SUITS[lane.suit].glow)} ${lane.name}</span>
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
      inst.fresh ? 'deal-in' : '',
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
  return `${contourBackdrop()}
  <div class="table">
    <header class="topbar">
      <div class="duelist" id="opp-box">
        <div class="medallion">${portrait(opp.suit, opp.deep, opp.hue)}</div>
        <div class="who"><h2>${esc(opp.name)}</h2><div class="role">${esc(opp.role)}</div>
        ${lifeLine(G.opp, 'Opponent')}
        <div class="intent-chip" title="The keeper's tell: where their hand is heaviest">${suitGlyph(intent.suit || opp.suit, 14, SUITS[intent.suit || opp.suit].glow)}<span>Intent: ${esc(intent.text)}</span></div></div>
      </div>
      <div class="opp-hand" aria-label="Opponent hand, ${G.opp.hand.length} cards">${oppBacks}</div>
      <div class="top-meta">
        <div class="charts"><div class="n">${G.chartsWon} / 3</div><div class="lbl">Charts won</div></div>
        <div class="charts"><div class="n">${G.round}</div><div class="lbl">Round</div></div>
        <button class="icon-btn" data-action="mute" title="Sound (M)">${isMuted() ? '✕' : '♪'}</button>
        <button class="icon-btn" data-action="help" title="Help (H)">?</button>
      </div>
    </header>
    <div class="lanes-wrap"><div class="lanes">${[0, 1, 2].map(i => laneHTML(G, i, ui)).join('')}</div></div>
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
      </div>
      <div class="hand-zone"><div class="hand-fan">${hand || '<div class="lane-empty">Your hand is empty — end the turn.</div>'}</div></div>
      <div class="turn-box">
        <div class="deck-counts">Your deck <b>${G.player.deck.length}</b> · discard <b>${G.player.discard.length}</b><br>
          Keeper deck <b>${G.opp.deck.length}</b> · hand <b>${G.opp.hand.length}</b></div>
        <div class="phase-line">${phaseText}</div>
        ${canMulligan(G) ? '<button class="btn ghost small mulligan-btn" data-action="mulligan" title="Send this hand back and draw five fresh charts (X)">Mulligan — redraw hand (X)</button>' : ''}
        <button class="btn end-turn" data-action="end-turn" ${G.phase !== 'play' ? 'disabled' : ''}>End Turn ⏎</button>
      </div>
    </footer>
  </div>
  ${ui.banner ? `<div class="banner"><div class="big">${esc(ui.banner.big)}</div><div class="sub">${esc(ui.banner.sub)}</div></div>` : ''}
  ${ui.help ? helpHTML() : ''}`;
}

export function helpHTML() {
  return `<div class="overlay" data-action="close-help">
    <div class="panel" role="dialog" aria-label="How to play">
      <h2>How the Gambit Is Played</h2>
      <h3>The duel</h3>
      <p>Win three charts from three keepers. Each round you spend <b>ink</b> (3 at first, +1 a round,
      to 8) to play cards into the <b>Harbour</b>, <b>Highlands</b> and <b>Observatory</b> lanes.
      The keeper answers, then every lane is read: the stronger side deals the difference as damage.
      Reduce the keeper to 0 life before they do the same to you.</p>
      <h3>Resonance, combos &amp; abilities</h3>
      <ul>
        <li><b>Resonance</b> — two or more cards of one suit in a lane each gain +1 power.</li>
        <li><b>Triad</b> — sweep the table unbeaten (win two lanes, lose none; all three is best) for 3 bonus damage.
            <b>Charted Pair</b> — win two lanes but drop the third, and draw a card.</li>
        <li><b>Surge</b> +2 while its lane is behind · <b>Ward</b> +3 shield · <b>Siphon</b> heal 2 ·
            <b>Chart</b> draw a card · <b>Anchor</b> holds the lane for one more round.</li>
      </ul>
      <h3>Draft, mulligan &amp; the keeper's tell</h3>
      <p>Beat a keeper and you <b>draft</b> one of three charts into your deck for the duels ahead.
      Before your first play you may <b>mulligan</b> once — send the opening hand back for five fresh charts.
      The <b>Intent</b> chip by the keeper's portrait names the lane their hand leans toward; shore it up, or bait it.</p>
      <h3>Controls</h3>
      <p><span class="kbd">Click</span> card then lane, or <span class="kbd">1</span>–<span class="kbd">8</span> select and
      <span class="kbd">Q</span><span class="kbd">W</span><span class="kbd">E</span> play.
      <span class="kbd">X</span> mulligan, <span class="kbd">Space</span> ends the turn, <span class="kbd">H</span> this help,
      <span class="kbd">P</span>/<span class="kbd">Esc</span> pause, <span class="kbd">M</span> sound.</p>
      <div class="panel-btns"><button class="btn" data-action="close-help">Back to the Table</button></div>
    </div>
  </div>`;
}

/* ---------------- draft screen ---------------- */
export function draftHTML(G, ui) {
  const next = OPPONENTS[Math.min(G.oppIndex + 1, 2)];
  const offered = (ui.draftChoices || []).map((defId, i) => `
    <button class="draft-pick" data-action="draft-pick" data-value="${defId}" style="--tilt:${(i - 1) * 4}deg">
      ${cardHTML(makeInstance(defId), { size: 'hand', extraClass: 'draft-card' })}
      <span class="draft-pick-label">Draft ${esc(CARDS[defId].name)}</span>
    </button>`).join('');
  return `${contourBackdrop()}
  <div class="draft-wrap">
    <div class="title-eyebrow">The keeper's toll</div>
    <h1 class="draft-title">Draft a Chart for <em>Your Deck</em></h1>
    <p class="end-sub">${esc(draftBlurb(G.oppIndex))}</p>
    <div class="draft-row">${offered}</div>
    <div class="next-keeper">
      <div class="medallion">${portrait(next.suit, next.deep, next.hue, 60)}</div>
      <div class="next-keeper-text">
        <div class="role">Next at the table</div>
        <h2>${esc(next.name)}</h2>
        <p>${esc(next.intro)}</p>
      </div>
    </div>
    <div class="title-keys"><b>1</b> <b>2</b> <b>3</b> or click to draft · the card joins your deck for every duel still to come</div>
  </div>
  ${ui.help ? helpHTML() : ''}`;
}

/* ---------------- end screens ---------------- */
const CHART_FAN = [
  ['drowning-chart', 'verdant-atlas', 'ninth-comet'],
  ['harbour-siren', 'elder-rootkeep', 'starfall-scribe'],
  ['coral-dread', 'mossbound-giant', 'meteor-ledger'],
];

function winFlourish() {
  // Pure-CSS celebration: two expanding brass rings and a ring of
  // sparks flung outward from the seal, staggered by index.
  let sparks = '';
  for (let i = 0; i < 18; i++) {
    const angle = (i / 18) * Math.PI * 2;
    const dist = 190 + (i % 3) * 46;
    sparks += `<span class="spark" style="--dx:${Math.round(Math.cos(angle) * dist)}px;--dy:${Math.round(Math.sin(angle) * dist * 0.72)}px;animation-delay:${(i % 6) * 0.14}s"></span>`;
  }
  return `<div class="win-flourish" aria-hidden="true"><span class="ring r1"></span><span class="ring r2"></span>${sparks}</div>`;
}

export function endHTML(G, ui) {
  const won = G.screen === 'win';
  const opp = G.opponent;
  const atlasDone = won && G.oppIndex === 2;
  const next = won && !atlasDone ? OPPONENTS[G.oppIndex + 1] : null;
  const accuracy = G.stats.lanesWon + G.stats.lanesLost > 0
    ? Math.round((G.stats.lanesWon / (G.stats.lanesWon + G.stats.lanesLost)) * 100) : 0;
  const title = atlasDone ? 'The Atlas Is <em>Bound</em>'
    : won ? 'Chart <em>Claimed</em>' : 'The Chart <em>Slips Away</em>';
  const sub = atlasDone
    ? 'Harbour, Highlands and Observatory — all three charts are yours. The map-room falls silent, then applauds with compass needles.'
    : won ? `${opp.name} bows and surrenders the ${['Harbour', 'Highland', 'Observatory'][G.oppIndex]} chart. ${3 - G.chartsWon} still to win — and a draft pick waits before the next duel.`
    : `“${opp.taunt}” — ${opp.name}`;
  const stats = [
    [G.chartsWon + ' / 3', 'Charts claimed'],
    [G.round, 'Rounds duelled'],
    [G.stats.dealt, 'Damage dealt'],
    [accuracy + '%', 'Lanes won'],
    [G.stats.triads || 0, 'Triads swept'],
    [G.stats.pairs || 0, 'Charted Pairs'],
  ].map(([v, k]) => `<div class="stat-box"><div class="v">${v}</div><div class="k">${k}</div></div>`).join('');
  // The claimed chart, fanned: three charts of the beaten keeper's
  // waters on a win; on a loss the same fan sits dimmed under the
  // keeper who kept it.
  const fan = CHART_FAN[G.oppIndex].map((id, i) =>
    `<div class="end-fan-slot" style="--tilt:${(i - 1) * 9}deg;--lift:${Math.abs(i - 1) * 12}px;z-index:${i === 1 ? 4 : 2}">${
      cardHTML(makeInstance(id), { size: 'hand', extraClass: won ? 'end-card' : 'end-card dimmed' })}</div>`).join('');
  const sidePanel = next
    ? `<div class="next-keeper">
        <div class="medallion">${portrait(next.suit, next.deep, next.hue, 60)}</div>
        <div class="next-keeper-text">
          <div class="role">Next at the table — after your draft</div>
          <h2>${esc(next.name)}</h2>
          <p>${esc(next.role)}. Draft one of three charts into your deck, then face them.</p>
        </div>
      </div>`
    : won
      ? `<div class="next-keeper atlas-note">
          <div class="medallion">${playerPortrait(60)}</div>
          <div class="next-keeper-text">
            <div class="role">Atlas binder</div>
            <h2>You, the Challenger</h2>
            <p>Three keepers beaten${ui.bonusCards && ui.bonusCards.length ? `, ${ui.bonusCards.length} drafted chart${ui.bonusCards.length > 1 ? 's' : ''} in the deck that did it` : ''}. Bind a new atlas whenever you are ready.</p>
          </div>
        </div>`
      : `<div class="next-keeper">
          <div class="medallion">${portrait(opp.suit, opp.deep, opp.hue, 60)}</div>
          <div class="next-keeper-text">
            <div class="role">Still holding the chart</div>
            <h2>${esc(opp.name)}</h2>
            <p>Watch the Intent chip, mulligan a weak opening, and sweep a Triad to turn the duel.</p>
          </div>
        </div>`;
  const buttons = won && !atlasDone
    ? `<button class="btn" data-action="next">Draft, Then Next Keeper →</button><button class="btn ghost" data-action="rematch">Rematch</button>`
    : won
      ? `<button class="btn" data-action="restart">Bind a New Atlas</button><button class="btn ghost" data-action="title">Title Screen</button>`
      : `<button class="btn" data-action="rematch">Retry the Duel</button><button class="btn ghost" data-action="title">Title Screen</button>`;
  return `${contourBackdrop()}
  <div class="end-wrap">
    ${won ? winFlourish() : ''}
    <div class="end-head">
      <div class="end-seal" style="background:radial-gradient(circle at 50% 35%, ${opp.hue}, ${opp.deep})">
        ${suitGlyph(opp.suit, 66, '#f4e8cf')}
      </div>
      <div class="end-head-text">
        <h1 class="end-title ${won ? '' : 'loss'}">${title}</h1>
        <p class="end-sub">${esc(sub)}</p>
      </div>
    </div>
    <div class="end-fan">${fan}</div>
    <div class="stat-grid">${stats}</div>
    ${sidePanel}
    <div class="end-btns">${buttons}</div>
    <div class="title-keys"><b>R</b> rematch · <b>N</b> next keeper · <b>M</b> sound</div>
  </div>
  ${ui.help ? helpHTML() : ''}`;
}

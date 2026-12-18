// Boot and game flow: input, turn sequencing, banners and floaters.
// The rules live in state.js, the keepers in ai.js, the pixels in render.js.

import { CARDS } from './cards.js';
import { applyLaneCombos, checkEnd, createMatch, finishRound, mulligan, playCard, resolveLane } from './state.js';
import { planKeeperTurn } from './ai.js';
import { applyDraftPick, draftChoicesFor } from './draft.js';
import { draftHTML, endHTML, tableHTML, titleHTML } from './render.js';
import { isMuted, setMuted, sfx } from './sound.js';
import { stageShot } from './tableau.js';

const stage = document.getElementById('stage');
const status = document.getElementById('status');
const wait = ms => new Promise(r => setTimeout(r, ms));

let screen = 'title';
let G = null;
// Campaign state lives here between duels: charts claimed and the
// cards drafted after each keeper, which ride into the next deck.
const ui = { difficulty: 'cartographer', chartsWon: 0, bonusCards: [], draftChoices: null, help: false, banner: null, laneFlash: null };
let busy = false; // true while the keeper plays or lanes resolve

function fitStage() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 800);
  stage.style.transform = `scale(${scale})`;
}
window.addEventListener('resize', fitStage);
fitStage();

function render() {
  if (screen === 'title') stage.innerHTML = titleHTML(ui);
  else if (screen === 'table') stage.innerHTML = tableHTML(G, ui);
  else if (screen === 'draft') stage.innerHTML = draftHTML(G, ui);
  else stage.innerHTML = endHTML(G, ui);
  if (G) {
    for (const side of ['player', 'opp']) {
      for (const c of G[side].hand) c.fresh = false;
    }
    for (const lane of G.lanes) for (const side of ['player', 'opp']) {
      for (const c of lane[side]) c.fresh = false;
    }
  }
}

function announce(text) { status.textContent = text; }

async function showBanner(big, sub, ms = 1500) {
  ui.banner = { big, sub };
  sfx.banner();
  render();
  await wait(ms);
  ui.banner = null;
  render();
}

function floater(anchorId, text, kind) {
  const anchor = document.getElementById(anchorId);
  if (!anchor) return;
  const stageRect = stage.getBoundingClientRect();
  const rect = anchor.getBoundingClientRect();
  const scale = stageRect.width / 1280;
  const el = document.createElement('div');
  el.className = `floater ${kind}`;
  el.textContent = text;
  el.style.left = `${(rect.left + rect.width / 2 - stageRect.left) / scale}px`;
  el.style.top = `${(rect.top + 10 - stageRect.top) / scale}px`;
  stage.appendChild(el);
  setTimeout(() => el.remove(), 1550);
}

function reactToEvents(events) {
  for (const ev of events || []) {
    if (ev.type === 'play') (ev.side === 'player' ? sfx.play : sfx.oppPlay)();
    else if (ev.type === 'shield') { sfx.shield(); floater(ev.side === 'player' ? 'player-box' : 'opp-box', '+3 shield', 'shield'); }
    else if (ev.type === 'heal' && ev.amount > 0) { sfx.heal(); floater(ev.side === 'player' ? 'player-box' : 'opp-box', `+${ev.amount}`, 'heal'); }
    else if (ev.type === 'draw') sfx.draw();
  }
}

async function startMatch(oppIndex) {
  G = createMatch({ difficulty: ui.difficulty, oppIndex, chartsWon: ui.chartsWon, bonusCards: ui.bonusCards });
  screen = 'table';
  busy = true;
  render();
  announce(`${G.opponent.name}. ${G.opponent.intro}`);
  await showBanner(G.opponent.name, G.opponent.intro, 1900);
  busy = false;
  render();
}

function tryPlaySelected(laneIdx) {
  if (!G || G.phase !== 'play' || busy || G.selected === null) return;
  const events = playCard(G, 'player', G.selected, laneIdx);
  if (!events) { sfx.click(); return; }
  G.selected = null;
  render();
  reactToEvents(events);
  announce(`Played into the ${G.lanes[laneIdx].name}. Ink left ${G.player.ink}.`);
}

async function endTurn() {
  if (!G || G.phase !== 'play' || busy) return;
  busy = true;
  G.selected = null;
  G.phase = 'ai';
  render();
  await wait(650);
  // The keeper answers, one card at a time.
  for (const move of planKeeperTurn(G)) {
    const events = playCard(G, 'opp', move.uid, move.lane);
    render();
    reactToEvents(events);
    await wait(720);
  }
  if (G.opp.hand.length >= 0) await wait(350);
  // Read the lanes aloud, west to east.
  G.phase = 'resolve';
  render();
  await showBanner('The Lanes Are Read', 'Stronger chart deals the difference', 1050);
  const laneResults = [];
  for (let i = 0; i < 3; i++) {
    const ev = resolveLane(G, i);
    laneResults.push(ev);
    ui.laneFlash = ev.result === 'tie' ? null : { lane: i, result: ev.result };
    render();
    if (ev.damage > 0) {
      sfx.damage();
      floater(ev.target === 'player' ? 'player-box' : 'opp-box', `−${ev.damage}`, 'dmg');
    } else if (ev.absorbed > 0) {
      sfx.shield();
      floater(ev.target === 'player' ? 'player-box' : 'opp-box', 'Warded', 'shield');
    }
    announce(`${G.lanes[i].name}: ${ev.mine} to ${ev.theirs}.`);
    await wait(950);
    ui.laneFlash = null;
    render();
  }
  // Lane combos land after the reading: a Triad sweep or a Pair draw.
  const combo = applyLaneCombos(G, laneResults);
  if (combo && combo.type === 'triad') {
    render();
    if (combo.damage > 0) floater('opp-box', `−${combo.damage}`, 'dmg');
    await showBanner('Triad!', 'The table swept unbeaten — 3 bonus damage', 1400);
  } else if (combo && combo.type === 'pair') {
    render();
    sfx.draw();
    await showBanner('Charted Pair', 'Two lanes claimed — draw a card', 1200);
  }
  const end = finishRound(G);
  if (end) {
    G.phase = 'over';
    if (end === 'win') ui.chartsWon = Math.max(ui.chartsWon, G.oppIndex + 1);
    G.chartsWon = ui.chartsWon;
    G.screen = end;
    screen = end;
    render();
    (end === 'win' ? sfx.win : sfx.lose)();
    announce(end === 'win' ? 'You claimed the chart.' : 'You lost the duel.');
  } else {
    sfx.deal();
    render();
    announce(`Round ${G.round}. Your ink is ${G.player.ink}.`);
  }
  busy = false;
}

function selectCard(uid) {
  if (!G || G.phase !== 'play' || busy) return;
  const inst = G.player.hand.find(c => c.uid === uid);
  if (!inst) return;
  if (CARDS[inst.defId].cost > G.player.ink) { sfx.click(); return; }
  G.selected = G.selected === uid ? null : uid;
  sfx.select();
  render();
}

const actions = {
  'difficulty': el => { ui.difficulty = el.dataset.value; sfx.click(); render(); },
  'start': () => { sfx.click(); startMatch(Math.min(ui.chartsWon, 2)); },
  'hand': el => selectCard(Number(el.dataset.value)),
  'lane': el => tryPlaySelected(Number(el.dataset.value)),
  'mulligan': () => {
    if (!G || busy) return;
    if (mulligan(G)) { sfx.deal(); render(); announce('Mulligan taken. Five fresh charts.'); }
    else sfx.click();
  },
  'end-turn': () => endTurn(),
  'mute': () => { setMuted(!isMuted()); render(); if (!isMuted()) sfx.click(); },
  'help': () => { ui.help = true; sfx.click(); render(); },
  'close-help': () => { ui.help = false; sfx.click(); render(); },
  // Claiming chart one or two earns a draft before the next keeper.
  'next': () => {
    sfx.click();
    ui.draftChoices = draftChoicesFor(G.oppIndex, G.rng);
    screen = 'draft';
    render();
    announce('Draft one of three charts into your deck.');
  },
  'draft-pick': el => {
    const banked = applyDraftPick(ui, el.dataset.value);
    if (!banked) { sfx.click(); return; }
    sfx.win();
    ui.draftChoices = null;
    announce(`${banked.name} joins your deck.`);
    startMatch(Math.min(G.oppIndex + 1, 2));
  },
  'rematch': () => { sfx.click(); startMatch(G.oppIndex); },
  'restart': () => { ui.chartsWon = 0; ui.bonusCards = []; ui.draftChoices = null; sfx.click(); startMatch(0); },
  'title': () => { screen = 'title'; sfx.click(); render(); },
};

stage.addEventListener('click', event => {
  const el = event.target.closest('[data-action]');
  if (!el) return;
  // Clicking the help backdrop closes it; clicks inside the panel do not.
  if (el.dataset.action === 'close-help' && event.target.closest('.panel') && !event.target.closest('button')) return;
  const fn = actions[el.dataset.action];
  if (fn) fn(el);
});

window.addEventListener('keydown', event => {
  const key = event.key.toLowerCase();
  if (key === 'm') { actions.mute(); return; }
  if (key === 'h' || key === 'p' || key === 'escape') {
    ui.help = key === 'escape' ? false : !ui.help;
    render();
    return;
  }
  if (ui.help) return;
  if (screen === 'title') {
    if (key === 'enter' || key === ' ') { event.preventDefault(); actions.start(); }
    return;
  }
  if (screen === 'win' || screen === 'loss') {
    if (key === 'r') actions.rematch();
    else if (key === 'n' && screen === 'win' && G.oppIndex < 2) actions.next();
    return;
  }
  if (screen === 'draft') {
    const pick = ui.draftChoices && ui.draftChoices[Number(key) - 1];
    if (pick) actions['draft-pick']({ dataset: { value: pick } });
    return;
  }
  if (!G || busy) return;
  if (key === 'x') { actions.mulligan(); return; }
  if (key >= '1' && key <= '8') {
    const inst = G.player.hand[Number(key) - 1];
    if (inst) selectCard(inst.uid);
  } else if (key === 'q') tryPlaySelected(0);
  else if (key === 'w') tryPlaySelected(1);
  else if (key === 'e') tryPlaySelected(2);
  else if (key === ' ' || key === 'enter') { event.preventDefault(); endTurn(); }
});

// Screenshot staging (?shot=title|table|win|loss) or a normal title screen.
const shot = new URLSearchParams(window.location.search).get('shot');
const staged = shot ? stageShot(shot) : null;
if (staged) {
  screen = staged.screen;
  G = staged.G;
  Object.assign(ui, staged.ui);
}
render();

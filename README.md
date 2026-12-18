# The Cartographer's Gambit

[![make.fun competition](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/gboy60134-ai/cartographers-gambit/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/gboy60134-ai/cartographers-gambit/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

An original brass-and-ink card duel for the desktop browser, entered in the
make.fun bounty [best-card-game-20261218-0000](https://make.fun/bounty/best-card-game-20261218-0000).
Five chart-keepers — Mira the Harbourmaster, Brother Anselm, Captain Rook,
Sister Ondine, and Grand Cartographer Vesper — each guard one chart of a
legendary atlas. Win all five duels to bind it: 48 charts, 9 abilities,
12 relics, and a Lane Tide that turns every round.

## How to play

- Each duelist starts at 24 life (later keepers hold a little more)
  with a 5-card hand and a 36-card deck dealt from the 48-card
  catalogue (nine of the twelve charts of every suit, sampled fresh
  each duel).
- **Ink** is your energy: 3 on round one, +1 maximum each round up to 8,
  refilled every round. Cards cost 1–6 ink and carry 1–9 power, each
  with its own drawn scene — comet over rooftops, clockwork leviathan,
  rooted giant, siren on the rocks.
- Play cards into the three lanes — **Harbour**, **Highlands**,
  **Observatory** — then end your turn. The keeper answers, and every lane
  is read: the stronger side deals the power difference as damage.
- **Counter wheel:** Comet boils Wave, Wave rusts Gear, Gear saws Bloom,
  Bloom roots Comet. A card gains +1 power when the opposing side of its
  lane holds the suit it beats — the legend sits above the lanes and the
  bonus is chipped on the card itself.
- **Suit resonance:** two or more cards of one suit in the same lane each
  gain +1 power. Resonance and Counter stack.
- **Lane Tides:** every round one lane is tide-favoured for one suit —
  those cards gain +1 power there. The tide steps east and walks the
  counter wheel each round; a chip on the lane nameplate names it
  ("TIDE · Comet +1") and affected cards chip "TIDE +1", so both
  duelists can plan a round ahead.
- **Lane combos:** sweep the table unbeaten in one round — win two
  lanes, lose none, all three is best — for a **Triad** (+3 bonus
  damage); win two but drop the third for a **Charted Pair** (draw a card).
- **Abilities (9):** Surge (+2 while its lane is behind), Ward (+3
  shield), Siphon (heal 2), Chart (draw a card), Anchor (holds its lane
  an extra round), Sap (the strongest opposing card in its lane loses 2
  power), Echo (+1 per other allied card in play, max +3), Rally (other
  allies in its lane +1 power, chipped "RALLY +1"), Pierce (its lane's
  damage ignores shield). 48 distinct cards, twelve per suit, each with
  its own drawn scene.
- **Keeper signatures:** each of the five keepers fights by a named
  passive power, chipped under their portrait — Mira's **Tidebound**
  (first Wave card each round +1), Anselm's **Rooted Patience** (first
  Bloom card each round anchors), Captain Rook's **Iron Ward** (first
  Gear card each round gains Ward shield), Sister Ondine's **Undertow
  Psalm** (first Wave card each round Saps your strongest card in its
  lane by 1), Vesper's **Starfall Edict** (Comet Surge strikes +3).
- **Draft + relics:** beat a keeper and, on the win screen itself, draft
  one of three charts into your deck *and* claim one of three relics for
  the campaign — Brass Inkwell (+1 starting ink), Triad Seal (Triad +2
  damage), Wide Chart Table (mulligan draws six), Wardstone (+2 shield a
  round), Cartographer's Lens (resonance +2), Second Wind Flask (heal 2
  a round), Counter Compass (counter +2), Surveyor's Satchel (draw +1 a
  round), Tideglass (Lane Tide +2), Rally Banner (Rally +2), Piercing
  Quill (Pierce cards +1 power), Aegis Inkpot (+3 shield to start) —
  twelve relics in all. Both picks stay with you for every duel still
  to come.
- **Mulligan:** once, before your first play, send the opening hand back
  and draw five fresh charts (`X` or the button by End Turn).
- **Keeper intent:** the chip under the keeper's life bar telegraphs the
  lane and suit their hand leans toward — shore it up, or bait it.
- **Codex:** `H` (or the title-screen button) opens the full codex —
  counter wheel, Lane Tides, all nine abilities, twelve relics, five
  signatures and controls.
- Three difficulties (Apprentice / Cartographer / Grand Cartographer)
  change keeper life and how sharply they plan.
- Controls: click a card then a lane, or `1`–`8` to select and `Q`/`W`/`E`
  to play; `X` mulligan, `Space` ends the turn, `H` codex, `P`/`Esc`
  pause, `M` sound.

## How it is built

Plain static files, no build step, no network, no libraries — open
`game/index.html` in a desktop browser (or serve the folder) and play
offline. The code is small ES modules under `game/src/`:

- `cards.js` — the 48-card catalogue, four suits, nine abilities, the
  counter wheel, and a unique procedural SVG scene per card
  (`cardArtScene`).
- `keepers.js` — the five chart-keepers in ladder order, their named
  signature passives and life ramp (`keeperAt`, `isFinalKeeper`).
- `tides.js` — Lane Tides: which lane and suit the tide favours each
  round (`tideForRound`, `tideBonusFor`, `tideLabel`), rotating
  deterministically so both sides can plan ahead.
- `state.js` — pure match rules (ink, lanes, resonance, counter wheel,
  Sap/Echo/Rally/Pierce, Lane Tides, keeper signatures, relic effects,
  Triad/Pair combos, mulligan, shield-piercing resolution);
  `cardBonuses` itemises every bonus the UI chips show. No DOM, so it
  also runs headless under Node.
- `relics.js` — the twelve campaign relics, their medallion glyphs and
  the `hasRelic` check the rules consult.
- `ai.js` — the keepers plan each turn by greedy lane-swing search on a
  cloned state (the evaluator prices counter, Sap, Echo, Rally, Pierce,
  the Lane Tide, anchors and signatures); difficulty sets how ruthless
  the search is, and `keeperIntent` derives the telegraphed tell.
- `draft.js` — the between-duels reward: three offered charts and three
  offered relics after each keeper falls, banked into the campaign.
- `render.js` — title (fanned opening hand, stats strip, counter
  legend, five-keeper ladder), table (legend, tide chip, signature/
  intent chips, relic tray, combo ribbon, triad shockwave), the codex
  overlay, reward picker and end screens as HTML from state; the
  motion vocabulary (`cardFlipInClass`, `laneSnapClass`,
  `triadShockwaveHTML`, `damageFloaterHTML`, `winSealFlourishHTML`)
  lives at its head.
- `sound.js` — synthesised WebAudio cues; no audio files.
- `tableau.js` — deterministic staged scenes for screenshots
  (`?shot=table|title|win|loss|draft|codex`).
- `boot.js` — input, turn sequencing, five-keeper campaign/draft flow,
  banners, combo ribbon, triad shockwave and damage/pierce floaters.
- `tests/autoplay.mjs` — headless Node tests: unit checks for the
  counter wheel, Sap, Echo, Rally, Pierce, Lane Tides, all five
  signatures and relics, plus AI-vs-AI auto-play across difficulties
  and a full five-keeper campaign asserting every duel terminates
  with sane win rates (`node tests/autoplay.mjs`).

`main.ts` (from the make.fun kit) copies `game/` and `screenshots/` to the
output directory and writes `dossier.json` with the vendored library in
`vendor/`. Run locally with `node serve.ts`, then open
http://localhost:8080. Outside the grader,
`MAKEFUN_OUTPUT_DIR=out node main.ts` writes the dossier to `out/`.

Design tokens and layout notes live in [DESIGN.md](DESIGN.md).

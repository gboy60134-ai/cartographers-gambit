# The Cartographer's Gambit

[![make.fun competition](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/gboy60134-ai/cartographers-gambit/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/gboy60134-ai/cartographers-gambit/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

An original brass-and-ink card duel for the desktop browser, entered in the
make.fun bounty [best-card-game-20261218-0000](https://make.fun/bounty/best-card-game-20261218-0000).
Three chart-keepers — Mira the Harbourmaster, Brother Anselm, and Grand
Cartographer Vesper — each guard one chart of a legendary atlas. Win all
three duels to bind it.

## How to play

- Each duelist starts at 24 life with a 24-card deck and a 5-card hand.
- **Ink** is your energy: 3 on round one, +1 maximum each round up to 8,
  refilled every round. Cards cost 1–6 ink and carry 2–9 power.
- Play cards into the three lanes — **Harbour**, **Highlands**,
  **Observatory** — then end your turn. The keeper answers, and every lane
  is read: the stronger side deals the power difference as damage.
- **Suit resonance:** two or more cards of one suit (Comet, Gear, Bloom,
  Wave) in the same lane each gain +1 power.
- **Lane combos:** sweep the table unbeaten in one round — win two
  lanes, lose none, all three is best — for a **Triad** (+3 bonus
  damage); win two but drop the third for a **Charted Pair** (draw a card).
- **Abilities:** Surge (+2 while its lane is behind), Ward (+3 shield),
  Siphon (heal 2), Chart (draw a card), Anchor (holds its lane an extra
  round). 24 distinct cards, six per suit.
- **Draft rewards:** beat a keeper and draft one of three offered charts
  into your deck — it stays there for every duel still to come, so the
  deck you face Vesper with is partly of your own making.
- **Mulligan:** once, before your first play, send the opening hand back
  and draw five fresh charts (`X` or the button by End Turn).
- **Keeper intent:** the chip under the keeper's life bar telegraphs the
  lane and suit their hand leans toward — shore it up, or bait it.
- Three difficulties (Apprentice / Cartographer / Grand Cartographer)
  change keeper life and how sharply they plan.
- Controls: click a card then a lane, or `1`–`8` to select and `Q`/`W`/`E`
  to play; `X` mulligan, `Space` ends the turn, `H` help, `P`/`Esc`
  pause, `M` sound.

## How it is built

Plain static files, no build step, no network, no libraries — open
`game/index.html` in a desktop browser (or serve the folder) and play
offline. The code is small ES modules under `game/src/`:

- `cards.js` — the 24-card catalogue, four suits, drawn SVG glyphs.
- `state.js` — pure match rules (ink, lanes, resonance, Triad/Pair lane
  combos, mulligan, resolution); no DOM, so it also runs headless
  under Node for auto-play tests.
- `ai.js` — the keepers plan each turn by greedy lane-swing search on a
  cloned state; difficulty sets how ruthless the search is, and
  `keeperIntent` derives the telegraphed tell from their hand.
- `draft.js` — the between-duels draft: three offered charts after each
  keeper falls, banked into the campaign deck for the duels ahead.
- `render.js` — title (with its fanned opening hand), table, draft,
  help and end screens as HTML from state.
- `sound.js` — synthesised WebAudio cues; no audio files.
- `tableau.js` — deterministic staged scenes for screenshots
  (`?shot=table|title|win|loss|draft`).
- `boot.js` — input, turn sequencing, campaign/draft flow, banners and
  damage floaters.

`main.ts` (from the make.fun kit) copies `game/` and `screenshots/` to the
output directory and writes `dossier.json` with the vendored library in
`vendor/`. Run locally with `node serve.ts`, then open
http://localhost:8080. Outside the grader,
`MAKEFUN_OUTPUT_DIR=out node main.ts` writes the dossier to `out/`.

Design tokens and layout notes live in [DESIGN.md](DESIGN.md).

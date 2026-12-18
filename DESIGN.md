# Design — The Cartographer's Gambit

A brass-and-ink map-room card duel. The table is a cartographer's desk at
night: deep ink-navy felt, faint contour rings and a compass rose under the
lanes, parchment cards with brass double borders, and four suit colours that
carry the whole identity.

## Palette tokens

| Token | Value | Role |
|---|---|---|
| `--ink` | `#0d1526` | Table felt, deepest background |
| `--ink-2` / `--ink-3` | `#13203c` / `#1a2c50` | Felt gradient, lane nameplates |
| `--parchment` | `#f4e8cf` | Card faces, primary text on felt |
| `--parchment-2` | `#e9d9b4` | Card face shading |
| `--brass` | `#c9a24b` | Borders, buttons, Gear suit |
| `--brass-bright` | `#e8c877` | Highlights, selected glow, resonance |
| `--teal` | `#2fa8a0` | Bloom suit, ink droplets, healing |
| `--coral` | `#e0654a` | Wave suit, damage, life bar |
| `--violet` | `#7d6bc4` | Comet suit, surge |

## Suits and card art

Comet (violet), Gear (brass), Bloom (teal), Wave (coral). Each suit has a
drawn inline-SVG glyph — comet with tails, toothed gear, six-petal bloom,
triple wave — reused on suit bands, lane nameplates, card backs, the
counter-wheel legend and a corner mark on every card, so suits are told
apart by shape as well as colour.

Every one of the 32 cards carries its own procedural SVG scene
(`cardArtScene` in `cards.js`): a suit-coloured gradient sky with moon,
stars and contour arcs, a suit landscape along the bottom (tiled
rooftops, brass skyline, highland hills, open sea) and one large dark
silhouette motif with glow accents — astrolabe rings, gear-knight shield,
leviathan coils, rooted giant, siren on the rocks, oracle whirlpool.
Silhouettes stay legible at thumbnail size; no two cards share art.
No external assets, no emoji icons.

## Counter wheel, signatures, relics

The counter wheel (Comet boils Wave, Wave rusts Gear, Gear saws Bloom,
Bloom roots Comet, +1 power) is a one-line legend above the lanes, on
the title screen and in the codex; live bonuses chip onto the cards
themselves (Counter +2, Resonance +1, Echo +3, Sapped −2, Surging +2).
Each keeper's signature power is a violet chip under their portrait
beside the coral Intent chip. Owned relics sit in a medallion tray
under the challenger's ink pips, and the win screen carries the reward
draft itself — three charts beside three relic medallions — so the
campaign's depth is visible the moment a chart falls.

## Typography

Palatino/Georgia serif throughout (system fonts, offline-safe). Small-caps
letterspaced labels for roles and lane names; large italic-accented display
type for the title and end screens; tabular-feeling bold numerals for life,
ink, cost and power so the game state reads at a glance.

## Layout (1280×800 stage, scaled to fit)

- Top bar: keeper medallion + life + Intent and signature chips, their
  hand as card backs, charts/round counters, sound and codex buttons.
- Counter-wheel legend strip, then three lane panels (Harbour, Highlands,
  Observatory), keeper cards above the dashed route line, yours below,
  power totals flanking the lane nameplate; bonus chips ride on the cards.
- Right rail: battle log, newest at the bottom.
- Bottom: your medallion + life + ink pips + relic tray, your hand dealt
  in a readable row (hover lift, selected glow, unaffordable dimmed,
  number-key hints — fully inside the stage, nothing clipped), deck
  counts and the brass End Turn button.
- Title: five charts spread face-up without overlap, counter legend,
  difficulty cards, keeper ladder with signature names, codex button.
- Win: rays and sparks behind the seal, the reward draft (chart + relic)
  beside the stats and the next keeper's signature chip.

## Motion & sound

Cards flip in as they are dealt, snap into lanes with an overshoot and a
lane glow pulse; keeper cards flip face-up sliding down from the far
side. Lanes flash teal/coral as they resolve; damage, healing, Counter
and signature floaters rise from the duelist boxes; a gold combo ribbon
names Triads and Charted Pairs under the legend; the win seal throws
rotating chart-star rays, expanding rings and sparks (CSS only).
`prefers-reduced-motion` stills all of it. All sound is synthesised
WebAudio (deal, play, damage, ward, heal, win/lose jingles), toggled
with M.

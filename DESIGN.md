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
| tide teal | `#7fd4e8` → `#2fa8a0` | Lane Tide chip and TIDE tags |

## Suits and card art

Comet (violet), Gear (brass), Bloom (teal), Wave (coral). Each suit has a
drawn inline-SVG glyph — comet with tails, toothed gear, six-petal bloom,
triple wave — reused on suit bands, lane nameplates, card backs, the
counter-wheel legend and a corner mark on every card, so suits are told
apart by shape as well as colour.

Every one of the 48 cards carries its own procedural SVG scene
(`cardArtScene` in `cards.js`): a suit-coloured gradient sky with moon,
stars and contour arcs, a suit landscape along the bottom (tiled
rooftops, brass skyline, highland hills, open sea) and one large dark
silhouette motif with glow accents — astrolabe rings, gear-knight shield,
leviathan coils, rooted giant, siren on the rocks, oracle whirlpool,
starlight banners, a lance of dawn, an iron standard, an abyssal lancer.
Silhouettes stay legible at thumbnail size; no two cards share art.
No external assets, no emoji icons. Cost and power badges are sized to
read at thumbnail scale (40px power seal, 18.5px cost numeral on hand
cards) and ability text runs 12px on hand cards.

## Counter wheel, Lane Tides, signatures, relics

The counter wheel (Comet boils Wave, Wave rusts Gear, Gear saws Bloom,
Bloom roots Comet, +1 power) is a one-line legend above the lanes, on
the title screen and in the codex; live bonuses chip onto the cards
themselves (Counter +1, Resonance +1, Echo +3, RALLY +2, TIDE +2,
PIERCE, Sapped −2, Surging +2). The Lane Tide favours one suit in one
lane each round, rotating deterministically; a teal "TIDE · Comet +1"
chip rides the favoured lane's nameplate so the favour is readable at
a glance. Each of the five keepers' signature powers is a violet chip
under their portrait beside the coral Intent chip. Owned relics (twelve
in the catalogue) sit in a medallion tray under the challenger's ink
pips, and the win screen carries the reward draft itself — three
charts beside three relic medallions — so the campaign's depth is
visible the moment a chart falls. The title carries a stats strip:
48 charts · 5 keepers · 12 relics · 9 abilities.

## Typography

Palatino/Georgia serif throughout (system fonts, offline-safe). Small-caps
letterspaced labels for roles and lane names; large italic-accented display
type for the title and end screens; tabular-feeling bold numerals for life,
ink, cost and power so the game state reads at a glance.

## Layout (1280×800 stage, scaled to fit)

- Top bar: keeper medallion + life + Intent and signature chips, their
  hand as card backs, charts (x/5) and round counters, sound and codex
  buttons.
- Counter-wheel legend strip, then three equal lane panels (Harbour,
  Highlands, Observatory), keeper cards above the dashed route line,
  yours below, power totals flanking the lane nameplate — which carries
  the teal Lane Tide chip when the tide stands there; bonus chips ride
  on the cards.
- Right rail: battle log, newest at the bottom.
- Bottom: your medallion + life + ink pips + relic tray, your hand dealt
  in a readable row (hover lift, selected glow, unaffordable dimmed,
  number-key hints — fully inside the stage, nothing clipped), deck
  counts and the brass End Turn button.
- Title: five charts spread face-up without overlap (Rally and Pierce
  finishers among them), stats strip, counter legend, difficulty cards,
  five-keeper ladder with signature names, codex button.
- Win: rays and sparks behind the seal, the reward draft (chart + relic)
  beside the stats (charts x/5) and the next keeper's signature chip.

## Motion & sound

Cards flip in as they are dealt (`cardFlipIn`), snap into lanes with an
overshoot and a lane glow pulse (`laneSnapPulse`); keeper cards flip
face-up sliding down from the far side. Lanes flash teal/coral as they
resolve; damage, healing, Counter, Rally, Tide and signature floaters
rise from the duelist boxes, and Pierce damage gets its own floater
("Pierce −N") since the ward never flickered. A Triad throws an
expanding brass shockwave ring across the table (`triadShockwave`)
under the gold combo ribbon; the win seal throws rotating chart-star
rays, expanding rings and sparks (`winSealFlourish`, CSS only).
`prefers-reduced-motion` stills all of it. All sound is synthesised
WebAudio (deal, play, damage, ward, heal, win/lose jingles), toggled
with M.

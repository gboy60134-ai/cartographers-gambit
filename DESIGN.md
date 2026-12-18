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

## Suits

Comet (violet), Gear (brass), Bloom (teal), Wave (coral). Each suit has a
drawn inline-SVG glyph — comet with tails, toothed gear, six-petal bloom,
triple wave — reused on card art, suit bands, lane nameplates, card backs
and the title screen. No external assets, no emoji icons.

## Typography

Palatino/Georgia serif throughout (system fonts, offline-safe). Small-caps
letterspaced labels for roles and lane names; large italic-accented display
type for the title and end screens; tabular-feeling bold numerals for life,
ink, cost and power so the game state reads at a glance.

## Layout (1280×800 stage, scaled to fit)

- Top bar: keeper medallion + life, their hand as card backs, charts/round
  counters, sound and help buttons.
- Centre: three lane panels (Harbour, Highlands, Observatory), keeper cards
  above the dashed route line, yours below, power totals flanking the lane
  nameplate; resonance tag appears when a suit pair is live.
- Right rail: battle log, newest at the bottom.
- Bottom: your medallion + life + ink pips, your fanned hand (hover lift,
  selected glow, unaffordable dimmed, number-key hints), deck counts and
  the brass End Turn button.

## Motion & sound

Cards deal in with a spring, lift on hover, glow when selected or resonant;
lanes flash teal/coral as they resolve; damage and healing float from the
duelist boxes; a banner announces each keeper and the lane reading. All
sound is synthesised WebAudio (deal, play, damage, ward, heal, win/lose
jingles), toggled with M.

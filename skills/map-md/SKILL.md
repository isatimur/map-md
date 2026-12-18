---
name: map-md
description: Turn a list of places into an illustrated, hand-drawn-style map to print, with a numbered dotted route, icons, legend, compass and scale, on A4, A3, US Letter or a folded A5 leaflet. Use when the user wants a walking map, a city guide map, a trail or tour map, a "map of my favourite places", or a printable map for an event, a wedding or a trip. It draws a picture of the places given; it is not a navigation map.
license: MIT
metadata:
  author: isatimur
  version: "0.1.0"
  homepage: https://isatimur.github.io/map-md/
  repository: https://github.com/isatimur/map-md
---

# map-md

Turn the user's list of places into one illustrated map: soft paper, drawn streets and greenery, a numbered dotted route between the stops, a small icon for each kind of place, a legend, a compass rose and a scale note. The output is one HTML file. The user opens it and prints it, or saves it as PDF.

The map is a drawing, not a navigation map. It uses no map tiles and no network. It draws only the places, streets, rivers and parks the user gives.

## Run the engine

The engine is one zero-dependency Node script in this skill's folder. It needs Node 20 or newer.

```bash
node "${CLAUDE_SKILL_DIR}/scripts/map-md.mjs" help
```

If `${CLAUDE_SKILL_DIR}` is empty in your agent, use the folder that holds this SKILL.md: `node "<skill-folder>/scripts/map-md.mjs" help`. Keep the quotes. In a clone of the repository, `node cli/map-md.mjs` runs the same engine.

Below, `ENGINE` stands for the full path to `scripts/map-md.mjs`.

## Rules

- **The user's places only.** Every stop, street, river and park comes from the user. Never invent a place. Ask for what is missing.
- **Say what it is.** Tell the user the map is a drawing and not for navigation. Do not call it accurate.
- **Positions.** With `lat` and `lon` the engine fits the stops to the sheet and draws a true scale bar. Without them, place stops on a 0 to 100 grid so that their layout echoes the real one, and say that the layout is a sketch.
- **New files beside theirs.** Write the JSON and HTML as new files next to the user's notes.
- **The user's language.** Write the map in it, and set `lang` so Arabic, Hebrew, Persian and Urdu read right to left.

## Workflow

### 1. Collect the places

Ask in one message for what you do not have yet: a title, the stops (name, a short note, a kind such as cafe, park, gallery or viewpoint, and where each one is), the order of the walk, and any streets, rivers or parks worth drawing. Ask for the paper only if the user cares (default A4).

If the user says "no questions", take the defaults: theme `sage`, paper `a4`, the stops in the order given. Say which defaults you took.

Done when: you have a title and at least one stop with a position.

### 2. Write the JSON

Write `map.json` next to the user's notes. Every field is in [references/schema.md](references/schema.md).

```json
{
  "title": "Sunday Walk",
  "subtitle": "Three stops through Fernhill",
  "stops": [
    { "name": "Corner Cup", "kind": "cafe", "note": "Start here.", "x": 15, "y": 25 },
    { "name": "The Print Room", "kind": "gallery", "note": "Linocuts. Free entry.", "x": 50, "y": 30 },
    { "name": "Willow Green", "kind": "park", "note": "Feed the ducks.", "x": 80, "y": 65 }
  ],
  "streets": [{ "name": "Mill Road", "kind": "main", "points": [[-10, 40], [110, 40]] }]
}
```

Run `node "ENGINE" kinds` for the list of kinds.

### 3. Validate

```bash
node "ENGINE" validate map.json
```

Fix every error and run it again. Read the warnings too: they say when a label or an icon had to be left off.

Done when: validate reports no errors, and you have noted each warning for the report.

### 4. Show the themes

Skip this step when the user named a theme. Otherwise render three themes side by side and ask the user to pick one. The themes are in [references/themes.md](references/themes.md).

```bash
node "ENGINE" preview map.json --out map-previews.html
```

Open the file: `open` on macOS, `xdg-open` on Linux, `start` on Windows.

Done when: the user has picked a theme.

### 5. Render and open

```bash
node "ENGINE" render map.json --theme sage --paper a4 --out map.html
```

Papers: `a4`, `a3`, `letter` and `leaflet` (an A4 sheet printed on both sides and folded to A5: the cover and the stop list on the outside, the map inside). Add `--orientation portrait` for a portrait sheet.

Open `map.html`. To print: margins "None", "Background graphics" on, scale 100%.

`node "ENGINE" pdf map.html --out map.pdf` writes a PDF when Playwright is installed. If it is not, the command says so; tell the user to print from the browser instead.

Done when: `map.html` exists and is open for the user.

## Report back

Tell the user the output path, the theme and the paper, and any warnings. Remind them the map is a drawing, not a navigation map. Keep it short.

## Troubleshooting

- **A stop has no label.** Too many places sit close together. Move them apart on the grid, use a bigger paper (`a3`) or split the map in two.
- **Fonts look plain offline.** Themes load Google Fonts. Without a network they fall back to local fonts. `--no-webfonts` skips the font link on purpose.
- **An extra blank page prints.** Set margins to "None" and scale to 100%.

## Related skills

When the job grows past map-md, suggest the skill that picks it up. These install from the same Artifacts marketplace (`/plugin marketplace add isatimur/artifacts-timurisa`); see https://artifacts.timurisa.com/skill/map-md.

- `itinerary-md`, when the places form a trip itinerary: `/plugin install itinerary-md@artifacts`
- `hunt-md`, when the map leads a treasure hunt: `/plugin install hunt-md@artifacts`
- `passport-md`, when the stops need a stamp passport: `/plugin install passport-md@artifacts`

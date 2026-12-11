# map-md

[![CI](https://github.com/isatimur/map-md/actions/workflows/ci.yml/badge.svg)](https://github.com/isatimur/map-md/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Release](https://img.shields.io/github/v/release/isatimur/map-md)](https://github.com/isatimur/map-md/releases)
[![Website](https://img.shields.io/badge/site-isatimur.github.io-2f4a26)](https://isatimur.github.io/map-md/)

Give your agent a list of places, get an illustrated map to print.

![An illustrated walking map: soft paper, drawn streets and a river, six numbered stops on a dotted route, a legend and a compass](site/shots/sage.jpg)

map-md is an agent skill for Claude Code, Cursor, Codex and other coding agents, with a zero-dependency Node CLI. Website: https://isatimur.github.io/map-md/

**The map is a drawing, not a navigation map.** map-md uses no map tiles and no network. It draws only the places, streets, rivers and parks you give it. Do not use it to find your way.

## What it does

- Turns a list of stops into a small JSON file, and the JSON into one print-ready HTML page.
- Draws soft paper, streets, parks, rivers, small houses and trees, a numbered dotted route, one small icon for each kind of place, a legend, a compass rose and a scale note.
- Prints on A4, A3, US Letter, or an A5 folded leaflet with the stop list on the back.
- Places every label so that it never overlaps another label or a route marker. A test checks this for every example, theme and paper.
- Takes either `x` and `y` on a 0 to 100 grid, or `lat` and `lon` (then the scale bar is true).
- Ships five themes. Escapes all user text. Sets Arabic, Hebrew, Persian and Urdu right to left.
- Runs on Node 20 or newer with no dependencies. Playwright is optional, for PDF export.

## Install

Claude Code:

```text
/plugin marketplace add isatimur/map-md
/plugin install map-md@map-md
```

Cursor, Codex and other agents ([skills.sh](https://skills.sh)):

```bash
npx skills add isatimur/map-md
```

Command line (Node 20 or newer):

```bash
npx github:isatimur/map-md render map.json --out map.html
```

## Ask your agent

> Map my Sunday walk through Fernhill: coffee at Corner Cup, the print room, then the green.

The skill will:

1. Ask for the places it does not have yet: the name, a short note, the kind and where each one is.
2. Write a small JSON file next to your notes.
3. Validate it and fix every problem it finds.
4. Show the map in three themes, so you can pick one.
5. Render the page and open it for you to print.

The skill never invents a place.

## Themes

| | |
| --- | --- |
| **sage**: soft paper, sage greens, a rust route | **atlas**: old atlas parchment, serif capitals |
| **blueprint**: white lines on deep blue | **picnic**: cream paper, bright colour, rounded type |
| **ink**: black on white, for the office printer | |

See them in [skills/map-md/references/themes.md](skills/map-md/references/themes.md) and on the [website](https://isatimur.github.io/map-md/#themes).

## Use the CLI

From a clone, run `node cli/map-md.mjs <command>`.

```text
map-md validate <map.json>
map-md render   <map.json> [--theme sage|atlas|blueprint|picnic|ink] [--paper a4|a3|letter|leaflet]
                           [--orientation landscape|portrait] [--out map.html]
map-md preview  <map.json> [--themes a,b,c] [--out previews.html]
map-md pdf      <map.html> [--out map.pdf]    # only when Playwright is installed
map-md themes
map-md kinds
```

The input format is in [skills/map-md/references/schema.md](skills/map-md/references/schema.md) and [schema/map-md.schema.json](schema/map-md.schema.json). The examples in [examples/](examples/) are fictional: invented places, no real people.

## Develop

Run `npm install` once. It fetches [skill-kit](https://github.com/isatimur/skill-kit), which runs the checks below.

```bash
npm test             # engine, collision, XSS, CLI and repo tests (node --test)
npm run check        # manifests, versions, layout, site links, npm pack contents
npm run print-check  # every example x theme x paper x orientation prints on its pages (needs Playwright)
npm run site         # rebuild site/examples, site/shots and the sitemap (needs Playwright)
npm run og           # rebuild og.png, the favicons and the plugin icon (needs Playwright)
npm run shots        # screenshot the site at 1440, 768 and 390 px (needs Playwright)
```

Set `PLAYWRIGHT_PATH` if Playwright is installed where Node cannot find it. See [CONTRIBUTING.md](CONTRIBUTING.md).

## More agent skills

[presentation-md](https://github.com/isatimur/presentation-md) (slide decks), [menu-md](https://github.com/isatimur/menu-md) (menus), [invoice-md](https://github.com/isatimur/invoice-md) (invoices) and [certificate-md](https://github.com/isatimur/certificate-md) (certificates).

## License

MIT. See [LICENSE](LICENSE). Report security problems in private, as [SECURITY.md](SECURITY.md) explains.

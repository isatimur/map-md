# Changelog

All notable changes to this project are listed here.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Fixed

- Place, area and stop names no longer cross street and river lines when a clear spot exists. Street and river names never cross another line.

## [0.1.0] - 2026-12-02

First release.

### Added

- Agent skill `map-md` for Claude Code, Cursor, Codex and other agents. The skill asks for the places, writes a JSON file, validates it, shows theme previews and renders the map.
- Zero-dependency Node CLI (Node 20 or newer) with the commands `validate`, `render`, `preview`, `pdf`, `themes` and `kinds`.
- Illustrated maps with a numbered dotted route, 20 kinds of drawn icons, a legend, a compass rose and a scale note. Grid positions or latitude and longitude (with a true scale bar).
- Print-ready HTML for A4, A3, US Letter and an A5 folded leaflet with the stop list on the back.
- Label collision check: no label overlaps another label, a route marker or an icon.
- Five themes: `sage`, `atlas`, `blueprint`, `picnic` and `ink`.
- Right-to-left pages for Arabic, Hebrew, Persian and Urdu. All user text is escaped.
- The map is a drawing, not a navigation map. It uses no map tiles and no network.
- Website on GitHub Pages, built from real engine output.

[Unreleased]: https://github.com/isatimur/map-md/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/isatimur/map-md/releases/tag/v0.1.0

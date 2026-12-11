# Map JSON

One map is one JSON object. The JSON Schema is in [../schema.json](../schema.json). The map is a drawing of what you give it. It is not a navigation map.

## Top-level fields

| Field | Required | Type | Limit | What it holds |
| --- | --- | --- | --- | --- |
| `title` | yes | text | 48 characters | The title of the map. |
| `stops` | yes | list | 20 stops | The places. See below. |
| `subtitle` | no | text | 80 characters | One line under the title. |
| `route` | no | list | 60 items | Stop numbers (from 1) in visiting order. A bend is `[x, y]`. Default: the stops in the order given. |
| `loop` | no | true or false | | Close the route back to the first stop. |
| `streets` | no | list | 80 | `{ name?, kind?, points }`. `kind` is `main`, `street`, `lane` or `path`. |
| `rivers` | no | list | 8 | `{ name?, width? (1 to 10), points }`. |
| `parks` | no | list | 24 | `{ name?, points }`, at least 3 points. |
| `water` | no | list | 8 | Lakes and sea: `{ name?, points }`, at least 3 points. |
| `labels` | no | list | 16 | Area names: `{ text, x, y }` or `{ text, lat, lon }`. |
| `legend` | no | object | | Rename a kind in the legend: `{ "cafe": "coffee" }`. |
| `listTitle` | no | text | 30 | Heading of the stop list. Default "The stops". |
| `scale` | no | text | 60 | The scale note. With `lat` and `lon` the engine draws a true bar and adds this as a note. |
| `footer` | no | text | 120 | One line at the foot of the sheet. |
| `units` | no | `metric` or `imperial` | | Units of the scale bar. |
| `north` | no | number 0 to 360 | | Direction of north, clockwise from the top. Grid maps only. |
| `theme` | no | `sage`, `atlas`, `blueprint`, `picnic`, `ink` | | Default `sage`. See [themes.md](themes.md). |
| `paper` | no | `a4`, `a3`, `letter`, `leaflet` | | Default `a4`. `leaflet` is an A4 sheet folded to A5: map inside, stop list on the back. |
| `orientation` | no | `landscape` or `portrait` | | Default `landscape`. The leaflet is always landscape. |
| `lang` | no | language tag | | Default `en`. `ar`, `he`, `fa` and `ur` set the page right to left. |

Any other field is an error.

## Stops

Each stop has a `name` (40 characters), and optionally a `note` (140 characters) and a `kind`. Kinds: cafe, food, bar, bakery, shop, market, books, gallery, museum, church, shrine, landmark, viewpoint, park, garden, beach, station, home, music, other. Run `node "ENGINE" kinds` to list them.

Position each stop one way, and use the same way for every stop:

- `x` and `y`, each from 0 to 100, on a grid. The map is a sketch; nothing is to scale.
- `lat` and `lon`. The engine fits the stops to the sheet and draws a true scale bar.

Streets, rivers, parks and water take points in the same system. On a grid they are `[x, y]` and may reach from -50 to 150, so a street can run off the edge of the page. With `lat` and `lon` they are `[lat, lon]`.

## What the engine does for you

- It places every label so that no label touches another label, a marker or an icon. When a label cannot fit, `validate` warns.
- It draws the route as a numbered dotted line. Without `route`, it follows the stops in order.
- It adds a legend of the kinds in use, a compass rose and a scale note.

## Example

```json
{
  "title": "Sunday Walk",
  "subtitle": "Three stops through Fernhill",
  "theme": "sage",
  "paper": "a4",
  "stops": [
    { "name": "Corner Cup", "kind": "cafe", "note": "Start here.", "x": 15, "y": 25 },
    { "name": "The Print Room", "kind": "gallery", "note": "Linocuts. Free entry.", "x": 50, "y": 30 },
    { "name": "Willow Green", "kind": "park", "note": "Feed the ducks.", "x": 80, "y": 65 }
  ],
  "streets": [{ "name": "Mill Road", "kind": "main", "points": [[-10, 40], [110, 40]] }],
  "parks": [{ "name": "Willow Green", "points": [[68, 52], [95, 52], [95, 80], [68, 80]] }]
}
```

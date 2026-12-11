// What `npm run print-check` prints. The kit (skill-kit) does the rest:
// it opens each case in Chromium, prints it to PDF, and checks the page count and the text scale.
// Every example x theme x paper x orientation prints on one page; the leaflet prints on two (outside, inside).
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderMap } from '../skills/map-md/scripts/lib/render.mjs';
import { validate } from '../skills/map-md/scripts/lib/validate.mjs';
import { PAPERS, PAPER_IDS } from '../skills/map-md/scripts/lib/papers.mjs';
import { THEME_IDS } from '../skills/map-md/scripts/themes/index.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export function* cases() {
  const examples = readdirSync(path.join(root, 'examples')).filter((f) => f.endsWith('.json')).sort();
  for (const file of examples) {
    const doc = JSON.parse(readFileSync(path.join(root, 'examples', file), 'utf8'));
    const { errors } = validate(doc);
    if (errors.length) throw new Error(`${file}: ${errors.join('; ')}`);
    for (const theme of THEME_IDS) {
      for (const paper of PAPER_IDS) {
        for (const orientation of paper === 'leaflet' ? ['landscape'] : ['landscape', 'portrait']) {
          yield {
            name: `${path.basename(file, '.json')}-${theme}-${paper}-${orientation}`,
            html: renderMap(doc, { theme, paper, orientation }),
            pages: PAPERS[paper].pages || 1,
          };
        }
      }
    }
  }
}

// Below this the fit script has shrunk the text too far to read.
export const minScale = 0.7;

// Theme registry. To add a theme: copy a theme file, give it a new id,
// import it here, and add the id to the "theme" enum in both schema files.

import sage from './sage.mjs';
import atlas from './atlas.mjs';
import blueprint from './blueprint.mjs';
import picnic from './picnic.mjs';
import ink from './ink.mjs';

export const THEMES = Object.fromEntries([sage, atlas, blueprint, picnic, ink].map((t) => [t.id, t]));
export const THEME_IDS = Object.keys(THEMES);
export const DEFAULT_THEME = 'sage';

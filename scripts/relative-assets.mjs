// Runs after every build. Astro writes asset links as /_astro/..., which only works
// when the page sits at the top of a site. Rewriting them to ./_astro/... lets the page
// work from any folder (e.g. example.com/links/) with no extra settings.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dist = new URL('../dist/', import.meta.url).pathname;
const base = (process.env.BASE_PATH || '/').replace(/\/?$/, '/');
const prefix = `${base}_astro/`.replace(/\/+/g, '/');
let changed = 0;

for (const file of readdirSync(dist).filter(f => f.endsWith('.html'))) {
    const path = join(dist, file);
    const html = readFileSync(path, 'utf8');
    const out = html.split(`="${prefix}`).join('="./_astro/');
    if (out !== html) { writeFileSync(path, out); changed++; }
}
console.log(`Asset links made relative in ${changed} page(s).`);

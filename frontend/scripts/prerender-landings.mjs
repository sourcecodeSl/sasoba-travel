// After `vite build`: writes dist/<code>/index.html for every international landing page
// (/en/, /de/, /fr/, /nl/, /de-ch/, /es/, /it/) with its own <html lang>, title, description,
// canonical and hreflang links baked in, so search engines see them without running JavaScript.
// The React app then loads as usual. Set SITE_URL to change the domain.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { MARKETS, MARKET_ALTERNATES } from '../src/data/markets.js';

const SITE = (process.env.SITE_URL || 'https://sasobatravels.com').replace(/\/$/, '');
const dist = new URL('../dist/', import.meta.url);
const template = readFileSync(new URL('index.html', dist), 'utf8');

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const hreflangLinks = Object.entries(MARKET_ALTERNATES)
  .map(([lang, path]) => `<link data-seo rel="alternate" hreflang="${lang}" href="${SITE}${path}" />`)
  .join('\n    ');

const setMeta = (html, attr, key, value) => {
  const re = new RegExp(`<meta ${attr}="${key}" content="[^"]*" ?/?>`);
  const tag = `<meta ${attr}="${key}" content="${esc(value)}" />`;
  return re.test(html) ? html.replace(re, tag) : html.replace('</head>', `    ${tag}\n  </head>`);
};

// The shell (dist/index.html) is served for every page that has no prerendered HTML, so it
// carries no hreflang links; the home page gets them from scripts/prerender.mjs and the app.

for (const m of MARKETS) {
  const title = `${m.title} | Sasoba Travels`;
  let html = template
    .replace(/<html lang="[^"]*">/, `<html lang="${m.hreflang}">`)
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`);
  html = setMeta(html, 'name', 'description', m.description);
  html = setMeta(html, 'property', 'og:title', title);
  html = setMeta(html, 'property', 'og:description', m.description);
  html = setMeta(html, 'property', 'og:url', SITE + m.path);
  html = setMeta(html, 'property', 'og:locale', m.hreflang.replace('-', '_'));
  html = html.replace('</head>', `    <link data-seo rel="canonical" href="${SITE}${m.path}" />\n    ${hreflangLinks}\n  </head>`);

  const dir = new URL(`${m.code}/`, dist);
  mkdirSync(dir, { recursive: true });
  writeFileSync(new URL('index.html', dir), html);
}
console.log(`Landing pages written: ${MARKETS.map((m) => m.path).join(' ')}`);

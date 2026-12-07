// After `vite build`: renders every public page in headless Chrome/Edge and saves the
// finished HTML to dist/_prerender/<path>.html. The web root .htaccess serves those files,
// so search engines and SEO tools that do not run JavaScript still see the full page:
// headings, text, links, title, description, canonical, hreflang and structured data.
// The React app then starts as usual and takes over the page.
//
// Content comes from the live API (PRERENDER_API, default https://sasobatravels.com), so the
// HTML matches the admin database at deploy time. If no browser is found the step is skipped
// and the site works exactly as before (JavaScript-only).
//
//   CHROME_PATH   browser to use (auto-detected otherwise)
//   SITE_URL      public origin written into canonical/hreflang (default https://sasobatravels.com)
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { createServer } from 'node:http';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MARKETS } from '../src/data/markets.js';

const DIST = fileURLToPath(new URL('../dist/', import.meta.url));
const SITE = (process.env.SITE_URL || 'https://sasobatravels.com').replace(/\/$/, '');
const API = (process.env.PRERENDER_API || 'https://sasobatravels.com').replace(/\/$/, '');
const MAX_PAGES = 500;
const CONCURRENCY = 4;
export const PRERENDER_AGENT = 'SasobaPrerender';

const browser = [
  process.env.CHROME_PATH,
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium-browser',
  '/usr/bin/chromium',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].find((p) => p && existsSync(p));

if (!browser) {
  console.warn('[prerender] No Chrome/Edge found: skipped. Set CHROME_PATH to enable.');
  process.exit(0);
}

const shell = readFileSync(join(DIST, 'index.html'), 'utf8');
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.txt': 'text/plain',
};

// Static server for dist/ with the single-page-app fallback; /api and /uploads go to the live site.
const server = createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  try {
    if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/uploads/')) {
      const r = await fetch(API + url.pathname + url.search, { signal: AbortSignal.timeout(8000) });
      res.writeHead(r.status, { 'Content-Type': r.headers.get('content-type') || 'application/octet-stream' });
      return res.end(Buffer.from(await r.arrayBuffer()));
    }
    const file = normalize(join(DIST, decodeURIComponent(url.pathname)));
    if (file.startsWith(normalize(DIST)) && existsSync(file) && extname(file)) {
      res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream' });
      return res.end(readFileSync(file));
    }
    res.writeHead(200, { 'Content-Type': TYPES['.html'] });
    res.end(shell);
  } catch {
    res.writeHead(502);
    res.end();
  }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const ORIGIN = `http://127.0.0.1:${server.address().port}`;

// Each worker gets its own browser profile: runs that share one hand off to each other and return nothing.
const profiles = Array.from({ length: CONCURRENCY }, () => mkdtempSync(join(tmpdir(), 'sasoba-prerender-')));

const dump = (path, worker) =>
  new Promise((resolve) => {
    execFile(
      browser,
      [
        '--headless=new', '--disable-gpu', '--no-sandbox', '--no-first-run', '--hide-scrollbars',
        '--blink-settings=imagesEnabled=false', '--window-size=1440,900', '--virtual-time-budget=6000',
        `--user-data-dir=${profiles[worker]}`,
        `--user-agent=Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36 ${PRERENDER_AGENT}`,
        '--dump-dom', ORIGIN + path,
      ],
      { maxBuffer: 64 * 1024 * 1024, timeout: 90000 },
      (err, stdout) => resolve(err ? '' : stdout)
    );
  });

const clean = (path) => {
  const p = path.split(/[?#]/)[0].replace(/\/{2,}/g, '/');
  return p.length > 1 ? p.replace(/\/$/, '') : '/';
};
const skip = (p) => /^\/(admin|api|uploads|brand|images|assets|backend)(\/|$)/.test(p) || /\.[a-z0-9]+$/i.test(p);

const queue = ['/', '/blog', ...MARKETS.map((m) => `/${m.code}`)];
const seen = new Set(queue);
const written = [];
const failed = [];

async function render(path, worker, attempt = 1) {
  const html = await dump(path === '/' ? '/' : MARKETS.some((m) => `/${m.code}` === path) ? `${path}/` : path, worker);
  if (!/<h1[\s>]/.test(html)) return attempt < 3 ? render(path, worker, attempt + 1) : failed.push(path);
  if (/<meta name="robots" content="noindex/.test(html)) return; // "not found" pages stay unrendered

  for (const [, href] of html.matchAll(/<a\b[^>]*\shref="(\/[^"]*)"/g)) {
    const p = clean(href.replace(/&amp;/g, '&'));
    if (!skip(p) && !seen.has(p) && seen.size < MAX_PAGES) {
      seen.add(p);
      queue.push(p);
    }
  }

  const out = `<!doctype html>\n${html.replace(/^\s*<!doctype html>\s*/i, '')}`
    .replaceAll(ORIGIN, SITE)
    // Same navy screen as before the app starts; the React preloader takes over from it.
    // Without JavaScript the cover is hidden and the page content shows.
    .replace('<div id="root">', '<div id="root"><div id="prerender-cover" aria-hidden="true" style="position:fixed;inset:0;z-index:100;background:#050d22"></div>')
    .replace('</head>', '<noscript><style>#prerender-cover{display:none}</style></noscript></head>')
    .replace('<html ', '<html data-prerendered="" ');
  const file = join(DIST, '_prerender', path === '/' ? 'index.html' : `${path.slice(1)}.html`);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, out);
  written.push(path);
}

const started = Date.now();
let busy = 0;
await Promise.all(
  Array.from({ length: CONCURRENCY }, async (_, worker) => {
    // Workers pull from the shared queue; links found on a page are added as it finishes.
    for (;;) {
      const next = queue.shift();
      if (next === undefined) {
        if (!busy) break;
        await new Promise((r) => setTimeout(r, 200));
        continue;
      }
      busy++;
      try {
        await render(next, worker);
      } finally {
        busy--;
      }
    }
  })
);
server.close();
for (const dir of profiles) rmSync(dir, { recursive: true, force: true });

console.log(`[prerender] ${written.length} pages in ${Math.round((Date.now() - started) / 1000)}s with ${browser.split(/[\\/]/).pop()}`);
if (failed.length) console.warn(`[prerender] Not prerendered (no <h1> found): ${failed.join(', ')}`);

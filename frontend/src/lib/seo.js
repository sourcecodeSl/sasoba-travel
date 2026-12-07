// Per-page <head> tags for search engines: title, description, canonical, Open Graph,
// hreflang alternates and JSON-LD. The international landing pages also get these tags
// baked into static HTML at build time (scripts/prerender-landings.mjs).
import { useEffect } from 'react';

export const SITE_NAME = 'Sasoba Travels';
export const DEFAULT_TITLE = 'Sasoba Travels | Private Sri Lanka Tours & Tailor-Made Holidays';
export const DEFAULT_DESCRIPTION =
  'Explore Sri Lanka with Sasoba Travels. Discover private tours, tailor-made holiday packages, wildlife safaris, cultural experiences and beautiful beach destinations. Get your personalized Sri Lanka tour quote today.';

const OWNED = 'data-seo';

function setMeta(attr, key, content) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!content) return el?.remove();
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function addOwned(tag, attrs, text) {
  const el = document.createElement(tag);
  el.setAttribute(OWNED, '');
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  if (text) el.textContent = text;
  document.head.appendChild(el);
}

/** Trims to a search-snippet length on a word boundary. */
export const snippet = (text = '', max = 158) => {
  const t = String(text).replace(/\s+/g, ' ').trim();
  return t.length <= max ? t : `${t.slice(0, t.lastIndexOf(' ', max - 1))}…`;
};

/**
 * @param {object} o
 * @param {string} [o.title]       Page title; " | Sasoba Travels" is appended.
 * @param {string} [o.description]
 * @param {string} [o.path]        Canonical path, e.g. "/de/". Defaults to the current path.
 * @param {string} [o.lang]        <html lang>, e.g. "de-CH".
 * @param {Record<string,string>} [o.alternates] hreflang → path
 * @param {string} [o.image]
 * @param {string} [o.type]        Open Graph type
 * @param {object|object[]} [o.jsonLd]
 * @param {boolean} [o.noindex]
 */
export function useSeo({ title, description, path, lang = 'en', alternates, image, type = 'website', jsonLd, noindex = false } = {}) {
  const altKey = JSON.stringify(alternates || null);
  const ldKey = JSON.stringify(jsonLd || null);

  useEffect(() => {
    const origin = window.location.origin;
    const abs = (p) => (/^https?:\/\//.test(p) ? p : origin + p);
    const fullTitle = title ? (title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`) : DEFAULT_TITLE;
    const desc = description || DEFAULT_DESCRIPTION;
    const url = abs(path || window.location.pathname);

    document.title = fullTitle;
    document.documentElement.lang = lang;
    setMeta('name', 'description', desc);
    setMeta('name', 'robots', noindex ? 'noindex, follow' : null);
    setMeta('property', 'og:site_name', SITE_NAME);
    setMeta('property', 'og:title', fullTitle);
    setMeta('property', 'og:description', desc);
    setMeta('property', 'og:type', type);
    setMeta('property', 'og:url', url);
    setMeta('property', 'og:image', abs(image || '/brand/sasoba-logo-og.png'));
    setMeta('property', 'og:locale', lang.replace('-', '_'));
    setMeta('name', 'twitter:card', 'summary_large_image');

    document.head.querySelectorAll(`[${OWNED}]`).forEach((el) => el.remove());
    if (!noindex) addOwned('link', { rel: 'canonical', href: url });
    for (const [hreflang, p] of Object.entries(alternates || {})) {
      addOwned('link', { rel: 'alternate', hreflang, href: abs(p) });
    }
    for (const data of [].concat(jsonLd || [])) {
      addOwned('script', { type: 'application/ld+json' }, JSON.stringify(data));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title, description, path, lang, altKey, image, type, ldKey, noindex]);
}

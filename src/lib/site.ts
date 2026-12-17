/**
 * URL-Helfer (berücksichtigt den Base-Path von GitHub Pages)
 * und die automatische Indexierungs-Logik.
 */

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

export const url = (path = '/') => {
  const clean = path.startsWith('/') ? path : `/${path}`;
  return `${BASE}${clean}`;
};

/**
 * Hosts, die IMMER als Staging/Vorschau gelten → noindex.
 * Sobald die Seite unter einer eigenen Produktions-Domain gebaut wird
 * (z. B. eigene Domain in den GitHub-Pages-Einstellungen), greift keines
 * dieser Muster mehr und die Seite wird automatisch indexierbar.
 */
export const STAGING_HOST_PATTERNS = [
  /\.github\.io$/i,
  /^localhost$/i,
  /^127\.0\.0\.1$/,
  /^0\.0\.0\.0$/,
  /\.local$/i,
  /\.pages\.dev$/i,
  /\.netlify\.app$/i,
  /\.vercel\.app$/i,
  /\.onrender\.com$/i,
  /^(staging|stage|preview|dev|test|beta)[.-]/i,
];

export const isStagingHost = (host: string) => STAGING_HOST_PATTERNS.some((re) => re.test(host));

const siteHost = new URL(import.meta.env.SITE ?? 'http://localhost').hostname;

/**
 * Optionaler Override per Umgebungsvariable SITE_INDEXABLE=true|false,
 * sonst rein automatisch anhand der Build-Domain.
 */
const override = (import.meta.env.SITE_INDEXABLE ?? process.env.SITE_INDEXABLE ?? '').toString().toLowerCase();
export const indexable = override === 'true' ? true : override === 'false' ? false : !isStagingHost(siteHost);

/** Inline-Script als zweite Sicherung: wird ein Produktions-Build auf einer
 *  Staging-Domain ausgeliefert, setzt der Browser trotzdem noindex. */
export const robotsGuardScript = `(function(){var p=[${STAGING_HOST_PATTERNS.map((r) => r.toString()).join(',')}];var h=location.hostname;if(p.some(function(r){return r.test(h)})){var m=document.querySelector('meta[name=robots]');if(!m){m=document.createElement('meta');m.name='robots';document.head.appendChild(m)}m.content='noindex, nofollow, noarchive';}})();`;

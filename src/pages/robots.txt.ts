import type { APIRoute } from 'astro';
import { indexable, url } from '../lib/site';

/**
 * Staging (z. B. *.github.io): Crawling erlaubt, aber jede Seite trägt
 * <meta name="robots" content="noindex">. So sehen Suchmaschinen das noindex
 * tatsächlich (ein Disallow würde das verhindern – Google-Empfehlung).
 * Produktion: Crawling erlaubt + Sitemap.
 */
export const GET: APIRoute = ({ site }) => {
  const body = indexable
    ? `User-agent: *\nAllow: /\n\nSitemap: ${new URL(url('/sitemap.xml'), site).href}\n`
    : `# Staging / Vorschau – alle Seiten sind per <meta name="robots" content="noindex"> ausgeschlossen.\nUser-agent: *\nAllow: /\n`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};

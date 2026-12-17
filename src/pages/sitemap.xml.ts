import type { APIRoute } from 'astro';
import { projects } from '../data/projects';
import { indexable, url } from '../lib/site';

export const GET: APIRoute = ({ site }) => {
  const paths = indexable
    ? ['/', '/projekte/', '/buero/', '/kontakt/', '/impressum/', '/datenschutz/', ...projects.map((p) => `/projekte/${p.slug}/`)]
    : [];
  const today = new Date().toISOString().slice(0, 10);
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map((p) => `  <url><loc>${new URL(url(p), site).href}</loc><lastmod>${today}</lastmod></url>`).join('\n')}
</urlset>
`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};

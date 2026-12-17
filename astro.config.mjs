// @ts-check
import { defineConfig } from 'astro/config';

/**
 * Site + base path come from the deploy environment:
 *  - GitHub Actions (actions/configure-pages) sets SITE_URL / BASE_PATH automatically.
 *    • github.io Projekt-URL  →  https://<user>.github.io  +  /gb-architekten-GlowUp
 *    • eigene Domain in den Pages-Einstellungen → https://www.domain.de  +  /
 *  - lokal: Fallback auf die GitHub-Pages-Staging-URL.
 */
const SITE_URL = process.env.SITE_URL || 'https://waltermelcher.github.io';
const BASE_PATH = process.env.BASE_PATH ?? '/gb-architekten-GlowUp';

export default defineConfig({
  site: SITE_URL,
  base: BASE_PATH || '/',
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'auto' },
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  devToolbar: { enabled: false },
});

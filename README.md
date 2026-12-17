# G&B Architekten — Glow Up

Redesign von [gb-architekten.de](https://www.gb-architekten.de/) als Premium-Architekturportfolio mit [Astro](https://astro.build).

## Entwicklung

```bash
npm install
npm run dev      # http://localhost:4321/gb-architekten-GlowUp/
npm run build    # statischer Build nach dist/
```

## Indexierung (Staging vs. Produktion) – vollautomatisch

| Build-Domain | Ergebnis |
|---|---|
| `*.github.io`, `localhost`, `*.netlify.app`, `*.vercel.app`, `*.pages.dev`, `staging.*`, `preview.*` … | `<meta name="robots" content="noindex, nofollow">` auf jeder Seite, keine Sitemap |
| jede andere Domain (z. B. `www.gb-architekten.de`) | `index, follow`, `robots.txt` mit Sitemap, `sitemap.xml` |

- Der GitHub-Actions-Workflow übernimmt die Domain aus den Pages-Einstellungen (`actions/configure-pages`).
  Sobald dort eine eigene Domain eingetragen ist, wird beim nächsten Deploy automatisch indexierbar gebaut.
- Zweite Sicherung: Ein Inline-Script setzt `noindex`, falls ein Produktions-Build doch auf einer Staging-Domain ausgeliefert wird.
- Manueller Override (optional): Umgebungsvariable `SITE_INDEXABLE=true|false`.

Logik: `src/lib/site.ts`

## Struktur

- `src/data/` – Inhalte (Projekte, Büro, Team, Jobs) – Originaltexte
- `src/assets/projects/<slug>/` – Projektbilder (01 = Titelbild); werden beim Build als responsive WebP optimiert
- `public/logo/` – Logo als Vektor (SVG) und PNG in 2048 px
- `uploads/` – Ablage für zugelieferte Dateien

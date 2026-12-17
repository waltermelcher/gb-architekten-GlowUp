import type { ImageMetadata } from 'astro';

const all = import.meta.glob<{ default: ImageMetadata }>('../assets/projects/*/*.jpg', { eager: true });

const bySlug: Record<string, ImageMetadata[]> = {};
for (const [path, mod] of Object.entries(all).sort(([a], [b]) => a.localeCompare(b))) {
  const slug = path.split('/').at(-2)!;
  (bySlug[slug] ??= []).push(mod.default);
}

export const imagesFor = (slug: string): ImageMetadata[] => bySlug[slug] ?? [];
export const coverFor = (slug: string): ImageMetadata => imagesFor(slug)[0];

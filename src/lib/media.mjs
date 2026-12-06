// Static media catalogue. Markdown page ownership remains in Content Collections.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

const file = path.resolve(process.cwd(), 'handoff/data/media.json');
const media = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : { photos: [], pages: {}, clusters: [] };
const byFile = Object.fromEntries(media.photos.map(photo => [photo.file, photo]));

export const photo = name => byFile[name] || null;
export const cluster = id => (media.clusters.find(item => item.id === id)?.files || []).map(photo).filter(Boolean);

export function mediaFor(pageId) {
  const page = media.pages[pageId];
  if (!page) return { hero: null, gallery: [], note: null, confirm: false };
  return { hero: photo(page.hero), gallery: page.gallery.map(photo).filter(Boolean), note: page.note, confirm: Boolean(page.confirm) };
}

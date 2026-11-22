import { existsSync } from 'node:fs';
import path from 'node:path';
import { mediaFor, photo } from './floor-media.mjs';

export const blogCategories = { guide: 'Ръководства', comparison: 'Сравнения', case: 'Казуси', maintenance: 'Поддръжка' };
export const dateISO = value => new Date(value).toISOString().slice(0,10);
export const dateLabel = value => new Intl.DateTimeFormat('bg-BG', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(value));
export function blogImage(entry) {
  if (entry.data.heroImage) {
    const image = photo(path.basename(entry.data.heroImage));
    if (image && existsSync('public' + image.src)) return image;
  }
  return (entry.data.related || []).map(id => mediaFor(id).hero).find(image => image && existsSync('public' + image.src)) || null;
}

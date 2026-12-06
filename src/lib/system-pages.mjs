// Metadata for pages without Markdown frontmatter: hubs, /kontakti and legal pages.
// Source: handoff/data/system-pages.json — the same data the SEO reference was generated from.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

const file = path.resolve(process.cwd(), 'handoff/data/system-pages.json');
const data = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : { systemPages: [], hubs: [] };
const byUrl = new Map([...(data.systemPages || []), ...(data.hubs || [])].map((page) => [page.url, page]));

export function systemPage(url) {
  return byUrl.get(url) || null;
}

import type { APIRoute } from 'astro';
import { statSync } from 'node:fs';
import { SITE } from '../lib/seo.mjs';
import { content } from '../lib/content.mjs';
import { indexable } from '../lib/indexable.mjs';
export const prerender = true;
const escapeXml = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
export const GET: APIRoute = async () => {
  const [{ pages }, entries] = await Promise.all([content(), indexable()]);
  const fileDate = (file: string | null) => { try { return statSync(file!).mtime; } catch { return null; } };
  const lastmod = (entry: any) => {
    const date = entry.data?.updatedDate || entry.data?.pubDate || entry.data?.dateModified;
    if (date) return new Date(date).toISOString().slice(0, 10);
    if (entry.file) return fileDate(entry.file)?.toISOString().slice(0, 10) || '';
    if (entry.colls) {
      const dates = pages.filter((page: any) => entry.colls.includes(page.coll)).map((page: any) => fileDate(page.file)?.getTime() || 0);
      const newest = Math.max(0, ...dates);
      return newest ? new Date(newest).toISOString().slice(0, 10) : '';
    }
    return '';
  };
  const xml = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entries.map((entry: any) => {
    const modified = lastmod(entry);
    return `<url><loc>${escapeXml(SITE + (entry.url === '/' ? '/' : entry.url))}</loc>${modified ? `<lastmod>${modified}</lastmod>` : ''}</url>`;
  }).join('')}</urlset>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};

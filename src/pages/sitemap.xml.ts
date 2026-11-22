import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { SITE } from '../lib/floor-seo.mjs';
export const prerender = true;
const escapeXml = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
export const GET: APIRoute = async () => {
  const [pages, floors, applications, blogs, projects] = await Promise.all([
    getCollection('pages'), getCollection('nastilki'), getCollection('applications'), getCollection('blog'), getCollection('proekti'),
  ]);
  const entries = [
    ...pages.filter(entry => entry.data.slug !== 'home' && !entry.data.noindex && !entry.data.draft).map(entry => ({ url: `/${entry.data.slug}`, modified: entry.data.dateModified })),
    ...floors.filter(entry => !entry.data.noindex && !entry.data.draft).map(entry => ({ url: `/nastilki/${entry.data.slug}`, modified: entry.data.updatedDate })),
    ...applications.filter(entry => !entry.data.noindex && !entry.data.draft).map(entry => ({ url: `/nastilki/${entry.data.slug}`, modified: entry.data.updatedDate })),
    ...blogs.filter(entry => !entry.data.noindex && !entry.data.draft).map(entry => ({ url: `/blog/${entry.data.slug || entry.id}`, modified: entry.data.updatedDate || entry.data.pubDate })),
    ...projects.filter(entry => !entry.data.noindex && !entry.data.draft).map(entry => ({ url: `/proekti/${entry.data.slug}`, modified: entry.data.pubDate })),
  ];
  for (const url of ['/blog', '/nastilki', '/kontakti', '/galeria']) entries.push({ url, modified: undefined });
  entries.push({ url: '/proekti', modified: undefined });
  const xml = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entries.map(entry => `<url><loc>${escapeXml(SITE + (entry.url === '/' ? '/' : entry.url))}</loc>${entry.modified ? `<lastmod>${new Date(entry.modified).toISOString().slice(0,10)}</lastmod>` : ''}</url>`).join('')}</urlset>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};

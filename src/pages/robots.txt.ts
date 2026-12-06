import type { APIRoute } from 'astro';
import { SITE_CFG, SITE } from '../lib/seo.mjs';

export const prerender = true;

export const GET: APIRoute = () => {
  if (process.env.STAGING === '1') {
    return new Response('# STAGING — не се индексира\nUser-agent: *\nDisallow: /\n', {
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }
  const { allow = [], disallowPaths = [] } = SITE_CFG.robots || {};
  const lines = [
    '# EPOXY FLOORS — robots.txt',
    ...allow.flatMap((agent: string) => [`User-agent: ${agent}`, 'Allow: /', '']),
    'User-agent: *',
    ...disallowPaths.map((route: string) => `Disallow: ${route}`),
    'Allow: /',
    '',
    `Sitemap: ${SITE}/sitemap.xml`,
    '',
  ];
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};

import type { APIRoute } from 'astro';
import { SITE, SITE_CFG } from '../lib/seo.mjs';
import { indexable } from '../lib/indexable.mjs';

export const prerender = true;

export const GET: APIRoute = async () => {
  const all = await indexable();
  const sections: Array<[string, string[]]> = [
    ['## Системи (по вид настилка)', ['nastilki']],
    ['## Приложения (по индустрия)', ['applications']],
    ['## Страници', ['pages']],
    ['## Проекти (казуси)', ['proekti']],
    ['## Блог', ['blog']],
  ];
  const org = SITE_CFG.organization;
  const lines = [
    `# ${org.name}`, '',
    `> ${org.description} Базирани в ${org.address.addressLocality}, работим в цяла България.`, '',
    `Контакт: ${org.telephone} · безплатен оглед на обекта.`, '',
  ];
  for (const [heading, colls] of sections) {
    const entries = all.filter((entry: any) => colls.includes(entry.coll));
    if (!entries.length) continue;
    lines.push(heading);
    for (const entry of entries) lines.push(`- [${String(entry.title || entry.data?.title || '').split(':')[0]}](${SITE}${entry.url}): ${entry.data?.description || ''}`);
    lines.push('');
  }
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};

// Canonical sitemap/llms page registry built from Astro Content Collections.
import { content } from './content.mjs';
import { seoData } from './projects.mjs';

export const HUBS = [
  { url: '/nastilki', title: 'Подови настилки по система и приложение', data: {}, colls: ['nastilki', 'applications'] },
  { url: '/blog', title: 'Блог', data: {}, colls: ['blog'] },
  { url: '/proekti', title: 'Проекти', data: {}, colls: ['proekti'] },
];

export const SYSTEM_PAGES = [
  { url: '/kontakti', title: 'Контакти', data: { description: 'Телефон, имейл и адрес на EPOXY FLOORS в Шумен. Безплатен оглед на обекта и оферта за подова настилка навсякъде в България.' } },
  { url: '/galeria', title: 'Галерия', data: { description: 'Галерия със снимки на завършени подови настилки и изпълнени обекти.' } },
  { url: '/privacy-policy', title: 'Политика за поверителност', data: { noindex: true } },
  { url: '/politika-za-biskvitki', title: 'Политика за бисквитки', data: { noindex: true } },
];

export async function indexable() {
  const { pages } = await content();
  const entries = pages.filter(page => page.coll !== 'onboarding' && page.coll !== 'legal')
    .map(async page => page.coll === 'proekti'
      ? { ...page, data: await seoData(page, pages) }
      : page);
  const resolved = await Promise.all(entries);
  const indexableEntries = resolved.filter(page => !page.data.noindex && !page.data.draft)
    .map(page => ({ ...page, title: page.data.title || page.title }));
  return [...indexableEntries, ...HUBS, ...SYSTEM_PAGES.filter(page => !page.data.noindex)];
}

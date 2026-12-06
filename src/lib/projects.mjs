// Project case studies: derive presentation and SEO data from validated Content Collection entries.
import { cluster } from './media.mjs';
import { REDIRECTS } from './seo.mjs';

export const REQUIRED = { obekt: 'обект / индустрия', plosht: 'площ (кв.м)', sistemi: 'система', srok: 'срок (работни дни)' };
export const PENDING = 'Казус — чака данни от клиента';
export const STORY = { problem: 'Задачата', reshenie: 'Решението', rezultat: 'Резултатът' };

const has = value => value != null && value !== '' && !(Array.isArray(value) && !value.length);
const cap = value => value.charAt(0).toUpperCase() + value.slice(1);
const short = value => String(value).split(':')[0].split(' — ')[0].split(' | ')[0];
const firstSentence = value => (value ? String(value).split(/(?<=[.!?])\s/u)[0] : '');
const v = value => (/^[вф]/i.test(value) ? 'във' : 'в');
const withBrand = value => ([...value].length + 15 <= 60 ? `${value} | EPOXY FLOORS` : value);
const clip = (value, length) => ([...value].length <= length ? value : [...value].slice(0, length - 1).join('').replace(/\s+\S*$/, '') + '…');

const fit = (base, sentence, length) => {
  const count = value => [...value].length;
  if (!sentence || count(`${base} ${sentence}`) <= length) return sentence ? `${base} ${sentence}` : base;
  const cuts = [...sentence.matchAll(/, (?:(?:по|в|на|за|от|с|при) )?(?:който|която|което|които|така че|а) /g)].map(match => match.index);
  const dash = sentence.indexOf(' — ');
  if (dash > 0) cuts.push(dash);
  return cuts.map(index => `${base} ${sentence.slice(0, index)}.`).filter(value => count(value) <= length).sort((left, right) => count(right) - count(left))[0] || base;
};

const routes = {
  nastilki: slug => `/nastilki/${slug}`,
  applications: slug => `/nastilki/${slug}`,
  pages: slug => slug === 'home' ? '/' : `/${slug}`,
  blog: slug => `/blog/${slug}`,
  proekti: slug => `/proekti/${slug}`,
  legal: slug => `/${slug}`,
  onboarding: slug => `/onboarding/${slug}`,
};

const collectionPages = async () => (await import('./content.mjs')).content();

function entryFromCollection(entry) {
  if (entry.coll) return entry;
  const coll = entry.collection;
  const slug = entry.data.slug || entry.id;
  return { id: `${coll}/${entry.id}`, coll, slug, url: routes[coll](slug), title: entry.data.title, data: entry.data, body: entry.body || '' };
}

function projectData(project, allPages) {
  const page = entryFromCollection(project);
  const pages = allPages.map(entryFromCollection);
  const data = page.data;
  const byId = new Map(pages.map(candidate => [candidate.id, candidate]));
  const sys = (data.sistemi || []).map(id => byId.get(id)).filter(Boolean);
  const app = data.prilozhenie ? byId.get(data.prilozhenie) || null : null;
  const sysName = sys[0] ? short(sys[0].title) : null;
  const keyword = sys[0]?.data.keyword || sysName?.toLowerCase('bg-BG');
  const ok = data.obekt && sysName;
  const where = data.grad ? `, ${data.grad}` : '';
  const missing = Object.entries(REQUIRED).filter(([key]) => !has(data[key])).map(([, label]) => label);
  const photos = data.snimki?.length
    ? data.snimki.map(photo => ({ file: photo.file || photo.src, orient: photo.w > photo.h ? 'landscape' : null, thumb: photo.thumb || (photo.src.startsWith('/media/') ? photo.src.replace('/media/', '/media/thumb/') : null), ...photo }))
    : cluster(data.media);
  const hero = photos.find(photo => photo.file === data.hero || photo.src === data.hero) || photos.find(photo => photo.orient === 'landscape') || photos[0] || null;
  const title = data.title || (ok ? `${sysName} ${v(data.obekt)} ${data.obekt}${data.plosht ? ` — ${data.plosht} кв.м` : ''}${where}` : null);
  const description = data.description || (ok
    ? fit(clip(`${cap(data.obekt)}${data.grad ? ` в ${data.grad}` : ''}: ${[data.plosht && `${data.plosht} кв.м`, sysName.toLowerCase('bg-BG')].filter(Boolean).join(' ')}${data.srok ? `, положени за ${data.srok} работни дни` : data.godina ? `, изпълнени през ${data.godina} г` : ''}.`, 160), firstSentence(data.rezultat), 160)
    : null);

  return {
    page, sys, app, photos, hero, missing,
    complete: !missing.length && Object.keys(STORY).every(key => has(data[key])),
    title,
    seoTitle: data.seoTitle || (ok ? withBrand(`${cap(keyword)} ${v(data.obekt)} ${data.obekt}${where}`) : null),
    description,
    keyword: data.keyword || (ok ? `${keyword} ${data.obekt}` : null),
    noindex: Boolean(data.draft || data.noindex),
  };
}

/** Pure project derivation. Pass normalized content pages or Astro collection entries. */
export function derive(project, allPages) {
  if (!allPages) throw new Error('derive(project, allPages) requires Content Collection entries');
  return projectData(project, allPages);
}

function toSeoData(project, allPages) {
  const derived = projectData(project, allPages);
  return {
    ...derived.page.data,
    title: derived.title || PENDING,
    seoTitle: derived.seoTitle || `${PENDING} | EPOXY FLOORS`,
    description: derived.description || '',
    keyword: derived.keyword || '',
    noindex: derived.noindex,
    _project: derived,
  };
}

/** Async because the default source is the Astro Content Collection adapter. */
export async function seoData(project, allPages = null) {
  const pages = allPages || (await collectionPages()).pages;
  return toSeoData(project, pages);
}

/** Compatibility helper for Astro routes that already have project and service entries in memory. */
export function deriveProjects(projectEntries, serviceEntries) {
  const projects = projectEntries.map(entryFromCollection);
  const services = serviceEntries.map(entryFromCollection);
  const allPages = [...projects, ...services];
  return projects.map(project => {
    const derived = projectData(project, allPages);
    const data = toSeoData(project, allPages);
    const systems = derived.sys.map(system => ({ id: system.id, data: system.data, label: system.data.title, href: system.url, url: system.url }));
    return {
      id: project.id, url: project.url, data, systems,
      application: derived.app ? { id: derived.app.id, label: derived.app.data.title, href: derived.app.url, url: derived.app.url } : null,
      hero: derived.hero, x: derived,
    };
  });
}

export async function projects({ withDrafts = true } = {}) {
  const { pages } = await collectionPages();
  return pages.filter(page => page.coll === 'proekti' && (withDrafts || !page.data.draft)).map(page => ({ ...page, data: toSeoData(page, pages), x: projectData(page, pages) }));
}

export async function projectsFor(pageId) {
  const all = await projects();
  return all.filter(project => (project.data.sistemi || []).includes(pageId) || project.data.prilozhenie === pageId);
}

/** Merge generic redirect mapping with eligible project old URLs. */
export async function redirects() {
  const allProjects = await projects({ withDrafts: false });
  const byOldUrl = Object.fromEntries(allProjects.filter(project => project.data.oldUrl && !project.x.noindex).map(project => [project.data.oldUrl, project.url]));
  return REDIRECTS.map(rule => byOldUrl[rule.from] ? { ...rule, to: byOldUrl[rule.from], project: true } : rule);
}

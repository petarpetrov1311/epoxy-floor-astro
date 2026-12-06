// Route-aware SEO adapter. Content comes from Astro Content Collections through content.mjs.
import { content } from './content.mjs';
import { seoData } from './projects.mjs';
import { buildSeo } from './seo.mjs';
import { systemPage } from './system-pages.mjs';

const KIND = {
  nastilki: 'nastilka',
  applications: 'application',
  pages: 'page',
  // Legal pages have no SEO frontmatter; the handoff reference treats them as hub fallback.
  legal: 'hub',
  blog: 'blog',
  proekti: 'project',
};

/** Resolve page SEO by URL using Collection entries, then delegate rendering data to seo.mjs. */
export async function seoForUrl(url, fallback, options = {}) {
  const { pages } = await content();
  const page = pages.find((item) => item.url === url);
  const system = systemPage(url);

  if (!page) {
    const { kind = 'hub', ctx = {} } = options;
    return buildSeo(kind, { ...(system || {}), ...(fallback || {}) }, url, ctx);
  }

  const kind = page.slug === 'home' ? 'home' : KIND[page.coll];
  if (!kind) throw new Error(`No SEO kind configured for collection "${page.coll}" (${page.id})`);

  let data = page.data;
  if (kind === 'project') {
    data = await seoData(page, pages);
  }
  if (page.coll === 'legal' && system) {
    data = { ...data, ...system };
  }

  const { data: overrides = {}, ctx = {} } = options;
  data = { ...data, ...overrides };

  return buildSeo(kind, data, page.url, {
    body: page.body,
    all: pages.filter((item) => item.coll !== 'onboarding'),
    self: page.url,
    pageId: page.id,
    ...ctx,
  });
}

export async function relatedLinks(ids = []) {
  const { pages } = await content();
  return ids
    .map((id) => pages.find((page) => page.id === id))
    .filter(Boolean)
    .map((page) => ({ url: page.url, title: page.title, navLabel: page.data.navLabel, coll: page.coll }));
}

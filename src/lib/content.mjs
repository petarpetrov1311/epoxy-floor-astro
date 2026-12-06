// Shared build-time content adapter. Markdown is loaded and validated by Astro Content Collections.
import { getCollection } from 'astro:content';

export const ROUTES = {
  nastilki: slug => `/nastilki/${slug}`,
  applications: slug => `/nastilki/${slug}`,
  pages: slug => slug === 'home' ? '/' : `/${slug}`,
  blog: slug => `/blog/${slug}`,
  proekti: slug => `/proekti/${slug}`,
  legal: slug => `/${slug}`,
  onboarding: slug => `/onboarding/${slug}`,
};

let cache;
export function content() {
  cache ||= Promise.all([
    getCollection('nastilki'), getCollection('applications'), getCollection('pages'),
    getCollection('blog'), getCollection('proekti'), getCollection('legal'), getCollection('onboarding'),
  ]).then(collections => {
    const pages = collections.flatMap(entries => entries.map(entry => {
      const coll = entry.collection;
      const data = entry.data;
      const slug = data.slug || entry.id;
      return {
        id: `${coll}/${entry.id}`, coll, file: entry.filePath || null, slug,
        url: ROUTES[coll](slug), title: data.title, data, body: entry.body || '',
      };
    }));
    return { pages };
  });
  return cache;
}

// Node test fixtures only. Production pages load content with Astro Content Collections.
import { readFileSync, readdirSync } from 'node:fs';
import { load } from 'js-yaml';
import { blogCategories } from '../src/lib/blog-content.mjs';
import { blogImage } from '../src/lib/blog-content.mjs';

export const floorRegistry = ['nastilki','applications','pages','blog'].flatMap(collection => readdirSync(`handoff/content/${collection}`).filter(file => file.endsWith('.md') && !file.startsWith('_')).map(file => {
  const source = readFileSync(`handoff/content/${collection}/${file}`, 'utf8');
  const fm = source.match(/^---\s*\r?\n([\s\S]*?)\r?\n---/);
  const data = load(fm[1]);
  const id = file.replace(/\.md$/, '');
  data.slug ||= id;
  const url = collection === 'pages' ? (data.slug === 'home' ? '/' : `/${data.slug}`) : collection === 'blog' ? `/blog/${data.slug}` : `/nastilki/${data.slug}`;
  return { id: `${collection}/${id}`, collection, data, url };
}));
export const floorRelated = (ids = []) => ids.map(id => floorRegistry.find(entry => entry.id === id)).filter(entry => entry?.url && !entry.data.noindex && !entry.data.draft);
export const blogEntries = floorRegistry.filter(entry => entry.collection === 'blog').map(entry => {
  const body = readFileSync(`handoff/content/${entry.id}.md`, 'utf8').replace(/^---\s*\r?\n[\s\S]*?\r?\n---\s*/, '');
  return { ...entry, body, image: blogImage(entry), readTime: `${Math.max(1,Math.ceil(body.split(/\s+/u).length / 200))} мин`, category: blogCategories[entry.data.category] };
});
export const publishedBlogEntries = blogEntries.filter(entry => !entry.data.draft && !entry.data.noindex).sort((a,b) => new Date(b.data.pubDate) - new Date(a.data.pubDate));

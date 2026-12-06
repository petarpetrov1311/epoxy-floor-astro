import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { load } from 'js-yaml';
import { services } from '../src/data/services.js';
import { publishedProjects } from './project-fixtures.mjs';

// Run after the production build. These checks inspect HTML before any JS runs.
const read = path => readFileSync(join('dist', path), 'utf8');
const home = read('index.html');
const escapeHtml = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const decodeHtml = text => text.replaceAll('&amp;', '&').replaceAll('&quot;', '"').replaceAll('&#39;', "'").replaceAll('&#x27;', "'").replaceAll('&lt;', '<').replaceAll('&gt;', '>');
const visibleText = html => decodeHtml(html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<svg[\s\S]*?<\/svg>/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const plainMarkdown = text => text
  .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
  .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
  .replace(/\*\*([^*]+)\*\*/g, '$1')
  .replace(/\*([^*]+)\*/g, '$1')
  .replace(/`([^`]+)`/g, '$1')
  .replace(/\s+/g, ' ').trim();
const contentRoute = reference => {
  const [collection, id] = reference.split('/');
  const source = readFileSync(join('handoff/content', collection, `${id}.md`), 'utf8');
  const slug = source.match(/^slug: (.+)$/m)?.[1].trim() || id;
  if (collection === 'pages') return slug === 'home' ? '/' : `/${slug}`;
  if (collection === 'legal') return `/${id}`;
  if (collection === 'nastilki' || collection === 'applications') return `/nastilki/${slug}`;
  return `/${collection}/${slug}`;
};
for (const file of readdirSync('handoff/content/nastilki').filter(file => file.endsWith('.md'))) {
  const source = readFileSync(join('handoff/content/nastilki', file), 'utf8');
  const id = file.replace('.md', '');
  const slug = source.match(/^slug: (.+)$/m)[1].trim();
  for (const route of new Set([id, slug])) {
    const html = read(`nastilki/${route}/index.html`);
    assert(!html.includes('<astro-island'), `${route} must render without React hydration`);
    assert.equal((html.match(/<h1\b/g) || []).length, 1, `${route} must have one h1`);
    const faqCount = [...source.matchAll(/^  - q: /gm)].length;
    assert.equal((html.match(/<details class="home-faq"/g) || []).length, faqCount, `${route} must prerender all FAQs`);
    for (const [, heading] of source.matchAll(/^#{2,3} (.+)$/gm)) assert(html.includes(escapeHtml(heading.trim())), `${route} missing Markdown heading ${heading}`);
  }
  assert(home.includes(`href="/nastilki/${slug}"`), `${slug} missing from homepage navigation`);
}
for (const [slug, faqCount] of [['za-nas', 4], ['tsena-nastilki', 5], ['tehnologia-i-materiali', 4], ['sravneniya', 3]]) {
  const html = read(`${slug}/index.html`);
  assert(!html.includes('<astro-island'), `${slug} must render without React hydration`);
  assert.equal((html.match(/<details class="home-faq"/g) || []).length, faqCount, `${slug} must prerender every FAQ`);
  assert.equal((html.match(/<h1\b/g) || []).length, 1, `${slug} must have one main heading`);
  const article = html.match(/<article\b[\s\S]*?<\/article>/)?.[0];
  assert(article?.includes('<h2'), `${slug} must include its Markdown body in initial HTML`);
  const source = readFileSync(join('handoff/content/pages', `${slug}.md`), 'utf8');
  const data = load(source.match(/^---\r?\n([\s\S]*?)\r?\n---/)[1]);
  const body = source.slice(source.indexOf('\n---', 4) + 4);
  const articleText = visibleText(article);
  const pageText = visibleText(html);
  assert(pageText.includes(plainMarkdown(data.title)), `${slug} is missing its Markdown title`);
  for (const faq of data.faqs || []) {
    assert(pageText.includes(plainMarkdown(faq.q)) && pageText.includes(plainMarkdown(faq.a)), `${slug} is missing FAQ content: ${faq.q}`);
  }
  for (const reference of data.related || []) {
    const route = contentRoute(reference);
    assert(html.includes(`href="${route}"`), `${slug} is missing related link ${reference} (${route})`);
  }
  for (const block of body.split(/\r?\n\r?\n/)) {
    const value = block.trim();
    if (!value) continue;
    if (value.startsWith('|')) {
      for (const row of value.split(/\r?\n/).filter(line => line.startsWith('|') && !/^\|[\s:|-]+\|$/.test(line))) {
        for (const cell of row.split('|').slice(1, -1)) {
          const expected = plainMarkdown(cell);
          if (expected) assert(articleText.includes(expected), `${slug} is missing Markdown table cell: ${expected.slice(0, 80)}`);
        }
      }
      continue;
    }
    const isList = /^(?:[-*]|\d+\.)\s/m.test(value);
    const lines = isList ? value.split(/\r?\n/).filter(line => /^(?:[-*]|\d+\.)\s/.test(line)) : [value];
    for (const line of lines) {
      const expected = plainMarkdown(line.replace(/^#{1,6}\s+/, '').replace(/^(?:[-*]|\d+\.)\s+/, ''));
      if (expected) assert(articleText.includes(expected), `${slug} is missing Markdown content: ${expected.slice(0, 80)}`);
    }
  }
}
const epoxy = read('nastilki/epoksidni/index.html');
assert(!epoxy.includes('<astro-island'), 'Epoxy flooring content must render without React hydration');
assert.equal((epoxy.match(/<details class="home-faq"/g) || []).length, 7, 'All seven epoxy FAQs must be prerendered');
assert(epoxy.includes('<table>') && epoxy.includes('6–12 mm'), 'Technical comparison must be present in initial HTML');
const islands = [...home.matchAll(/<astro-island\b[^>]*component-url="([^"]+)"/g)].map(match => match[1]);
assert.equal(islands.length, 1, 'Only the quote form should hydrate');
for (const name of ['QuoteForm']) {
  assert(islands.some(url => url.includes(name)), `${name} island is missing`);
}
for (const value of ['20+ години', '280 000 кв.м', '1 500 обекта', 'Немски и холандски материали', 'Гаранция 5 години по договор']) {
  const stats = home.match(/<section id="stats"[\s\S]*?<\/section>/)?.[0];
  assert(stats?.includes(value), `Final statistic ${value} must exist before hydration`);
}
const renderedCounters = [...home.matchAll(/<span class="stats-value"[^>]*data-target="(\d+)"[^>]*>(.*?)<\/span>/g)];
assert.equal(renderedCounters.length, 4, 'All numeric statistics must be present in initial HTML');
assert.deepEqual(renderedCounters.map(([, target]) => Number(target)), [20, 280000, 1500, 5], 'SSR must output the real final counter values');
assert(home.includes('name="message"'), 'Quote form must be prerendered');
assert(!home.includes('style="opacity:0'), 'Initial content must not be hidden by animation');
const sitemap = read('sitemap.xml');
assert(sitemap.includes('/proekti</loc>'), 'Project index must be included in the sitemap');
for (const project of publishedProjects) {
  const html = read(`proekti/${project.data.slug}/index.html`);
  assert(!html.includes('<astro-island'), `${project.data.slug} must render without hydration`);
  assert(!html.includes('data-astro-island'), `${project.data.slug} must not hydrate project content`);
  assert.equal((html.match(/<h1\b/g) || []).length, 1, `${project.data.slug} must have one H1`);
  assert(html.includes(`<meta name="robots" content="${project.data.noindex ? 'noindex, follow' : 'index, follow'}"`), `${project.data.slug} has incorrect robots metadata`);
  assert(html.includes('<link rel="canonical"'), `${project.data.slug} must have a canonical URL`);
  assert(html.includes('application/ld+json'), `${project.data.slug} must include JSON-LD`);
  assert(html.includes('Липсва'), `${project.data.slug} must show missing technical facts`);
  assert(html.includes(project.data.problem) && html.includes(project.data.reshenie) && html.includes(project.data.rezultat), `${project.data.slug} must prerender its case study content`);
  assert(!sitemap.includes(`${project.url}</loc>`), `${project.data.slug} is noindex and must not appear in sitemap`);
  for (const photo of project.data.snimki) {
    assert(html.includes(`src="${photo.src}"`), `${project.data.slug} is missing rendered image ${photo.src}`);
    assert(readFileSync(join('public', photo.src.slice(1))).length > 0, `Missing public project image ${photo.src}`);
  }
}
const redirects = read('_redirects');
for (const project of publishedProjects.filter(({ data }) => data.oldUrl && !data.noindex)) {
  assert(redirects.includes(`${project.data.oldUrl} ${project.url} 301`), `${project.data.slug} must have a 301 redirect from ${project.data.oldUrl}`);
}
const redirectMap = load(readFileSync('handoff/data/redirects.yaml', 'utf8')).redirects;
for (const rule of redirectMap) {
  const source = rule.from.replace(/\/$/, '') || '/';
  const destination = rule.to.replace(/\/$/, '') || '/';
  if (source === '/' || source === destination) continue;
  assert(redirects.includes(`${source} ${destination} 301`), `${source} must have a 301 redirect to ${destination}`);
}
const sectionIds = [...home.matchAll(/<section id="([^"]+)"/g)].map(match => match[1]);
assert.deepEqual(sectionIds, ['hero', 'stats', 'services', 'problems', 'why-choose-us', 'benefits', 'faq', 'contact']);
for (const image of ['logo-navbar.png', 'logo-hero-footer.png']) {
  assert(home.includes(image), `Missing original logo: ${image}`);
  assert(readFileSync(join('dist/images/site', image)).length > 0);
}
for (const [slug, service] of Object.entries(services)) {
  if (slug !== 'mnogoslojni') continue;
  const html = read(`nastilki/${slug}/index.html`);
  assert(html.includes(service.description), `Missing original description for ${slug}`);
  assert(html.includes(service.description2), `Missing secondary description for ${slug}`);
  for (const image of service.gallery) assert(html.includes(image), `Missing gallery image for ${slug}`);
  assert(!html.includes('visibility:hidden'), `Gallery hidden before hydration for ${slug}`);
}
function* htmlFiles(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) yield* htmlFiles(path);
    else if (entry.name.endsWith('.html')) yield path;
  }
}
let pages = 0;
for (const path of htmlFiles('dist')) {
  const html = readFileSync(path, 'utf8');
  assert(!html.includes('\u0000') && !html.includes('\ufffd'), `Corrupted text in ${path}`);
  assert(!/<astro-island[^>]*component-url="[^"]*(Navbar|Footer|HomePage|ServicePageLayout)/.test(html), `Whole-page/static component hydration in ${path}`);
  assert(!html.includes('style="opacity:0'), `Hidden initial content in ${path}`);
  if (path.includes('blogove') || path.includes('galeria')) {
    assert(!html.includes('<astro-island'), `Unexpected React hydration in ${path}`);
  }
  pages++;
}
console.log(`Static HTML checks passed for ${pages} pages; homepage hydrates only the quote form.`);

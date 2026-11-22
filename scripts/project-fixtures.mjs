// Test-only fixture loader. Production routes load these same entries through Astro Content Collections.
import { readFileSync, readdirSync } from 'node:fs';
import { load } from 'js-yaml';
import { deriveProjects } from '../src/lib/projects.mjs';

function entries(collection) {
  return readdirSync(`handoff/content/${collection}`).filter(file => file.endsWith('.md') && !file.startsWith('_')).map(file => {
    const source = readFileSync(`handoff/content/${collection}/${file}`, 'utf8');
    const frontmatter = source.match(/^---\s*\r?\n([\s\S]*?)\r?\n---/);
    return { id: file.replace(/\.md$/, ''), collection, data: load(frontmatter[1]) };
  });
}
const serviceEntries = [...entries('nastilki'), ...entries('applications')];
const projects = deriveProjects(entries('proekti'), serviceEntries);
export const publishedProjects = projects.filter(project => !project.data.draft);
export const projectRedirects = projects.filter(project => project.data.oldUrl).map(({ data, url }) => ({ source: data.oldUrl, destination: url, statusCode: 301 }));

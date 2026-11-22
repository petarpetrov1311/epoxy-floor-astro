import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const fromDir = (dir: string) => glob({
  pattern: '[!_]*.md',
  base: `./handoff/content/${dir}`,
  generateId: ({ entry }) => entry.replace(/\.md$/, ''),
});

const date = z.union([z.date(), z.string().regex(/^\d{4}-\d{2}-\d{2}$/).transform((s) => new Date(s))]);
const pageRef = z.string().regex(/^(nastilki|applications|pages|blog|proekti)\/[a-z0-9-]+$/);
const slug = z.string().regex(/^[a-z0-9-]+$/);
const faq = z.object({ q: z.string(), a: z.string(), price: z.boolean().optional() }).strict();
const seo = {
  title: z.string(), slug, seoTitle: z.string(), description: z.string(), keyword: z.string(),
  keywords: z.array(z.string()).optional(), related: z.array(pageRef).optional(), ogImage: z.string().nullish(),
  noindex: z.boolean().optional(), faqs: z.array(faq).optional(),
};

const nastilki = defineCollection({ loader: fromDir('nastilki'), schema: z.object({
  ...seo, subtitle: z.string(), navLabel: z.string(), navOrder: z.number().int(), type: z.literal('nastilka'),
  category: z.enum(['industrial', 'decorative', 'special']), heroImage: z.string().optional(),
  features: z.array(z.string()), applications: z.array(z.string()),
}).passthrough() });
const applications = defineCollection({ loader: fromDir('applications'), schema: z.object({
  ...seo, subtitle: z.string(), navLabel: z.string(), type: z.literal('application'), serviceType: z.string(),
  keyBenefit: z.string(), heroImage: z.string().optional(),
}).passthrough() });
const pages = defineCollection({ loader: fromDir('pages'), schema: z.object({
  ...seo, subtitle: z.string().optional(), type: z.literal('page'), schemaType: z.string().optional(),
}).passthrough() });
const blog = defineCollection({ loader: fromDir('blog'), schema: z.object({
  ...seo, slug: slug.optional(), pubDate: date, updatedDate: date.optional(), category: z.string(), tags: z.array(z.string()).optional(), heroImage: z.string().nullish(),
}).passthrough() });
const nullableNum = z.number().nullable();
const proekti = defineCollection({ loader: fromDir('proekti'), schema: z.object({
  slug, draft: z.boolean().optional(), obekt: z.string().nullable(), plosht: nullableNum, sistemi: z.array(pageRef),
  srok: nullableNum, prilozhenie: pageRef.nullable(), grad: z.string().nullable(), godina: nullableNum,
  pubDate: date.nullish(), klient: z.string().nullable(), problem: z.string().nullable(), reshenie: z.string().nullable(),
  rezultat: z.string().nullable(), otziv: z.object({ text: z.string(), avtor: z.string() }).strict().nullable(),
  snimki: z.array(z.object({ src: z.string(), alt: z.string(), w: z.number(), h: z.number() }).passthrough()),
  hero: z.string().nullish(), oldUrl: z.string().nullable(), title: z.string().optional(), seoTitle: z.string().optional(),
  description: z.string().optional(), keyword: z.string().optional(), noindex: z.boolean().optional(),
}).passthrough() });
const legal = defineCollection({ loader: fromDir('legal'), schema: z.object({ title: z.string(), updated: z.coerce.date().nullable(), status: z.enum(['template', 'final']) }).strict() });
const onboarding = defineCollection({ loader: fromDir('onboarding'), schema: z.object({
  title: z.string(), purpose: z.string(), intro: z.string(),
  steps: z.array(z.object({ step: z.number().int(), question: z.string(), options: z.array(z.string()) }).strict()),
  rules: z.array(z.object({ when: z.array(z.string()), recommend: z.string() }).strict()),
  logicText: z.string(), closing: z.string(),
}).strict() });

export const collections = { nastilki, applications, pages, blog, proekti, legal, onboarding };

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import assert from 'assert';

import { PAGE_METADATA } from '../frontend/src/seo/data/pageMetadata.js';
import { VIDEO_CATEGORIES } from '../frontend/src/seo/data/categories.js';
import { BLOG_ARTICLES } from '../frontend/src/seo/data/articles.js';
import { buildCanonicalUrl } from '../frontend/src/seo/utils/canonicalUrl.js';
import {
  buildOrganizationSchema,
  buildWebsiteSchema,
  buildVideoSchema,
  buildProfileSchema,
  buildArticleSchema,
  buildBreadcrumbSchema,
} from '../frontend/src/seo/schemas/index.js';
import { normalizePublicVideo, buildPublicCreators } from '../frontend/src/seo/data/publicCatalog.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

let passed = 0;
let failed = 0;

function check(name, fn) {
  try {
    fn();
    console.log(`PASS: ${name}`);
    passed++;
  } catch (err) {
    console.error(`FAIL: ${name} -> ${err.message}`);
    failed++;
  }
}

// 1. Metadata uniqueness & completeness
check('All public pages have unique titles and descriptions', () => {
  const publicPages = Object.values(PAGE_METADATA).filter((p) => !p.noIndex);
  const titles = new Set();
  const descriptions = new Set();
  for (const page of publicPages) {
    assert(page.title && page.title.length >= 15, `Missing/short title for ${page.path}`);
    assert(page.description && page.description.length >= 40, `Missing/short description for ${page.path}`);
    assert(!titles.has(page.title), `Duplicate title: ${page.title}`);
    assert(!descriptions.has(page.description), `Duplicate description: ${page.description}`);
    titles.add(page.title);
    descriptions.add(page.description);
  }
});

// 2. Private routes marked noIndex
check('Private & admin routes are marked noIndex', () => {
  for (const key of ['auth', 'dashboard', 'studio', 'enterpriseHub', 'opportunities', 'admin', 'bookingConfirmation', 'notFound']) {
    assert(PAGE_METADATA[key]?.noIndex === true, `${key} must be noIndex: true`);
  }
});

// 3. Canonical URL normalization
check('Canonical URLs normalize to https://www.onevoo.in without trailing slashes or query params', () => {
  assert.strictEqual(buildCanonicalUrl('/'), 'https://www.onevoo.in/');
  assert.strictEqual(buildCanonicalUrl('/discover/'), 'https://www.onevoo.in/discover');
  assert.strictEqual(buildCanonicalUrl('/discover?q=test&utm_source=x'), 'https://www.onevoo.in/discover');
  assert.strictEqual(buildCanonicalUrl('https://onevoo.in/brands/'), 'https://www.onevoo.in/brands');
});

// 4. Schema.org JSON-LD validation
check('Organization, WebSite, VideoObject, ProfilePage, Article, BreadcrumbList schemas are valid', () => {
  const org = buildOrganizationSchema();
  assert.strictEqual(org['@type'], 'Organization');
  assert(org.url.startsWith('https://www.onevoo.in'));

  const web = buildWebsiteSchema();
  assert.strictEqual(web['@type'], 'WebSite');
  assert(web.potentialAction?.target?.urlTemplate.includes('/discover?q='));

  const sampleVideos = [
    normalizePublicVideo({
      id: 'seo-sample-1',
      title: 'Indie Acoustic Studio Session',
      creator_name: 'Sample Creator',
      creator_handle: 'sample.creator',
      thumbnail_url: 'https://www.onevoo.in/onevoo-logo.png',
      city: 'Mumbai',
      caption: 'Music and dance live studio performance',
      status: 'APPROVED',
    }, 0),
  ];
  const vidSchema = buildVideoSchema(sampleVideos[0]);
  assert.strictEqual(vidSchema['@type'], 'VideoObject');
  assert(vidSchema.name && vidSchema.description && vidSchema.thumbnailUrl?.length && vidSchema.uploadDate);

  const creators = buildPublicCreators(sampleVideos);
  assert(creators.length > 0, 'Public creators should not be empty');
  const profSchema = buildProfileSchema(creators[0]);
  assert.strictEqual(profSchema['@type'], 'ProfilePage');
  assert(!JSON.stringify(profSchema).includes('@gmail.com'), 'Profile schema must not leak personal email');

  const artSchema = buildArticleSchema(BLOG_ARTICLES[0]);
  assert.strictEqual(artSchema['@type'], 'Article');

  const bcSchema = buildBreadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Discover', path: '/discover' }]);
  assert.strictEqual(bcSchema['@type'], 'BreadcrumbList');
  assert.strictEqual(bcSchema.itemListElement.length, 2);
});

// 5. Categories definition check
check('All defined categories have valid slugs and labels', () => {
  assert(VIDEO_CATEGORIES.length > 0, 'VIDEO_CATEGORIES must not be empty');
  for (const cat of VIDEO_CATEGORIES) {
    assert(cat.slug && cat.name, `Invalid category entry: ${JSON.stringify(cat)}`);
  }
});

// 6. robots.txt and sitemaps exist and are valid
check('robots.txt, sitemap.xml, and video-sitemap.xml exist and are valid', () => {
  const robots = fs.readFileSync(path.join(rootDir, 'frontend/public/robots.txt'), 'utf-8');
  assert(robots.includes('User-agent: *'));
  assert(robots.includes('Disallow: /dashboard'));
  assert(robots.includes('Disallow: /admin'));
  assert(robots.includes('Sitemap: https://www.onevoo.in/sitemap.xml'));
  assert(robots.includes('Sitemap: https://www.onevoo.in/video-sitemap.xml'));

  const sitemap = fs.readFileSync(path.join(rootDir, 'frontend/public/sitemap.xml'), 'utf-8');
  assert(sitemap.includes('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'));
  assert(!sitemap.includes('/dashboard'));
  assert(!sitemap.includes('/admin'));
  assert(!sitemap.includes('/auth'));

  const videoSitemap = fs.readFileSync(path.join(rootDir, 'frontend/public/video-sitemap.xml'), 'utf-8');
  assert(videoSitemap.includes('xmlns:video="http://www.google.com/schemas/sitemap-video/1.1"'));
});

// 7. Built index.html check (if dist exists)
check('Built frontend/dist/index.html contains canonical and Open Graph tags', () => {
  const distIndex = path.join(rootDir, 'frontend/dist/index.html');
  if (fs.existsSync(distIndex)) {
    const html = fs.readFileSync(distIndex, 'utf-8');
    assert(html.includes('rel="canonical"'), 'Missing canonical in dist/index.html');
    assert(html.includes('property="og:title"'), 'Missing og:title in dist/index.html');
    assert(html.includes('name="twitter:card"'), 'Missing twitter:card in dist/index.html');
  }
});

console.log(`\nSEO Validation Summary: ${passed} passed, ${failed} failed.`);
if (failed > 0) {
  process.exit(1);
}

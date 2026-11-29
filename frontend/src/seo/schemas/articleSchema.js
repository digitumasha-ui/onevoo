import { SITE_CONFIG } from '../config/siteConfig.js';
import { buildCanonicalUrl } from '../utils/canonicalUrl.js';

export function buildArticleSchema(article) {
  if (!article || !article.title || !article.slug) return null;

  const url = buildCanonicalUrl(`/blog/${article.slug}`);
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    '@id': `${url}#article`,
    headline: article.title,
    description: article.description,
    mainEntityOfPage: url,
    datePublished: article.publishedAt,
    dateModified: article.updatedAt || article.publishedAt,
    inLanguage: 'en-IN',
    author: typeof article.author === 'object' ? {
      '@type': 'Person',
      name: article.author.name,
      jobTitle: article.author.role,
      image: article.author.avatar ? (article.author.avatar.startsWith('http') ? article.author.avatar : `${SITE_CONFIG.domain}${article.author.avatar}`) : undefined,
      url: `${SITE_CONFIG.domain}/about`,
    } : {
      '@type': 'Organization',
      name: article.author || 'Onevoo Editorial Team',
      url: `${SITE_CONFIG.domain}/about`,
    },
    publisher: {
      '@type': 'Organization',
      name: SITE_CONFIG.brandName,
      url: `${SITE_CONFIG.domain}/`,
      logo: {
        '@type': 'ImageObject',
        url: SITE_CONFIG.logoUrl,
      },
    },
    ...(article.coverImage ? { image: [article.coverImage] } : {}),
  };
}

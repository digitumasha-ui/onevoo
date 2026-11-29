import { buildCanonicalUrl } from '../utils/canonicalUrl.js';

/**
 * Builds Schema.org BreadcrumbList JSON-LD.
 * @param {Array<{ name: string, path: string }>} items
 */
export function buildBreadcrumbSchema(items = []) {
  if (!Array.isArray(items) || items.length === 0) return null;

  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: buildCanonicalUrl(item.path),
    })),
  };
}

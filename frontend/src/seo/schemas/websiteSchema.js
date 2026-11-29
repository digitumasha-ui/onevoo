import { SITE_CONFIG } from '../config/siteConfig.js';

export function buildWebsiteSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE_CONFIG.domain}/#website`,
    name: SITE_CONFIG.brandName,
    url: `${SITE_CONFIG.domain}/`,
    description: SITE_CONFIG.defaultDescription,
    inLanguage: SITE_CONFIG.language,
    publisher: {
      '@id': `${SITE_CONFIG.domain}/#organization`,
    },
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${SITE_CONFIG.domain}/discover?q={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };
}

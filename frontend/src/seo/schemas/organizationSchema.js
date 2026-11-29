import { SITE_CONFIG } from '../config/siteConfig.js';

export function buildOrganizationSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${SITE_CONFIG.domain}/#organization`,
    name: SITE_CONFIG.brandName,
    url: `${SITE_CONFIG.domain}/`,
    foundingDate: '2026',
    logo: {
      '@type': 'ImageObject',
      url: SITE_CONFIG.logoUrl,
    },
    description: SITE_CONFIG.defaultDescription,
    areaServed: {
      '@type': 'Country',
      name: 'India',
    },
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer support',
      email: SITE_CONFIG.contactEmail,
      availableLanguage: ['English', 'Hindi'],
    },
    sameAs: SITE_CONFIG.socialLinks,
  };
}

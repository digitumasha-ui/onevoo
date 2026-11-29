/**
 * Onevoo Centralized Site & SEO Configuration
 * Preferred canonical domain: https://www.onevoo.in
 */

export const SITE_CONFIG = {
  brandName: 'Onevoo',
  legalName: 'Onevoo',
  tagline: 'A Home for Short Videos, Creators and Brand Collaborations',
  domain: 'https://www.onevoo.in',
  alternateDomain: 'https://onevoo.in',
  locale: 'en_IN',
  language: 'en-IN',
  country: 'IN',
  defaultTitle: 'Onevoo — Short-Form Video, Creators & Brand Collaboration Platform',
  titleTemplate: '%s | Onevoo',
  defaultDescription:
    'Discover short-form videos, Indian creators, and verified brand collaborations on Onevoo. Built for creators, viewers, and brands with production tools and milestone escrow.',
  defaultOgImage: 'https://www.onevoo.in/onevoo-logo.png',
  logoUrl: 'https://www.onevoo.in/onevoo-icon.png',
  contactEmail: 'hello@onevoo.in',
  privacyEmail: 'privacy@onevoo.com',
  twitterHandle: '@onevoo_in',
  socialLinks: [
    'https://www.instagram.com/onevoo.in',
    'https://x.com/onevoo_in',
  ],
  analytics: {
    gaMeasurementId: import.meta.env?.VITE_GA_MEASUREMENT_ID || '',
    gtmId: import.meta.env?.VITE_GTM_ID || '',
    gscVerification: import.meta.env?.VITE_GSC_VERIFICATION || '',
    bingVerification: import.meta.env?.VITE_BING_VERIFICATION || '',
  },
};

export default SITE_CONFIG;

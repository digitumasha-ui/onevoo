/**
 * Keyword-to-Page Mapping (Anti-Cannibalization Registry)
 * Maps primary search intents to unique canonical routes on Onevoo.
 */

export const KEYWORD_MAPPING = [
  {
    path: '/',
    intent: 'Commercial / Branded',
    audience: 'Creators, Brands, Viewers',
    primaryKeywords: ['Onevoo', 'short video creator platform India', 'creator collaboration platform'],
  },
  {
    path: '/discover',
    intent: 'Discovery / Informational',
    audience: 'Viewers, Brands',
    primaryKeywords: ['watch short videos online', 'Indian short video platform', 'discover new creators'],
  },
  {
    path: '/creators',
    intent: 'Commercial / Discovery',
    audience: 'Brands, Viewers',
    primaryKeywords: ['Indian content creators directory', 'creator portfolio platform', 'find content creators'],
  },
  {
    path: '/for-creators',
    intent: 'Commercial / Acquisition',
    audience: 'Creators',
    primaryKeywords: ['platform for content creators', 'upload short videos', 'creator community platform'],
  },
  {
    path: '/brands',
    intent: 'Commercial / B2B Lead Gen',
    audience: 'Brands & Agencies',
    primaryKeywords: ['creator brand collaboration platform', 'find content creators for brands', 'influencer campaign management'],
  },
  {
    path: '/content-management',
    intent: 'Commercial / Product',
    audience: 'Creators, Production Teams',
    primaryKeywords: ['video content management', 'creator content management', 'production call sheet software'],
  },
  {
    path: '/blog',
    intent: 'Informational',
    audience: 'Creators, Brands',
    primaryKeywords: ['how to grow as a content creator', 'short video content ideas', 'brand partnerships for creators'],
  },
  {
    path: '/about',
    intent: 'Navigational / Trust',
    audience: 'All',
    primaryKeywords: ['about Onevoo', 'Onevoo creator platform India'],
  },
  {
    path: '/contact',
    intent: 'Transactional / Support',
    audience: 'Brands, Creators',
    primaryKeywords: ['contact Onevoo', 'brand partnership inquiry Onevoo'],
  },
];

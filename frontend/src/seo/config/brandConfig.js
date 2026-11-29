/**
 * Onevoo Brand Positioning & Audience Segmentation
 */

export const BRAND_CONFIG = {
  positioning: 'Onevoo — A Home for Short Videos, Creators and Brand Collaborations.',
  audiences: {
    viewers: {
      id: 'viewers',
      label: 'Viewers',
      headline: 'Discover Short Videos & Authentic Creators Across India',
      primaryAction: { label: 'Discover Videos', to: '/discover' },
    },
    creators: {
      id: 'creators',
      label: 'Creators',
      headline: 'Build Your Creator Portfolio & Land Brand Collaborations',
      primaryAction: { label: 'Join as a Creator', to: '/for-creators' },
    },
    brands: {
      id: 'brands',
      label: 'Brands',
      headline: 'Partner with Vetted Short-Video Creators & Manage Production',
      primaryAction: { label: 'Explore Brand Solutions', to: '/brands' },
    },
  },
};

export default BRAND_CONFIG;

/**
 * Centralized Page-Level Metadata Registry
 * Every public route has a unique title, description, and canonical path.
 * Private / transactional routes are explicitly marked noIndex: true.
 */

export const PAGE_METADATA = {
  home: {
    path: '/',
    title: 'Onevoo — Short-Form Video, Creators & Brand Collaboration Platform',
    description:
      'Onevoo is a home for short-form videos, Indian creators, and verified brand collaborations—featuring Creative OS production tools, digital call sheets, and milestone escrow.',
    noIndex: false,
  },
  discover: {
    path: '/discover',
    title: 'Discover Short Videos & Creator Reels Across India',
    description:
      'Watch curated short-form videos across fashion, beauty, tech, food, travel, music, and lifestyle from verified Indian creators on Onevoo.',
    noIndex: false,
  },
  creators: {
    path: '/creators',
    title: 'Creator Directory — Explore Verified Indian Video Creators',
    description:
      'Browse public portfolios of short-video creators across Mumbai, Delhi NCR, Bengaluru, Jaipur, Kolkata, and Hyderabad on Onevoo.',
    noIndex: false,
  },
  brands: {
    path: '/brands',
    title: 'Brand Collaborations & Creator Campaign Management',
    description:
      'Partner with vetted Indian short-video creators, manage production briefs, verify safe-zone QA, and protect deliverables with milestone escrow on Onevoo.',
    noIndex: false,
  },
  forCreators: {
    path: '/for-creators',
    title: 'For Creators — Build Your Portfolio & Land Brand Deals',
    description:
      'Join Onevoo to showcase your short-form videos, apply to verified brand briefs, generate digital call sheets, and receive milestone-protected payouts.',
    noIndex: false,
  },
  contentManagement: {
    path: '/content-management',
    title: 'Creative OS — Video Content & Production Management',
    description:
      'Explore Onevoo Creative OS: dynamic production budgeting, shoot-day digital call sheets, standby crew dispatch, and milestone escrow content vaults.',
    noIndex: false,
  },
  blog: {
    path: '/blog',
    title: 'Onevoo Creator & Brand Collaboration Journal',
    description:
      'Practical guides on short-form video production, creator growth, media kits, and brand collaborations in India.',
    noIndex: false,
  },
  about: {
    path: '/about',
    title: 'About Onevoo — Short-Form Video & Creator Ecosystem',
    description:
      'Learn how Onevoo connects viewers, short-video creators, and brands across India with transparent production workflows and content governance.',
    noIndex: false,
  },
  press: {
    path: '/press',
    title: 'Press & Media Kit — Onevoo Creator Economy & Escrow News',
    description:
      'Access official Onevoo press releases, editorial soundbites for Forbes & business media, founder background, high-res WebP logos, and media contact details.',
    noIndex: false,
  },
  contact: {
    path: '/contact',
    title: 'Contact Onevoo — Brand Inquiries & Creator Support',
    description:
      'Get in touch with the Onevoo team for brand collaboration inquiries, creator onboarding support, or partnership questions.',
    noIndex: false,
  },
  bookDemo: {
    path: '/book-demo',
    title: 'Book a Demo — Onevoo Brand & Creator Platform',
    description:
      'Request a walkthrough of Onevoo Creative OS, creator discovery, and campaign escrow workflows for your brand or agency.',
    noIndex: false,
  },
  terms: {
    path: '/terms',
    title: 'Terms & Creator Contract Framework',
    description:
      'Review Onevoo platform terms, creator management contract options, and service conditions.',
    noIndex: false,
  },
  privacy: {
    path: '/privacy',
    title: 'Privacy Policy & Data Protection',
    description:
      'Read how Onevoo collects, protects, and manages personal information, creator consent, and account privacy.',
    noIndex: false,
  },
  // Private / App / Non-indexable routes
  auth: {
    path: '/auth',
    title: 'Sign In or Register | Onevoo',
    description: 'Sign in to your Onevoo creator, brand, or admin account.',
    noIndex: true,
  },
  dashboard: {
    path: '/dashboard',
    title: 'Command Center | Onevoo',
    description: 'Private Onevoo workspace dashboard.',
    noIndex: true,
  },
  studio: {
    path: '/studio',
    title: 'Creative OS Studio | Onevoo',
    description: 'Onevoo Creative OS interactive production workspace.',
    noIndex: true,
  },
  enterpriseHub: {
    path: '/enterprise-hub',
    title: 'Enterprise Hub | Onevoo',
    description: 'Onevoo enterprise operations console.',
    noIndex: true,
  },
  opportunities: {
    path: '/opportunities',
    title: 'Creator Opportunities | Onevoo',
    description: 'Authenticated creator deal board on Onevoo.',
    noIndex: true,
  },
  admin: {
    path: '/admin/reels',
    title: 'Admin Moderation | Onevoo',
    description: 'Onevoo administrative moderation desk.',
    noIndex: true,
  },
  bookingConfirmation: {
    path: '/booking-confirmation',
    title: 'Booking Confirmation | Onevoo',
    description: 'Demo booking confirmation.',
    noIndex: true,
  },
  notFound: {
    path: '/404',
    title: 'Page Not Found (404) | Onevoo',
    description: 'The requested page could not be found on Onevoo.',
    noIndex: true,
  },
};

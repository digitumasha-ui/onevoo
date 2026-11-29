import { buildCanonicalUrl } from '../utils/canonicalUrl.js';

/**
 * Builds Schema.org ProfilePage + Person JSON-LD for public creator profiles.
 * Strictly excludes private contact details (email, phone, KYC).
 */
export function buildProfileSchema(creator) {
  if (!creator || !creator.name || !creator.handle) {
    return null;
  }

  const profileUrl = buildCanonicalUrl(`/creators/${creator.handle}`);

  return {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    '@id': `${profileUrl}#profilepage`,
    url: profileUrl,
    ...(creator.createdAt ? { dateCreated: creator.createdAt } : {}),
    ...(creator.updatedAt ? { dateModified: creator.updatedAt } : {}),
    mainEntity: {
      '@type': 'Person',
      '@id': `${profileUrl}#person`,
      name: creator.name,
      alternateName: `@${creator.handle}`,
      description: creator.bio || `${creator.name} — Verified creator on Onevoo.`,
      ...(creator.avatarUrl ? { image: creator.avatarUrl } : {}),
      ...(creator.city
        ? {
            homeLocation: {
              '@type': 'Place',
              name: creator.city,
            },
          }
        : {}),
      ...(Array.isArray(creator.sameAs) && creator.sameAs.length > 0
        ? { sameAs: creator.sameAs }
        : {}),
    },
  };
}

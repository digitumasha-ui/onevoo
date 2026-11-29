import { SITE_CONFIG } from '../config/siteConfig.js';
import { buildCanonicalUrl } from '../utils/canonicalUrl.js';

/**
 * Builds Schema.org VideoObject JSON-LD using only verified fields.
 * Never fabricates duration, uploadDate, or creator identity.
 */
export function buildVideoSchema(video) {
  if (!video || !video.title || !video.thumbnailUrl || !video.uploadDate) {
    return null;
  }

  const watchUrl = buildCanonicalUrl(`/watch/${video.slug}`);
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    '@id': `${watchUrl}#video`,
    name: video.title,
    description: video.description || video.title,
    thumbnailUrl: [video.thumbnailUrl],
    uploadDate: video.uploadDate,
    mainEntityOfPage: watchUrl,
    inLanguage: video.language || 'en-IN',
    publisher: {
      '@type': 'Organization',
      name: SITE_CONFIG.brandName,
      url: `${SITE_CONFIG.domain}/`,
    },
  };

  if (video.durationIso) {
    schema.duration = video.durationIso;
  }
  if (video.contentUrl) {
    schema.contentUrl = video.contentUrl;
  }
  if (video.embedUrl) {
    schema.embedUrl = video.embedUrl;
  }
  if (video.creatorName) {
    schema.author = {
      '@type': 'Person',
      name: video.creatorName,
      ...(video.creatorHandle
        ? { url: buildCanonicalUrl(`/creators/${video.creatorHandle}`) }
        : {}),
    };
  }

  return schema;
}

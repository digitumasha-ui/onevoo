import { SITE_CONFIG } from '../config/siteConfig.js';

/**
 * Generates a clean, URL-safe slug from a title or handle.
 */
export function slugify(value = '') {
  return String(value)
    .toLowerCase()
    .trim()
    .replace(/^@/, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Formats a page title with the brand template if not already included.
 */
export function formatTitle(title) {
  if (!title) return SITE_CONFIG.defaultTitle;
  if (title.includes(SITE_CONFIG.brandName)) return title;
  return `${title} | ${SITE_CONFIG.brandName}`;
}

/**
 * Truncates meta descriptions cleanly to ~155 characters.
 */
export function formatDescription(desc = '') {
  const clean = String(desc).replace(/\s+/g, ' ').trim();
  if (!clean) return SITE_CONFIG.defaultDescription;
  if (clean.length <= 160) return clean;
  return `${clean.slice(0, 157).trim()}...`;
}

/**
 * Builds a deterministic slug for a video/story item.
 */
export function getVideoSlug(video) {
  if (!video) return '';
  if (video.slug) return video.slug;
  const base = slugify(video.title || video.stickerText || video.culturalTheme || 'video');
  const idPart = String(video.id || '').replace(/^live-/, '').slice(0, 8);
  return idPart ? `${base}-${idPart}` : base;
}

/**
 * Builds a clean handle slug for a creator profile.
 */
export function getCreatorSlug(handleOrUsername = '') {
  return String(handleOrUsername)
    .toLowerCase()
    .trim()
    .replace(/^@/, '')
    .replace(/[^a-z0-9._-]+/g, '');
}

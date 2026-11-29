import { CREATOR_STORIES } from '../../data/content.js';
import { getVideoSlug, getCreatorSlug } from '../utils/metadataHelpers.js';
import { inferVideoCategory } from './categories.js';

/**
 * Normalizes a story or backend reel into a consistent, privacy-safe public video object.
 * Never exposes creator_email, rejection_reason, or private user fields.
 */
export function normalizePublicVideo(raw, index = 0) {
  const title = raw.title || raw.stickerText || raw.culturalTheme || `Creator Reel ${index + 1}`;
  const creatorName = raw.creator_name || raw.name || 'Onevoo Creator';
  const creatorHandle = getCreatorSlug(raw.creator_handle || raw.username || creatorName);
  const thumbnailUrl = raw.thumbnail_url || raw.bgImage || raw.thumbnailUrl;
  const contentUrl = raw.video_url || raw.videoUrl || null;
  const uploadDate = raw.reviewed_at || raw.created_at || raw.uploadDate || '2026-08-30T10:00:00+05:30';
  const categorySlug = inferVideoCategory(raw);

  return {
    id: String(raw.id || index + 1),
    slug: raw.slug || getVideoSlug({ id: raw.id || index + 1, title }),
    title,
    description: raw.caption || raw.description || raw.culturalTheme || title,
    thumbnailUrl,
    contentUrl,
    uploadDate,
    durationIso: raw.duration_iso || (raw.duration ? `PT${Math.round(raw.duration)}S` : undefined),
    creatorName,
    creatorHandle,
    creatorAvatar: raw.creator_avatar || raw.avatar || '',
    city: raw.city || 'India',
    brand: raw.brand_name || raw.brand || '',
    views: raw.views_count || raw.views || '',
    categorySlug,
    language: 'en-IN',
    isLiveApproved: Boolean(raw.isLiveApproved || raw.status === 'APPROVED'),
  };
}

/**
 * Baseline public videos from curated CREATOR_STORIES.
 */
export function getBaselinePublicVideos() {
  return CREATOR_STORIES.map((story, idx) => normalizePublicVideo(story, idx));
}

/**
 * Builds public creator profiles from public videos + optional backend creators list.
 * Strictly omits private fields (email, phone, PAN, Aadhaar, bank).
 */
export function buildPublicCreators(videos = [], backendCreators = []) {
  const map = new Map();

  for (const video of videos) {
    const handle = video.creatorHandle;
    if (!handle) continue;
    if (!map.has(handle)) {
      const storyMatch = CREATOR_STORIES.find(
        (s) => getCreatorSlug(s.username) === handle
      );
      map.set(handle, {
        handle,
        name: video.creatorName,
        avatarUrl: video.creatorAvatar,
        city: video.city,
        bio: storyMatch?.bio || `${video.creatorName} — Verified short-video creator on Onevoo.`,
        badge: storyMatch?.badge || 'Verified Creator',
        categories: [video.categorySlug],
        videos: [video],
      });
    } else {
      const existing = map.get(handle);
      existing.videos.push(video);
      if (!existing.categories.includes(video.categorySlug)) {
        existing.categories.push(video.categorySlug);
      }
    }
  }

  for (const c of backendCreators) {
    const handle = getCreatorSlug(c.handle || c.full_name);
    if (!handle || !c.full_name) continue;
    if (!map.has(handle)) {
      map.set(handle, {
        handle,
        name: c.full_name,
        avatarUrl: c.avatar_url || '',
        city: c.city || 'India',
        bio: c.bio || `${c.full_name} — ${c.niche || 'Creator'} on Onevoo.`,
        badge: c.verification_status === 'approved' ? 'Verified Creator' : 'Creator',
        categories: [inferVideoCategory(c)],
        videos: [],
        createdAt: c.created_at,
        updatedAt: c.updated_at,
      });
    }
  }

  return Array.from(map.values()).filter((c) => Boolean(c.name && c.handle));
}

/**
 * Fetches public approved videos from backend API and merges with baseline curated stories.
 */
export async function fetchPublicVideosCatalog() {
  const baseline = getBaselinePublicVideos();
  try {
    const res = await fetch('/api/public/videos');
    if (!res.ok) return baseline;
    const data = await res.json();
    if (!Array.isArray(data.videos) || data.videos.length === 0) {
      return baseline;
    }
    const liveVideos = data.videos.map((v, idx) => normalizePublicVideo({ ...v, isLiveApproved: true }, idx));
    const seenSlugs = new Set(liveVideos.map((v) => v.slug));
    return [...liveVideos, ...baseline.filter((b) => !seenSlugs.has(b.slug))];
  } catch {
    return baseline;
  }
}

/**
 * Fetches public creator directory from backend API merged with curated creators.
 */
export async function fetchPublicCreatorsCatalog() {
  const videos = await fetchPublicVideosCatalog();
  try {
    const res = await fetch('/api/public/creators');
    if (!res.ok) return buildPublicCreators(videos);
    const data = await res.json();
    return buildPublicCreators(videos, Array.isArray(data.creators) ? data.creators : []);
  } catch {
    return buildPublicCreators(videos);
  }
}

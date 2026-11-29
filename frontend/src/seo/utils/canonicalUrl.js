import { SITE_CONFIG } from '../config/siteConfig.js';

/**
 * Normalizes any relative path or URL to the preferred canonical domain (https://www.onevoo.in).
 * Strips query parameters and hashes by default to prevent duplicate URLs.
 */
export function buildCanonicalUrl(pathOrUrl = '/') {
  if (!pathOrUrl) return `${SITE_CONFIG.domain}/`;

  let pathname = pathOrUrl;
  if (pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://')) {
    try {
      const parsed = new URL(pathOrUrl);
      pathname = parsed.pathname;
    } catch {
      pathname = '/';
    }
  } else {
    pathname = pathOrUrl.split('?')[0].split('#')[0];
  }

  if (!pathname.startsWith('/')) {
    pathname = `/${pathname}`;
  }

  // Remove trailing slash for non-root paths
  if (pathname.length > 1 && pathname.endsWith('/')) {
    pathname = pathname.slice(0, -1);
  }

  return `${SITE_CONFIG.domain}${pathname}`;
}

export default buildCanonicalUrl;

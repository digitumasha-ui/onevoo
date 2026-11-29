import React, { useEffect } from 'react';
import { SITE_CONFIG } from '../config/siteConfig.js';
import { buildCanonicalUrl } from '../utils/canonicalUrl.js';
import { formatTitle, formatDescription } from '../utils/metadataHelpers.js';
import JsonLd from './JsonLd.jsx';

function upsertMeta(selector, attributes) {
  let el = document.head.querySelector(selector);
  if (!el) {
    el = document.createElement('meta');
    document.head.appendChild(el);
  }
  Object.entries(attributes).forEach(([key, val]) => {
    if (val !== undefined && val !== null) {
      el.setAttribute(key, String(val));
    }
  });
}

function upsertLink(rel, href) {
  let el = document.head.querySelector(`link[rel="${rel}"]`);
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', rel);
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

/**
 * Centralized SEO Head Manager for Onevoo.
 * Updates title, meta description, canonical link, robots, Open Graph, Twitter cards,
 * optional search engine verification tags, and JSON-LD structured data.
 */
export default function SEOHead({
  title,
  description,
  path = '/',
  ogImage = SITE_CONFIG.defaultOgImage,
  ogType = 'website',
  noIndex = false,
  keywords = '',
  schema = null,
  structuredData = null,
}) {
  const activeSchema = schema || structuredData;
  const finalTitle = formatTitle(title);
  const finalDescription = formatDescription(description);
  const canonicalUrl = buildCanonicalUrl(path);
  const robotsValue = noIndex
    ? 'noindex, nofollow'
    : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

  useEffect(() => {
    document.documentElement.lang = 'en-IN';
    document.title = finalTitle;

    upsertMeta('meta[name="description"]', { name: 'description', content: finalDescription });
    upsertMeta('meta[name="robots"]', { name: 'robots', content: robotsValue });

    if (keywords) {
      upsertMeta('meta[name="keywords"]', { name: 'keywords', content: keywords });
    }

    // Canonical URL
    upsertLink('canonical', canonicalUrl);

    // Open Graph
    upsertMeta('meta[property="og:site_name"]', { property: 'og:site_name', content: SITE_CONFIG.brandName });
    upsertMeta('meta[property="og:locale"]', { property: 'og:locale', content: SITE_CONFIG.locale });
    upsertMeta('meta[property="og:type"]', { property: 'og:type', content: ogType });
    upsertMeta('meta[property="og:title"]', { property: 'og:title', content: finalTitle });
    upsertMeta('meta[property="og:description"]', { property: 'og:description', content: finalDescription });
    upsertMeta('meta[property="og:url"]', { property: 'og:url', content: canonicalUrl });
    upsertMeta('meta[property="og:image"]', { property: 'og:image', content: ogImage || SITE_CONFIG.defaultOgImage });

    // Twitter Cards
    upsertMeta('meta[name="twitter:card"]', { name: 'twitter:card', content: 'summary_large_image' });
    upsertMeta('meta[name="twitter:site"]', { name: 'twitter:site', content: SITE_CONFIG.twitterHandle });
    upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: finalTitle });
    upsertMeta('meta[name="twitter:description"]', { name: 'twitter:description', content: finalDescription });
    upsertMeta('meta[name="twitter:image"]', { name: 'twitter:image', content: ogImage || SITE_CONFIG.defaultOgImage });

    // Optional Search Console / Bing Webmaster verification via env
    if (SITE_CONFIG.analytics.gscVerification) {
      upsertMeta('meta[name="google-site-verification"]', {
        name: 'google-site-verification',
        content: SITE_CONFIG.analytics.gscVerification,
      });
    }
    if (SITE_CONFIG.analytics.bingVerification) {
      upsertMeta('meta[name="msvalidate.01"]', {
        name: 'msvalidate.01',
        content: SITE_CONFIG.analytics.bingVerification,
      });
    }
  }, [finalTitle, finalDescription, canonicalUrl, robotsValue, ogType, ogImage, keywords]);

  const activeData = schema || structuredData;
  return activeData ? <JsonLd data={activeData} /> : null;
}

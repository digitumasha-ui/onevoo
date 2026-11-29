import { SITE_CONFIG } from '../seo/config/siteConfig.js';

let initialized = false;

/**
 * Initializes GA4 or GTM only when configured via environment variables.
 * Never invents measurement IDs or sends PII.
 */
export function initializeAnalytics() {
  if (initialized || typeof window === 'undefined') return;
  const { gaMeasurementId, gtmId } = SITE_CONFIG.analytics;

  if (gaMeasurementId) {
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaMeasurementId)}`;
    document.head.appendChild(script);

    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag() {
      window.dataLayer.push(arguments);
    };
    window.gtag('js', new Date());
    window.gtag('config', gaMeasurementId, {
      anonymize_ip: true,
      send_page_view: false,
    });
  }

  if (gtmId) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
    const gtmScript = document.createElement('script');
    gtmScript.async = true;
    gtmScript.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtmId)}`;
    document.head.appendChild(gtmScript);
  }

  initialized = true;
}

/**
 * Tracks a route page view without PII.
 */
export function trackPageView(path, title) {
  if (typeof window === 'undefined') return;
  const { gaMeasurementId } = SITE_CONFIG.analytics;
  if (typeof window.gtag === 'function' && gaMeasurementId) {
    window.gtag('event', 'page_view', {
      page_path: path,
      page_title: title,
    });
  }
}

/**
 * Tracks product & growth conversion events (video play, share, creator CTA, brand inquiry).
 * Never pass email, phone, or user secrets in params.
 */
export function trackEvent(eventName, params = {}) {
  if (typeof window === 'undefined') return;
  if (typeof window.gtag === 'function') {
    window.gtag('event', eventName, params);
  }
  if (Array.isArray(window.dataLayer)) {
    window.dataLayer.push({ event: eventName, ...params });
  }
}

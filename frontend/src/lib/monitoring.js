import * as Sentry from "@sentry/react";

/**
 * ==============================================================================
 * ONEVOO FRONTEND MONITORING & OBSERVABILITY (SENTRY & PERFORMANCE)
 * ==============================================================================
 * Automatically tracks unhandled UI errors, component crashes, and core web vitals.
 * Safe fallback: If VITE_SENTRY_DSN is omitted, operations continue smoothly.
 * ==============================================================================
 */

let isSentryReady = false;

export function initFrontendMonitoring() {
  const dsn = import.meta.env.VITE_SENTRY_DSN;

  if (dsn && !isSentryReady) {
    try {
      Sentry.init({
        dsn,
        environment: import.meta.env.MODE || "production",
        release: "onevoo-web@1.0.0",
        tracesSampleRate: import.meta.env.PROD ? 0.2 : 1.0,
      });
      isSentryReady = true;
      console.log("[Monitoring] Frontend Sentry initialized.");
    } catch (err) {
      console.warn("[Monitoring] Sentry frontend init failed:", err.message);
    }
  }
}

/**
 * Capture frontend exception
 */
export function captureClientError(error, context = {}) {
  console.error("[Client Error Tracked]:", error, context);
  if (isSentryReady) {
    Sentry.captureException(error, { extra: context });
  }
}

/**
 * Performance marker for monitoring page transitions
 */
export function markPerformanceEvent(eventName, metadata = {}) {
  if (typeof window !== "undefined" && window.performance && window.performance.mark) {
    window.performance.mark(`onevoo_${eventName}`);
  }
  if (isSentryReady) {
    Sentry.addBreadcrumb({
      category: "navigation",
      message: eventName,
      data: metadata,
      level: "info",
    });
  }
}

export { Sentry };

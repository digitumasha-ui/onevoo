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
let isGrafanaVitalsReady = false;

function sendVitalsMetric(type, value = 1) {
  try {
    const payload = JSON.stringify({ type, value });
    if (typeof navigator !== "undefined" && navigator.sendBeacon) {
      const blob = new Blob([payload], { type: "application/json" });
      navigator.sendBeacon("/api/monitoring/vitals", blob);
    } else if (typeof fetch !== "undefined") {
      fetch("/api/monitoring/vitals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true,
      }).catch(() => {});
    }
  } catch {
    // ignore telemetry errors
  }
}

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

  if (typeof window !== "undefined" && !isGrafanaVitalsReady) {
    isGrafanaVitalsReady = true;
    sendVitalsMetric("pageview", 1);

    window.addEventListener("error", () => sendVitalsMetric("error", 1));
    window.addEventListener("unhandledrejection", () => sendVitalsMetric("error", 1));

    if ("PerformanceObserver" in window) {
      try {
        const lcpObserver = new PerformanceObserver((list) => {
          const entries = list.getEntries();
          const last = entries[entries.length - 1];
          if (last?.startTime) sendVitalsMetric("lcp", Math.round(last.startTime));
        });
        lcpObserver.observe({ type: "largest-contentful-paint", buffered: true });

        let clsValue = 0;
        const clsObserver = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if (!entry.hadRecentInput) clsValue += entry.value;
          }
          sendVitalsMetric("cls", Number(clsValue.toFixed(4)));
        });
        clsObserver.observe({ type: "layout-shift", buffered: true });
      } catch {
        // Unsupported PerformanceObserver entry types
      }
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

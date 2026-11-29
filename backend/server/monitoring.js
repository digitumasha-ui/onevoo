import * as Sentry from '@sentry/node';

/**
 * ==============================================================================
 * ONEVOO OBSERVABILITY SUITE — SENTRY & GRAFANA MONITORING
 * ==============================================================================
 * Provides:
 *  - Sentry exception tracking and APM tracing
 *  - Prometheus / Grafana metrics endpoint (/api/metrics)
 *  - Structured JSON access logging (Grafana Loki compatible)
 *  - System and service health check endpoint (/api/health)
 * ==============================================================================
 */

// Simple in-memory metrics collectors for Grafana / Prometheus scraping
const METRICS = {
  totalRequests: 0,
  successfulRequests: 0,
  clientErrors: 0,
  serverErrors: 0,
  endpointCounts: new Map(), // route -> count
  statusCounts: new Map(),   // status -> count
  responseTimes: [],         // sliding window of last 100 response times (ms)
  startTime: Date.now(),
  webVitals: {
    lcpMs: 0,
    cls: 0,
    pageViews: 0,
    frontendErrors: 0,
  },
};

export function recordClientTelemetry({ type, value = 0 }) {
  if (type === 'lcp' && Number.isFinite(Number(value))) {
    METRICS.webVitals.lcpMs = Math.round(Number(value));
  } else if (type === 'cls' && Number.isFinite(Number(value))) {
    METRICS.webVitals.cls = Number(Number(value).toFixed(4));
  } else if (type === 'pageview') {
    METRICS.webVitals.pageViews++;
  } else if (type === 'error') {
    METRICS.webVitals.frontendErrors++;
  }
}

let sentryInitialized = false;

/**
 * Initialize Sentry for backend Node.js
 */
export function initSentry() {
  const dsn = process.env.SENTRY_DSN;

  if (dsn && !sentryInitialized) {
    try {
      Sentry.init({
        dsn,
        environment: process.env.NODE_ENV || 'production',
        release: 'onevoo@1.0.0',
        tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.2 : 1.0,
      });
      sentryInitialized = true;
      console.log('[Monitoring] Sentry APM & Error Tracking initialized successfully.');
    } catch (err) {
      console.warn('[Monitoring] Failed to initialize Sentry:', err.message);
    }
  } else if (!dsn) {
    console.log('[Monitoring] Sentry DSN not provided (monitoring running in local mode).');
  }

  return Sentry;
}

/**
 * Capture error to Sentry with context
 */
export function captureException(error, context = {}) {
  console.error('[Monitoring Error]', error?.message || error, context);
  if (sentryInitialized) {
    Sentry.captureException(error, { extra: context });
  }
}

/**
 * Express middleware for request metrics & structured JSON logging (Loki compatible)
 */
export function requestMonitoringMiddleware(req, res, next) {
  const startTime = Date.now();
  METRICS.totalRequests++;

  res.on('finish', () => {
    const duration = Date.now() - startTime;
    const status = res.statusCode;

    // Track status code metrics
    if (status >= 500) {
      METRICS.serverErrors++;
    } else if (status >= 400) {
      METRICS.clientErrors++;
    } else {
      METRICS.successfulRequests++;
    }

    // Track route metrics
    const route = req.route?.path || req.path;
    METRICS.endpointCounts.set(route, (METRICS.endpointCounts.get(route) || 0) + 1);
    METRICS.statusCounts.set(status, (METRICS.statusCounts.get(status) || 0) + 1);

    // Keep sliding window of 100 response times
    METRICS.responseTimes.push(duration);
    if (METRICS.responseTimes.length > 100) {
      METRICS.responseTimes.shift();
    }

    // Structured JSON log for Grafana Loki / CloudWatch / stdout
    const logEntry = {
      timestamp: new Date().toISOString(),
      service: 'onevoo-backend',
      environment: process.env.NODE_ENV || 'development',
      method: req.method,
      path: req.originalUrl || req.url,
      status,
      durationMs: duration,
      ip: req.headers['x-forwarded-for'] || req.socket.remoteAddress,
      userAgent: req.headers['user-agent'] || 'unknown',
    };

    // Log errors or slow queries (>500ms) with higher visibility
    if (status >= 500) {
      console.error('[LOKI:ERROR]', JSON.stringify(logEntry));
    } else if (duration > 500) {
      console.warn('[LOKI:SLOW]', JSON.stringify(logEntry));
    }
  });

  next();
}

/**
 * Format metrics in Prometheus text format (standard for Grafana scraping)
 */
export function getPrometheusMetrics({ dbConnected = false } = {}) {
  const mem = process.memoryUsage();
  const uptimeSeconds = (Date.now() - METRICS.startTime) / 1000;
  const avgResponseTime =
    METRICS.responseTimes.length > 0
      ? (METRICS.responseTimes.reduce((a, b) => a + b, 0) / METRICS.responseTimes.length).toFixed(2)
      : 0;
  const sortedTimes = [...METRICS.responseTimes].sort((a, b) => a - b);
  const p95Index = sortedTimes.length > 0 ? Math.min(sortedTimes.length - 1, Math.floor(sortedTimes.length * 0.95)) : 0;
  const p95ResponseTime = sortedTimes.length > 0 ? sortedTimes[p95Index].toFixed(2) : 0;

  let lines = [
    '# HELP onevoo_http_requests_total Total HTTP requests received',
    '# TYPE onevoo_http_requests_total counter',
    `onevoo_http_requests_total ${METRICS.totalRequests}`,
    '',
    '# HELP onevoo_http_requests_success Total 2xx/3xx requests',
    '# TYPE onevoo_http_requests_success counter',
    `onevoo_http_requests_success ${METRICS.successfulRequests}`,
    '',
    '# HELP onevoo_http_client_errors_total Total 4xx client errors',
    '# TYPE onevoo_http_client_errors_total counter',
    `onevoo_http_client_errors_total ${METRICS.clientErrors}`,
    '',
    '# HELP onevoo_http_server_errors_total Total 5xx server errors',
    '# TYPE onevoo_http_server_errors_total counter',
    `onevoo_http_server_errors_total ${METRICS.serverErrors}`,
    '',
    '# HELP onevoo_http_avg_response_time_ms Average response time in milliseconds over last 100 requests',
    '# TYPE onevoo_http_avg_response_time_ms gauge',
    `onevoo_http_avg_response_time_ms ${avgResponseTime}`,
    '',
    '# HELP onevoo_http_p95_response_time_ms P95 response time in milliseconds over last 100 requests',
    '# TYPE onevoo_http_p95_response_time_ms gauge',
    `onevoo_http_p95_response_time_ms ${p95ResponseTime}`,
    '',
    '# HELP onevoo_db_connected Neon PostgreSQL connection status (1=connected, 0=fallback)',
    '# TYPE onevoo_db_connected gauge',
    `onevoo_db_connected ${dbConnected ? 1 : 0}`,
    '',
    '# HELP onevoo_web_vital_lcp_ms Latest Largest Contentful Paint (ms) from browser clients',
    '# TYPE onevoo_web_vital_lcp_ms gauge',
    `onevoo_web_vital_lcp_ms ${METRICS.webVitals.lcpMs}`,
    '',
    '# HELP onevoo_web_vital_cls Latest Cumulative Layout Shift score from browser clients',
    '# TYPE onevoo_web_vital_cls gauge',
    `onevoo_web_vital_cls ${METRICS.webVitals.cls}`,
    '',
    '# HELP onevoo_frontend_pageviews_total Total SPA pageviews reported',
    '# TYPE onevoo_frontend_pageviews_total counter',
    `onevoo_frontend_pageviews_total ${METRICS.webVitals.pageViews}`,
    '',
    '# HELP onevoo_frontend_errors_total Total unhandled browser errors reported',
    '# TYPE onevoo_frontend_errors_total counter',
    `onevoo_frontend_errors_total ${METRICS.webVitals.frontendErrors}`,
    '',
    '# HELP onevoo_process_uptime_seconds Total uptime in seconds',
    '# TYPE onevoo_process_uptime_seconds counter',
    `onevoo_process_uptime_seconds ${uptimeSeconds.toFixed(1)}`,
    '',
    '# HELP onevoo_memory_heap_used_bytes Memory heap used in bytes',
    '# TYPE onevoo_memory_heap_used_bytes gauge',
    `onevoo_memory_heap_used_bytes ${mem.heapUsed}`,
    '',
    '# HELP onevoo_memory_rss_bytes Resident Set Size memory in bytes',
    '# TYPE onevoo_memory_rss_bytes gauge',
    `onevoo_memory_rss_bytes ${mem.rss}`,
    '',
  ];

  if (METRICS.endpointCounts.size > 0) {
    lines.push('# HELP onevoo_http_requests_by_route_total HTTP requests partitioned by route');
    lines.push('# TYPE onevoo_http_requests_by_route_total counter');
    const topRoutes = [...METRICS.endpointCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 20);
    for (const [route, count] of topRoutes) {
      const safeRoute = String(route).replace(/"/g, '');
      lines.push(`onevoo_http_requests_by_route_total{route="${safeRoute}"} ${count}`);
    }
    lines.push('');
  }

  return lines.join('\n');
}

/**
 * Get comprehensive health and monitoring status
 */
export function getHealthStatus({ dbStatus = 'healthy', r2Status = 'not_configured', emailStatus = 'ready' }) {
  const mem = process.memoryUsage();
  return {
    status: 'healthy',
    service: 'Onevoo Creator Ecosystem API',
    version: '1.0.0',
    founded: '2026',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor((Date.now() - METRICS.startTime) / 1000),
    monitoring: {
      sentryActive: sentryInitialized,
      prometheusReady: true,
      lokiLogsReady: true,
    },
    services: {
      database: dbStatus,
      storageR2: r2Status,
      emailService: emailStatus,
    },
    performance: {
      totalRequests: METRICS.totalRequests,
      successRate: METRICS.totalRequests > 0
        ? `${(((METRICS.totalRequests - METRICS.serverErrors) / METRICS.totalRequests) * 100).toFixed(1)}%`
        : '100%',
      avgResponseTimeMs: METRICS.responseTimes.length > 0
        ? (METRICS.responseTimes.reduce((a, b) => a + b, 0) / METRICS.responseTimes.length).toFixed(2)
        : 0,
    },
    memory: {
      heapUsedMb: (mem.heapUsed / 1024 / 1024).toFixed(2),
      rssMb: (mem.rss / 1024 / 1024).toFixed(2),
    },
  };
}

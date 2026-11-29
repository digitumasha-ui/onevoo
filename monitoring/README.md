# Onevoo Grafana Website & API Monitoring

Onevoo exposes Prometheus metrics at `GET /api/metrics` and ingests browser Core Web Vitals (LCP, CLS, pageviews, and JS errors) via `POST /api/monitoring/vitals`.

## Option 1: Local Grafana + Prometheus (Docker)

1. Start the Onevoo dev server (`npm run dev` on port `3001`).
2. Start Prometheus + Grafana:
   ```bash
   cd monitoring
   docker compose up -d
   ```
3. Open Grafana at **http://localhost:3002** (`admin` / `onevoo-grafana`).
4. The **Onevoo Website & API Monitoring** dashboard is pre-provisioned under **Dashboards → Onevoo**.

## Option 2: Grafana Cloud (Production)

1. Point a Prometheus scrape job (or Grafana Alloy) to `https://www.onevoo.in/api/metrics`.
2. In Grafana Cloud, go to **Dashboards → Import** and upload `monitoring/grafana/dashboards/onevoo-website-monitoring.json`.

# Pulse — Service Analytics Dashboard

A full-stack operations dashboard that turns 30 days of service usage data into actionable insights. Built to help operations teams identify performance degradation, monitor infrastructure costs, and investigate service reliability.

[Live Demo](https://thunderbird7413.github.io/pulse-service-overview/) · [Repository](https://github.com/thunderbird7413/pulse-service-overview)

---

## Overview

Pulse provides a consolidated view of eight services across 30 days of operational data. The dashboard prioritizes three questions an operations lead might ask each morning.

- How much traffic are our services handling?
- Which services are experiencing reliability issues?
- How much are we spending?

The dashboard automatically identifies significant increases in error rates and provides service-level filtering for further investigation.

## Features

- **Key metrics** — Total requests, error rate, and infrastructure cost.
- **Interactive charts** — Daily trends with hover tooltips.
- **Service filtering** — Inspect individual services or view aggregated metrics.
- **Date range filtering** — Custom date ranges and quick selection presets.
- **Automated insights** — Detection of worsening service reliability.
- **Service breakdown** — Searchable and sortable performance table.
- **Data quality indicators** — Clear identification of missing and excluded readings.
- **Light and dark themes** — Persistent theme preferences.
- **Responsive layout** — Support for desktop, tablet, and mobile devices.

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | HTML5, CSS3, JavaScript ES Modules |
| Backend | Node.js |
| API | Node.js HTTP Server |
| Charts | Native SVG |
| Typography | DM Sans |
| Testing | Node.js Test Runner |
| Deployment | GitHub Pages |

The project uses native browser and Node.js capabilities without external runtime dependencies.

## Getting Started

### Prerequisites

- Node.js 20 or later
- npm

### Clone the repository

```bash
git clone https://github.com/thunderbird7413/pulse-service-overview.git
cd pulse-service-overview
```

### Start the application

```bash
npm start
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000) in your browser.

No additional dependencies, environment variables, or API keys are required.

## Available Commands

| Command | Description |
| --- | --- |
| `npm start` | Start the local API and dashboard |
| `npm test` | Run automated tests |
| `npm run build` | Generate the static dataset for deployment |

## Project Structure

```text
pulse-service-overview/
├── public/
│   ├── api/
│   │   └── usage.json       # Generated dataset for deployment
│   ├── index.html           # Dashboard layout
│   ├── style.css            # Styling and themes
│   ├── app.js               # Dashboard interactions and charts
│   ├── metrics.js           # Aggregations and trend calculations
│   ├── dm-sans.woff2        # Self-hosted font
│   └── OFL.txt              # Font license
├── service-usage.json       # Original dataset
├── data.js                  # Data cleaning and normalization
├── server.js                # HTTP server and API
├── build.js                 # Static dataset generation
├── usage.test.js            # Automated tests
├── package.json             # Project configuration
└── README.md
```

## API Reference

The local server exposes a JSON API containing cleaned service usage records and data quality notes.

### Retrieve all service records

```http
GET /api/usage.json
```

### Retrieve records for a specific service

```http
GET /api/usage.json?service=search
```

### Query Parameters

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| `service` | String | No | Filter records by service name |

### Example Response

```json
{
  "rows": [
    {
      "date": "2026-10-01",
      "service": "auth-api",
      "region": "ap-south-1",
      "requests": 179502,
      "errors": 263,
      "p95_ms": 89,
      "cost_usd": 39.13
    }
  ],
  "notes": []
}
```

*The example response is abbreviated for readability.*

## Data Processing

The original dataset contains 241 records covering eight services between October 1 and October 30, 2026.

[Download Original Dataset](https://hiring.id8devhub.com/datasets/service-usage.json)

The source file is preserved unchanged. Data cleaning is performed separately to keep the processing decisions transparent and reproducible.

### Data Quality Issues

| Issue | Observation | Handling |
| --- | --- | --- |
| Duplicate record | Identical `payments-api` entry on October 12 | Removed the duplicate |
| Inconsistent service name | Conflicting `Payments-API` entry on October 19 | Excluded the ambiguous record |
| Missing service reading | No confirmed `web-gateway` entry on October 19 | Preserved the gap |
| Negative cost | `search` reported −$130.28 on October 9 | Excluded the unverified cost while retaining other metrics |
| Missing latency | Two records contained null p95 values | Preserved null values and retained valid fields |

The conflicting October 19 record resembles a `web-gateway` reading. However, there is insufficient evidence to reassign it confidently.

### Dataset Summary

| Metric | Value |
| --- | ---: |
| Original records | 241 |
| Expected service-day records | 240 |
| Cleaned records | 239 |
| Valid cost readings | 238 |
| Services | 8 |
| Reporting period | 30 days |

Missing readings are never silently converted to zero. Partial coverage is indicated directly within the dashboard.

## Metric Definitions

### Total Requests

The sum of all recorded requests within the selected service and date range.

```text
Total Requests = Sum of Requests
```

### Error Rate

The percentage of requests that resulted in errors.

```text
Error Rate = (Total Errors / Total Requests) × 100
```

The calculation is weighted by request volume to ensure that services with significantly different traffic levels contribute proportionally.

### Total Cost

The sum of available, validated cost readings in USD.

Costs are aggregated in cents to minimize floating-point rounding errors.

### P95 Latency

The response time within which 95% of requests completed, measured in milliseconds.

The dashboard displays the final selected day's p95 reading. Daily percentiles are not averaged because doing so would produce a misleading period-wide latency statistic.

## Automated Insights

Pulse compares service error rates across two consecutive time windows to identify potential reliability issues.

The detection logic follows these rules.

- Compare the latest seven days with the preceding seven days.
- Use shorter, equally sized windows when fewer than 14 days are selected.
- Require complete readings for both comparison windows.
- Flag the largest increase of at least 0.25 percentage points.

The threshold is intended as a practical starting point for operational investigation.

### Key Finding

The `search` service shows the most significant performance degradation in the supplied dataset.

| Metric | Value |
| --- | ---: |
| Error rate — October 17–23 | 0.84% |
| Error rate — October 24–30 | 2.70% |
| Increase | +1.85 percentage points |
| Failed requests during the final week | 42,156 |
| P95 latency on October 30 | 1,389 ms |

The simultaneous increase in errors and latency makes `search` the highest-priority service for investigation.

An operations lead could begin by reviewing recent deployments, upstream dependencies, and resource utilization.

## Testing

Run the automated test suite with the following command.

```bash
npm test
```

The test suite covers the following scenarios.

- Duplicate removal and conflicting service records
- Missing latency and invalid cost handling
- Request-weighted error rate calculations
- Trend comparisons with incomplete data
- Consistency between API data and the deployed dataset

All five automated tests pass.

The dashboard has also been manually verified for service filtering, date selection, search functionality, responsive layouts, and theme switching.

## Architecture

```text
           Original JSON Dataset
                    │
                    ▼
          Data Cleaning Layer
                data.js
                    │
          ┌─────────┴─────────┐
          ▼                   ▼
     Node.js API        Static JSON Snapshot
      server.js              build.js
          │                   │
          └─────────┬─────────┘
                    ▼
            Metrics Processing
               metrics.js
                    │
                    ▼
             Dashboard UI
                app.js
```

The application separates data processing, metric calculations, and presentation logic.

Given the small dataset, filtering and aggregation are performed in memory. This keeps interactions immediate and avoids unnecessary network requests.

## Deployment

The live dashboard is hosted on GitHub Pages.

**Live URL:** https://thunderbird7413.github.io/pulse-service-overview/

GitHub Pages serves static assets, so the deployed version uses a generated JSON snapshot produced by the same cleaning logic as the local Node.js API.

To regenerate the deployment dataset, run:

```bash
npm run build
```

The local server supports API query parameters. The hosted dashboard performs filtering directly in the browser.

## Design Decisions

| Decision | Rationale |
| --- | --- |
| Minimal dependencies | Simplifies setup and maintenance |
| Three primary metrics | Keeps the dashboard focused on operational decisions |
| Request-weighted error rates | Prevents low-traffic services from disproportionately affecting totals |
| Native SVG charts | Provides interactive visualizations without additional libraries |
| Explicit data quality indicators | Makes incomplete information visible to users |
| Client-side filtering | Provides immediate interactions for the supplied dataset |
| Automated trend detection | Reduces the time required to identify deteriorating services |

## Future Improvements

With additional time, the first priority would be introducing service-specific alert thresholds based on historical performance and error budgets.

Additional improvements could include:

- Historical comparisons across multiple reporting periods
- Database-backed storage for larger datasets
- Scheduled data ingestion and validation
- Service-level objectives and configurable alerts
- CSV export for operational reporting
- Automated end-to-end browser testing

## Development Workflow

Codex was used throughout development to assist with dataset inspection, API implementation, dashboard design, automated testing, and deployment.

The implementation was refined through multiple iterations, with particular attention to data integrity, visual hierarchy, accessibility, and the usefulness of operational insights.

---

**Pulse — Service Analytics Dashboard**

Built for the ID8NXT Full-Stack Engineering Take-Home Assignment.

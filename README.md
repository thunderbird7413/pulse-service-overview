# Pulse — service overview

**Investigate search first.** Its request-weighted error rate climbed from 0.84% on October 17–23 to 2.70% on October 24–30. That last week had 42,156 failed requests. Daily p95 latency also reached 1,389 ms on October 30. Check recent search deployments and upstream latency before drawing conclusions about the cause.

## Run

Use Node.js 20+ from the repository root. No dependencies, installation or API keys are needed.

```sh
npm start
```

Open http://127.0.0.1:3000. Set PORT to change the port. Run **npm test** for the data and snapshot tests.

## Reading the page

- Select a service or click its row name to filter all metrics. Choose an inclusive date range or a preset ending on October 30, the last day in the file. The search box only narrows the table.
- Select a card to chart daily requests, error rate or USD spend. Hover or focus the chart and use the arrow keys for daily values. Amber dots mark partial values. Open Partial data for the source notes or use the info icon beside Service breakdown for metric definitions.
- Error rate divides total errors by total requests. The change column compares the latest seven days to the previous seven in percentage points. Short ranges use two equal windows of up to seven days, dropping the earliest day for odd lengths. Missing days suppress the comparison. The largest increase of at least 0.25 percentage points triggers the callout. This is a triage heuristic.
- P95 is the reading on the final selected day. Averaging daily percentiles would give a misleading period statistic.

The dashboard follows your system theme until you choose light or dark mode. The choice is saved in your browser. [DM Sans](https://fonts.google.com/specimen/DM+Sans) is served locally under the [SIL Open Font License](public/OFL.txt).

## Data decisions

The [supplied file](https://hiring.id8devhub.com/datasets/service-usage.json) has 241 records. The raw file stays intact. Cleaning yields 239 of 240 expected service-days.

| Observation | Treatment |
| --- | --- |
| Oct 12 identical payments-api row | Counted once. |
| Oct 19 Payments-API alongside payments-api | Kept the canonical row. The other row resembles the missing web-gateway reading, but the label cannot be verified. Excluded it and left a gap. |
| Oct 9 search cost of −$130.28 | Could be a credit. Excluded only that field pending confirmation. The $16,713.25 total covers 238 readings. |
| Missing p95 on Oct 5 for media-resize and Oct 15 for auth-api | Preserved as null. Other fields still count. |

## Implementation

- data.js cleans the bundled snapshot. server.js serves the page and GET /api/usage.json with rows and dataset-wide notes. Try /api/usage.json?service=search for a filtered response.
- public/metrics.js contains the calculations. public/app.js handles filters, SVG charts and the sortable table. All filtering on the page happens in memory.
- GitHub Pages serves the public directory as a static snapshot. Run **npm run build** after changing the data or cleaning rules. The snapshot test checks parity with the Node API. Server-side query filtering is local only.

## With more time

I would calibrate the alert per service using error budgets and a minimum request count, then replay past incidents to check which alerts would have been useful.

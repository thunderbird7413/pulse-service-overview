import { readFileSync } from 'node:fs'

export function clean(input) {
  const seen = new Set()
  const rows = []
  const notes = []
  for (const row of input) {
    const { date, service } = row
    const label = date + ' · ' + service
    const signature = JSON.stringify(row)
    if (seen.has(signature)) {
      notes.push(label + ' — removed an exact duplicate.')
      continue
    }
    seen.add(signature)
    // The source has a second payments observation with gateway-like values.
    // No evidence strong enough to relabel it, so keep only the canonical row.
    if (service === 'Payments-API' && date === '2026-10-19' &&
        input.some(r => r.date === date && r.service === 'payments-api')) {
      notes.push(label + ' — excluded a conflicting row. The missing web-gateway reading remains unknown.')
      continue
    }
    if (row.p95_ms == null) notes.push(label + ' — latency unavailable.')
    if (row.cost_usd < 0) notes.push(label + ' — excluded an unverified negative cost of $' + row.cost_usd + '.')
    rows.push({...row, service: service.trim().toLowerCase(), cost_usd: row.cost_usd < 0 ? null : row.cost_usd})
  }
  return { rows, notes }
}

export const data = clean(JSON.parse(readFileSync('service-usage.json','utf8')))


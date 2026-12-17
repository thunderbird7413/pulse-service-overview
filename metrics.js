export function summary(rows) {
  const sum = key => rows.reduce((n,r) => n + r[key], 0)
  const requests = sum('requests')
  const errors = sum('errors')
  const costs = rows.filter(r => r.cost_usd != null)
  return {
    requests: rows.length ? requests : null,
    errors: rows.length ? errors : null,
    rate: requests ? 100 * errors / requests : null,
    cost: costs.length ? costs.reduce((n,r) => n + Math.round(r.cost_usd * 100), 0) / 100 : null,
    latency: rows.at(-1)?.p95_ms ?? null
  }
}

// Compare equal, adjacent windows, up to one week each.
export function comparison(rows, dates) {
  const days = Math.min(7, Math.floor(dates.length / 2))
  if (!days) return null
  const window = dates.slice(-2 * days)
  const recent = rows.filter(r => window.slice(days).includes(r.date))
  const prior = rows.filter(r => window.slice(0, days).includes(r.date))
  if (prior.length !== days || recent.length !== days) return null
  const a = summary(prior).rate
  const b = summary(recent).rate
  if (a == null || b == null) return null
  return { days, prior:a, recent:b, change:b-a }
}

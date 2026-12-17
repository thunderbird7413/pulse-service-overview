import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {data} from './data.js'
import {comparison, summary} from './public/metrics.js'

const {rows} = data
const days = [...new Set(rows.map(r => r.date))]
const service = name => rows.filter(r => r.service === name)

test('duplicate and conflict do not inflate payments or fabricate gateway traffic', () => {
  assert.equal(rows.length,239)
  assert.equal(new Set(rows.map(r => r.date + r.service)).size,239)
  assert.equal(service('payments-api').length,30)
  assert.equal(service('web-gateway').length,29)
  assert.equal(service('web-gateway').some(r=>r.date==='2026-10-19'),false)
  assert.equal(summary(rows).requests,44229319)
})

test('missing measurements keep the other fields intact', () => {
  const row=service('search').find(r=>r.date==='2026-10-09')
  assert.equal(summary([row]).cost,null)
  assert.equal(row.errors,1695)
  assert.equal(summary(rows).cost,16713.25)
  assert.equal(rows.filter(r=>r.p95_ms==null).length,2)
  assert.equal(summary([]).requests,null)
})

test('rate weights traffic and handles a zero denominator', () => {
  assert.equal(summary([{requests:10,errors:1},{requests:990,errors:0}]).rate,0.1)
  assert.equal(summary([{requests:0,errors:0}]).rate,null)
})

test('compares complete adjacent weeks only', () => {
  const result=comparison(service('search'),days)
  assert.equal(result.days,7)
  assert.equal(result.change.toFixed(2),'1.85')
  assert.equal(comparison(service('web-gateway'),days),null)
  assert.equal(comparison(service('search'),days.slice(-1)),null)
})

test('demo snapshot matches API', () => {
  assert.deepEqual(JSON.parse(readFileSync('public/api/usage.json','utf8')),data)
})

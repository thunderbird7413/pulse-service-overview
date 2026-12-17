import { summary, comparison } from './metrics.js'

const $ = id => document.getElementById(id)
const paths = {
  sun:'M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4L19 5',
  moon:'M21 13A9 9 0 0 1 11 3a9.2 9.2 0 1 0 10 10Z',
  info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 11v5m0-9v.2',
  shield:'M12 2c3 2 5 3 8 3v7c0 5-5 8-8 10-3-2-8-5-8-10V5c3 0 5-1 8-3Zm-3.5 10 2.5 2.5 5-5',
  card:'M5 4h14q3 0 3 3v10q0 3-3 3H5q-3 0-3-3V7q0-3 3-3ZM2 9h20M6 15h4',
  bell:'M6 9a6 6 0 1 1 12 0c0 5 3 6 3 8H3c0-2 3-3 3-8ZM10 20q2 3 4 0',
  file:'M6 2h8l5 5v13q0 2-2 2H6q-2 0-2-2V4q0-2 2-2ZM14 2v6h5M8 17v-3m4 3v-6m4 6v-4',
  photo:'M6 3h12q3 0 3 3v12q0 3-3 3H6q-3 0-3-3V6q0-3 3-3Zm-3 14 5-5 5 5 4-4 4 4M16 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
  globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2c-6 5-6 15 0 20 6-5 6-15 0-20Z',
  book:'M6 3h13v18H6a2 2 0 0 1 0-4h13M4 19V5q0-2 2-2M9 8h6m-6 4h4',
  database:'M4 5a8 3 0 1 0 16 0 8 3 0 1 0-16 0v14a8 3 0 0 0 16 0V5M4 12a8 3 0 0 0 16 0',
  layers:'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  down:'M6 9l6 6 6-6',calendar:'M4 5h16v16H4zM8 3v4m8-4v4M4 10h16',
  search:'M18 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0M16 15l5 6',
  requests:'M2 12h5l3-9 4 18 3-9h5',rate:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 7v6m0 4v.1',
  cost:'M17 7c-1-4-10-4-10 1s10 2 10 8-10 5-11 1M12 2v20',
  arrow:'M4 12h16m-6-6 6 6-6 6', up:'M3 17l6-6 4 4 8-9m-7 0h7v7',
  server:'M3 4h18v6H3zM3 14h18v6H3zM7 7h1M7 17h1'
}
const icon = key => `<svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[key]}"/></svg>`
document.querySelectorAll('i').forEach(i => i.outerHTML = icon(i.dataset.icon))
const serviceIcons = {
  'auth-api':['shield','violet'], 'payments-api':['card','green'],
  search:['search','blue'], notifications:['bell','gold'],
  reports:['file','violet'], 'media-resize':['photo','pink'],
  'web-gateway':['globe','blue'], ledger:['book','green']
}

function serviceIcon(name) {
  const [key,tone] = serviceIcons[name] || ['server','blue']
  return `<b class="${tone}">${icon(key)}</b>`
}

const marker = '<span class="partial" title="Partial coverage · See data notes" role="img" aria-label="Partial coverage"></span>'

function applyMode(mode) {
  document.documentElement.dataset.theme = mode
  document.querySelectorAll('[data-mode]').forEach(button => {
    button.setAttribute('aria-pressed',button.dataset.mode === mode)
  })
}
applyMode(document.documentElement.dataset.theme)
$('theme').onclick = event => {
  const button = event.target.closest('[data-mode]')
  if (!button) return
  applyMode(button.dataset.mode)
  try { localStorage.setItem('pulse-theme',button.dataset.mode) } catch {}
}
$('guide').onclick = () => $('help').showModal()

const number = n => n.toLocaleString('en-US')
const percent = n => n.toFixed(2) + '%'
const money = n => '$' + n.toLocaleString('en-US',{minimumFractionDigits:2, maximumFractionDigits:2})
const date = d => 'Oct ' + Number(d.slice(-2))
const metrics = {
  requests: ['Total requests', number, 'var(--blue)'],
  rate: ['Error rate', percent, 'var(--red)'],
  cost: ['Total cost', money, 'var(--green)']
}
const format = (key,n) => n == null ? '—' : metrics[key][1](n)
let rows, services, dates, selected, daily, groups
let metric = 'rate', sort = 'rate', direction = -1

function render() {
  const filter = $('service').value
  const visible = rows.filter(r => selected.includes(r.date) && (!filter || r.service === filter))
  const totals = summary(visible)
  const names = filter ? [filter] : services
  const expected = names.length * selected.length
  daily = selected.map(day => {
    const readings = visible.filter(r => r.date === day)
    return { ...summary(readings), date:day, partial: readings.length < names.length,
      costPartial: readings.some(r => r.cost_usd == null) }
  })
  groups = names.map(service => {
    const list = visible.filter(r => r.service === service)
    return { ...summary(list), service,
      latency:list.at(-1)?.date === selected.at(-1) ? list.at(-1).p95_ms : null,
      partial:list.length < selected.length, costPartial:list.some(r=>r.cost_usd == null),
      trend:comparison(list, selected) }
  })
  $('subtitle').textContent = names.length + (filter ? ' service' : ' services') + ' · ' + selected.length + (selected.length===1?' day':' days') + ' · ' + visible.length + '/' + expected + ' readings'
  $('range').textContent = date(selected[0]) + (selected.length>1 ? ' – ' + date(selected.at(-1)) : '') + ', 2026'
  const costCount = visible.filter(r=>r.cost_usd!=null).length
  const details = {
    requests: totals.requests == null ? 'No readings' : number(Math.round(totals.requests / new Set(visible.map(r=>r.date)).size)) + ' avg. per day',
    rate: totals.errors == null ? 'No readings' : number(totals.errors) + ' failed requests',
    cost: costCount + ' of ' + expected + ' costs available'
  }
  $('cards').innerHTML = Object.entries(metrics).map(([key,[label,,color]]) =>
    `<button class="panel card" data-key="${key}" style="--accent:${color}"><span><b>${icon(key)}</b>${label}</span>
    <strong>${format(key,totals[key])}</strong>
    <small>${details[key]}</small>${spark(key,color)}</button>`).join('')
  $('coverage').hidden = visible.length===expected && costCount===expected
  showInsight()
  draw()
  table()
}

function showInsight() {
  const top = groups.filter(g=>g.trend).sort((a,b)=>b.trend.change-a.trend.change)[0]
  const t = top?.trend
  const warning = t?.change >= 0.25
  const title = warning ? top.service.charAt(0).toUpperCase() + top.service.slice(1) + ' error rate rose' : t ? 'No sharp increase' : 'Limited coverage'
  const copy = warning
    ? `Up <b>${t.change.toFixed(2)} percentage points</b> vs. the previous ${t.days} ${t.days===1?"day":"days"}.`
    : t ? 'No service with complete data rose by 0.25 percentage points or more across the last two ' + t.days + '-day periods.'
    : 'Select at least two days with complete readings to compare error rates.'
  const target = $('service').value ? '' : warning ? top.service : null
  const waves = Array.from({length:18},(_,i)=>`<path d="M0 ${90+i*4} C130 ${140+i*3} 180 ${-80+i*9} 400 ${30+i*6}"/>`).join('')
  $('alert').innerHTML = `<svg class="waves" viewBox="0 0 400 160" fill="none" stroke="#65abff">${waves}</svg>
    <span class="badge ${warning?'warn':''}">${icon('up')}${warning?'Needs attention':'Trend check'}</span>
    <h2>${title}</h2>
    ${warning?`<div class="shift"><span>${percent(t.prior)}</span>${icon("arrow")}<strong>${percent(t.recent)}</strong></div>`:""}<p>${copy}</p>
    ${target!=null?`<button id="inspect">${target?'Inspect '+target:'All services'} ${icon('arrow')}</button>`:''}`
  if ($('inspect')) $('inspect').onclick = () => choose(target)
}

function choose(name) {
  $('service').value = name
  $('query').value = ''
  metric = 'rate'
  render()
}

function lines(points, base, color, id, width) {
  return `<defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${color}" stop-opacity=".21"/><stop offset="100%" stop-color="${color}" stop-opacity=".01"/></linearGradient></defs>` +
    points.map(p=>p?.join(',') || '|').join(' ').split('|').map(s=>s.trim()).filter(Boolean).map(s=>{
      const list=s.split(' ')
      if(list.length===1) return `<circle cx="${s.split(',')[0]}" cy="${s.split(',')[1]}" r="3" fill="${color}"/>`
      return `<polygon points="${s} ${list.at(-1).split(',')[0]},${base} ${list[0].split(',')[0]},${base}" fill="url(#${id})"/><polyline points="${s}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"/>`
    }).join('')
}
function spark(key,color) {
  const values = daily.map(d=>d[key]).filter(v=>v!=null)
  if(values.length<2) return ''
  const min=Math.min(...values), span=Math.max(...values)-min || 1
  const points=daily.map((d,i)=>d[key]==null?null:[2+106*i/(daily.length-1),39-33*(d[key]-min)/span])
  return `<svg class="spark" viewBox="0 0 110 48" aria-hidden="true">${lines(points,48,color,key,1.9)}</svg>`
}

function draw() {
  document.querySelectorAll('[data-key]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.key===metric))
  const chart=$('chart'), w=chart.clientWidth, h=chart.clientHeight
  const left=54, right=w-23, bottom=h-29
  const max=Math.max(...daily.map(d=>d[metric]??0))
  const unit=10**Math.floor(Math.log10((max||1)/4))
  const step=Math.ceil(max/4/unit || 1)*unit
  const tick = n => metric==='rate'? Number(n.toFixed(3))+'%' :
    (metric==='cost'?'$':'')+Intl.NumberFormat('en-US',{notation:'compact',maximumFractionDigits:2}).format(n)
  const points=daily.map((d,i)=>[left+(right-left)*(daily.length===1?.5:i/(daily.length-1)),bottom-(bottom-13)*d[metric]/(step*4)])
  let grid=''
  for(let j=0;j<=4;j++){
    const y=bottom-(bottom-13)*j/4
    grid+=`<text x="${left-10}" y="${y+4}" text-anchor="end">${tick(j*step)}</text><path stroke="var(--border)" stroke-dasharray="4 4" d="M${left} ${y}H${right}"/>`
  }
  const ticks=Math.min(daily.length,Math.max(2,Math.floor((right-left)/70)+1))
  for(let i=0;i<ticks;i++){
    const k=Math.round(i*(daily.length-1)/(ticks-1||1))
    grid+=`<text x="${points[k][0]}" y="${h-4}" text-anchor="middle">${date(selected[k])}</text>`
  }
  const valid=points.map((p,i)=>daily[i][metric]==null?null:p)
  const dot=(p,color)=>`<circle cx="${p[0]}" cy="${p[1]}" fill="${color}" stroke="var(--panel)" stroke-width="2" r="4.5"/>`
  const partial=d=>d.partial || (metric==='cost' && d.costPartial)
  chart.innerHTML=`<svg width="100%" height="100%" role="img" aria-label="Daily ${metrics[metric][0]}">${grid}
    ${lines(valid,bottom,'var(--blue)','area',2.6)}
    ${valid.map((p,i)=>p && (partial(daily[i]) || i===daily.length-1)?dot(p,partial(daily[i])?'#ee9939':'var(--blue)'):'').join('')}
    <g id="hover"></g></svg><output hidden></output>`
  const out=chart.querySelector('output')
  let index=daily.length-1
  function highlight(i) {
    index=Math.max(0,Math.min(i,daily.length-1))
    const d=daily[index], p=points[index]
    $('hover').innerHTML=`<path d="M${p[0]} 8V${bottom}" stroke="var(--blue)" stroke-dasharray="4 3"/>`+(valid[index]?dot(p,'var(--blue)'):'')
    out.hidden=false
    out.textContent=date(d.date)+' · '+format(metric,d[metric])+(partial(d)?' (incomplete)':'')
    out.style.left=Math.max(0,Math.min(w-out.offsetWidth,p[0]-out.offsetWidth/2))+'px'
  }
  chart.tabIndex=0
  chart.onpointermove=e=>highlight(Math.round((e.clientX-chart.getBoundingClientRect().left-left)/(right-left)*(daily.length-1)))
  chart.onfocus=()=>highlight(index)
  chart.onkeydown=e=>{ if(['ArrowLeft','ArrowRight'].includes(e.key)) highlight(index+(e.key==='ArrowLeft'?-1:1)) }
  chart.onblur=chart.onpointerleave=()=>{out.hidden=true;$('hover').innerHTML=''}
}

function table(){
  const n = Math.min(7, Math.floor(selected.length / 2))
  const cols={service:'Service',requests:'Requests',errors:'Errors',rate:'Error rate',latency:'P95 · '+date(selected.at(-1)),cost:'Cost',change:n ? n+'d change' : 'Change'}
  $('columns').innerHTML='<tr>'+Object.entries(cols).map(([key,label])=>`<th aria-sort="${sort===key?(direction===1?'ascending':'descending'):'none'}"><button data-sort="${key}">${label} ${sort===key?(direction===1?'↑':'↓'):''}</button></th>`).join('')+'</tr>'
  const val=g=>sort==='change'?g.trend?.change:g[sort]
  const results=groups.filter(g=>g.service.includes($('query').value.trim().toLowerCase())).sort((a,b)=>{
    const x=val(a),y=val(b)
    if(x==null || y==null) return Number(x==null)-Number(y==null)
    return direction*(typeof x==='string'?x.localeCompare(y):x-y)
  })
  $('body').innerHTML=results.map(g=>{
    const mark=g.partial?marker:''
    const delta=g.trend?.change
    return `<tr><td><button data-name="${g.service}">${serviceIcon(g.service)}${g.service}</button></td>
      <td>${format('requests',g.requests)+mark}</td><td>${g.errors==null?'—':number(g.errors)+mark}</td>
      <td>${format('rate',g.rate)+mark}</td><td>${g.latency==null?'—':number(g.latency)+' ms'}</td>
      <td>${format('cost',g.cost)}${g.costPartial?marker:mark}</td>
      <td><span class="${delta>=.25?'bad':''}">${delta==null?'—':Math.abs(delta)<0.005?'0.00 pp':(delta>0?'+':'')+delta.toFixed(2)+' pp'}</span></td></tr>`
  }).join('') || '<tr><td colspan="7">No matching services. Try a different name.</td></tr>'
  $('compare').textContent = n ? n + 'd change' : 'Change'
  $('comparison').textContent = n
    ? 'Error rate over the last ' + n + 'd minus the previous ' + n + 'd, in percentage points (pp). Both periods require complete readings.'
    : 'Select at least two days to compare error rates.'
}

async function init(){
  const response=await fetch('./api/usage.json')
  if(!response.ok) throw Error('Data unavailable')
  const data=await response.json()
  rows=data.rows.sort((a,b)=>a.date.localeCompare(b.date))
  dates=[...new Set(rows.map(r=>r.date))]
  selected=dates
  services=[...new Set(rows.map(r=>r.service))].sort()
  services.forEach(name=>$('service').add(new Option(name,name)))
  $('count').textContent=data.notes.length
  data.notes.forEach(note=>{
    const li=document.createElement('li')
    li.textContent=note
    $('issues').append(li)
  })
  $('coverage').onclick=()=>$('notes').showModal()
  $('quality').onclick=()=>$('notes').showModal()
  $('service').onchange=e=>choose(e.target.value)
  $('query').oninput=table
  $('period').onclick=()=>{
    $('start').value=selected[0]
    $('end').value=selected.at(-1)
    $('end').min=selected[0]
    $('picker').showModal()
  }
  for(const box of [$('start'),$('end')]){
    box.min=dates[0]
    box.max=dates.at(-1)
  }
  $('start').onchange=()=>{$('end').min=$('start').value}
  $('dates').onsubmit=e=>{
    e.preventDefault()
    selected=dates.filter(d=>d>=$('start').value && d<=$('end').value)
    $('picker').close()
    render()
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest('button')
    if(!b)return
    if(b.classList.contains('close')) b.closest('dialog').close()
    const {days,key,name,sort:column}=b.dataset
    if(days){
      selected=dates.slice(-Number(days))
      $('picker').close()
      render()
    }
    if(key){metric=key;draw()}
    if(name){choose(name);window.scrollTo({top:0,behavior:'smooth'})}
    if(column){
      direction=sort===column?-direction:column==='service'?1:-1
      sort=column
      table()
    }
  })
  $('dashboard').hidden=false
  render()
  new ResizeObserver(draw).observe($('chart'))
}
init().catch(err=>{
  console.error(err)
  $('subtitle').textContent='Unable to load usage. Refresh to retry.'
})

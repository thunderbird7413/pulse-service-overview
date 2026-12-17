import { summary, comparison } from './metrics.js'

const $ = id => document.getElementById(id)
const paths = {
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
const number = n => n.toLocaleString('en-US')
const percent = n => n.toFixed(2) + '%'
const money = n => '$' + n.toLocaleString('en-US',{minimumFractionDigits:2, maximumFractionDigits:2})
const date = d => 'Oct ' + Number(d.slice(-2))
const metrics = {
  requests: ['Total requests', number, '#6449ec'],
  rate: ['Error rate', percent, '#e35455'],
  cost: ['Total cost', money, '#079a86']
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
    return { ...summary(list), service, region: rows.find(r=>r.service===service).region,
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
    <strong>${format(key,totals[key])}${(key==='cost'?costCount:visible.length)<expected?'*':''}</strong>
    <small>${details[key]}</small>${spark(key,color)}</button>`).join('')
  showInsight()
  draw()
  table()
}

function showInsight() {
  const top = groups.filter(g=>g.trend).sort((a,b)=>b.trend.change-a.trend.change)[0]
  const t = top?.trend
  const warning = t?.change >= 0.25
  const title = warning ? top.service + ' errors rising' : t ? 'No sharp increase' : 'Limited coverage'
  const copy = warning
    ? `Error rate rose from <b>${percent(t.prior)}</b> to <b>${percent(t.recent)}</b> in the last ${t.days}d compared with the previous ${t.days}d.`
    : t ? 'No service with complete data rose by 0.25 percentage points or more across the last two ' + t.days + '-day periods.'
    : 'Select at least two days with complete readings to compare error rates.'
  const target = $('service').value ? '' : warning ? top.service : null
  const waves = Array.from({length:18},(_,i)=>`<path d="M0 ${90+i*4} C130 ${140+i*3} 180 ${-80+i*9} 400 ${30+i*6}"/>`).join('')
  $('alert').innerHTML = `<svg class="waves" viewBox="0 0 400 160" fill="none" stroke="#917eff">${waves}</svg>
    <span class="badge ${warning?'warn':''}">${icon('up')}${warning?'Needs attention':'Trend check'}</span>
    <h2>${title}</h2><p>${copy}</p>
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
  const left=52, right=w-23, bottom=h-29
  const max=Math.max(...daily.map(d=>d[metric]??0))
  const unit=10**Math.floor(Math.log10((max||1)/4))
  const step=Math.ceil(max/4/unit || 1)*unit
  const tick = n => metric==='rate'? Number(n.toFixed(3))+'%' :
    (metric==='cost'?'$':'')+Intl.NumberFormat('en-US',{notation:'compact',maximumFractionDigits:2}).format(n)
  const points=daily.map((d,i)=>[left+(right-left)*(daily.length===1?.5:i/(daily.length-1)),bottom-(bottom-13)*d[metric]/(step*4)])
  let grid=''
  for(let j=0;j<=4;j++){
    const y=bottom-(bottom-13)*j/4
    grid+=`<text x="${left-10}" y="${y+4}" text-anchor="end">${tick(j*step)}</text><path stroke="#e6e8f1" stroke-dasharray="4 4" d="M${left} ${y}H${right}"/>`
  }
  const ticks=Math.min(daily.length,Math.max(2,Math.floor((right-left)/70)+1))
  for(let i=0;i<ticks;i++){
    const k=Math.round(i*(daily.length-1)/(ticks-1||1))
    grid+=`<text x="${points[k][0]}" y="${h-4}" text-anchor="middle">${date(selected[k])}</text>`
  }
  const valid=points.map((p,i)=>daily[i][metric]==null?null:p)
  const dot=(p,color)=>`<circle cx="${p[0]}" cy="${p[1]}" fill="${color}" stroke="white" stroke-width="2" r="4.5"/>`
  const partial=d=>d.partial || (metric==='cost' && d.costPartial)
  chart.innerHTML=`<svg width="100%" height="100%" role="img" aria-label="Daily ${metrics[metric][0]}">${grid}
    ${lines(valid,bottom,'#6549ec','area',2.6)}
    ${valid.map((p,i)=>p && (partial(daily[i]) || i===daily.length-1)?dot(p,partial(daily[i])?'#ee9939':'#6549ec'):'').join('')}
    <g id="hover"></g></svg><output hidden></output>`
  const out=chart.querySelector('output')
  let index=daily.length-1
  function highlight(i) {
    index=Math.max(0,Math.min(i,daily.length-1))
    const d=daily[index], p=points[index]
    $('hover').innerHTML=`<path d="M${p[0]} 8V${bottom}" stroke="#9985ff" stroke-dasharray="4 3"/>`+(valid[index]?dot(p,'#6549ec'):'')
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
  const cols={service:'Service',requests:'Requests',errors:'Errors',rate:'Error rate',latency:'P95 · '+date(selected.at(-1)),cost:'Cost',change:'Rate Δ'}
  $('columns').innerHTML='<tr>'+Object.entries(cols).map(([key,label])=>`<th aria-sort="${sort===key?(direction===1?'ascending':'descending'):'none'}"><button data-sort="${key}">${label} ${sort===key?(direction===1?'↑':'↓'):''}</button></th>`).join('')+'</tr>'
  const val=g=>sort==='change'?g.trend?.change:g[sort]
  const results=groups.filter(g=>g.service.includes($('query').value.trim().toLowerCase())).sort((a,b)=>{
    const x=val(a),y=val(b)
    if(x==null || y==null) return Number(x==null)-Number(y==null)
    return direction*(typeof x==='string'?x.localeCompare(y):x-y)
  })
  $('body').innerHTML=results.map(g=>{
    const mark=g.partial?'*':''
    const delta=g.trend?.change
    return `<tr><td><button data-name="${g.service}"><b>${icon(g.service==='search'?'search':'server')}</b>${g.service}</button></td>
      <td>${format('requests',g.requests)+mark}</td><td>${g.errors==null?'—':number(g.errors)+mark}</td>
      <td>${format('rate',g.rate)+mark}</td><td>${g.latency==null?'—':number(g.latency)+' ms'}</td>
      <td>${format('cost',g.cost)}${g.costPartial?'*':mark}</td>
      <td><span class="${delta>=.25?'bad':''}">${delta==null?'—':(delta>0?'+':'')+delta.toFixed(2)+' pp'}</span></td></tr>`
  }).join('') || '<tr><td colspan="7">No matching services. Try a different name.</td></tr>'
  const n=Math.min(7,Math.floor(selected.length/2))
  $('foot').textContent='* or orange dot = incomplete data. '+(n?'Rate Δ compares the last '+n+'d with the previous '+n+'d in percentage points.':'Rate Δ needs two days.')+' P95 uses the final day.'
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

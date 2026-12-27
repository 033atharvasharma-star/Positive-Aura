import React,{useEffect,useState} from 'react'
import {Btn} from './UI'
import './intelligence.css'

const utc=n=>new Date(Date.now()-n*86400000).toISOString().slice(0,10)
const percent=(n,d)=>d?(100*n/d).toFixed(1)+'%':'—'
const movements=[['opening','Opening MRR'],['new','New'],['returning','Reactivated / currency in'],['expansion','Expansion'],['contraction','Contraction'],['lost','Ended / currency out'],['paused','Access paused'],['resumed','Access restored'],['ending','Closing MRR']]
function Tiles({items}){
  return <div className="ri-tiles">{items.map(([label,value,hint])=><section key={label} className="card"><small>{label}</small><strong>{value}</strong><small>{hint}</small></section>)}</div>
}
function Breakdown({title,rows,format=String}){
  const max=Math.max(1,...rows.map(x=>x.value))
  return <section className="card"><h2>{title}</h2>{rows.length?rows.map(r=><div className="ri-line" key={r.label}>
    <div><span>{r.label}</span><strong>{format(r.value)}</strong></div>
    <div className="ri-track"><i style={{width:100*r.value/max+'%'}}/></div>
  </div>):<p>No records in this period.</p>}</section>
}
function Finance({report}){
  const [currency,pick]=useState(''),[dimension,group]=useState('byTier')
  const {currencies,initial,retained,excluded}=report
  const c=currencies.find(x=>x.currency===currency)||currencies[0]
  if(!c)return <section className="card"><h2>No subscription contracts in this period</h2><p>Recurring value appears when a workspace accepts a priced plan. Trial workspaces and customer bookings contribute no subscription revenue.</p>{excluded>0&&<p>{excluded} invalid records excluded.</p>}</section>
  const money=n=>new Intl.NumberFormat('en',{style:'currency',currency:c.currency,currencyDisplay:'code'}).format(n/100)
  const monthly=n=>money(n/12)
  const max=Math.max(1,...c.points.map(p=>p.amount))
  const coords=c.points.map((p,i)=>[(i+1)*600/c.points.length,114-106*p.amount/max])
  const path='M0 '+coords[0][1]+coords.map(([x,y])=>' H'+x+' V'+y).join('')
  return <>
    <div className="ri-heading"><h2>Contracted run rate</h2><select aria-label="Reporting currency" value={c.currency} onChange={e=>pick(e.target.value)}>{currencies.map(x=><option key={x.currency}>{x.currency}</option>)}</select></div>
    <Tiles items={[
      ['Estimated MRR',monthly(c.ending),c.accounts+' current contracts'],
      ['Estimated ARR',money(c.ending),'Annualised recurring value'],
      ['Net MRR change',monthly(c.ending-c.opening),'Closing less opening'],
      ['Monthly value per account',c.accounts?monthly(c.ending/c.accounts):'—','Closing MRR ÷ accounts']
    ]}/>
    <div className="ri-pair"><section className="card"><h2>Daily closing MRR</h2>
      <small>Peak {monthly(Math.max(...c.points.map(p=>p.amount)))}</small>
      <svg viewBox="0 0 602 122" role="img" aria-label="Daily contracted monthly value. Data table below.">
        {[8,43,78,114].map(y=><path key={y} d={'M0 '+y+'h600'} stroke="#ffffff24" strokeDasharray="4 4"/>)}
        <path d={path+' V114 H0 Z'} fill="#edcb8514"/><path d={path} fill="none" stroke="var(--gold)" strokeWidth="2"/>
      </svg>
      <div className="ri-heading"><small>{c.points[0].date}</small><small>{c.points.at(-1).date}</small></div>
      <details><summary>Daily values</summary><div className="ri-days">{c.points.map(p=><div className="ri-heading" key={p.date}>{p.date}<span>{monthly(p.amount)}</span></div>)}</div></details>
    </section>
    <section className="card"><h2>MRR movements</h2>{movements.map(([key,label])=><div className="ri-heading ri-move" key={key}><span>{label}</span><strong>{monthly(['lost','paused','contraction'].includes(key)?-c[key]||0:c[key])}</strong></div>)}</section></div>
    <div className="tabs">{[['byTier','Plan'],['byCountry','Country'],['byInterval','Billing interval']].map(([k,label])=><button key={k} className={dimension===k?'on':''} onClick={()=>group(k)}>{label}</button>)}</div>
    <Breakdown title="Closing MRR breakdown" rows={c[dimension]} format={monthly}/>
    <h2>Account retention · All currencies</h2>
    <Tiles items={[['Opening accounts',initial,'Active contracts at start'],['Retained',percent(retained,initial),retained+' still active at close'],['Account churn',percent(initial-retained,initial),(initial-retained)+' no longer active at close']]}/>
    {excluded>0&&<p>{excluded} invalid subscription records excluded.</p>}
  </>
}
function Operations({o}){
  return <>
    <Tiles items={[
      ['New workspaces',o.added,o.total+' registered by period end'],['New accounts',o.signups,'User registrations'],
      ['Trial conversion',percent(o.converted,o.trials),o.converted+' of '+o.trials+' timed trials started'],
      ['Onboarding completed',o.activated,o.hours==null?'No timing data':o.hours.toFixed(1)+' hours on average'],
      ['Active workspaces',o.active,'Recorded staff activity'],['Active users',o.users,'Distinct staff accounts'],
      ['Demo requests',o.demos.reduce((n,r)=>n+r.value,0),'Requests received'],['AI requests',o.requests,o.failed+' failed']
    ]}/>
    <div className="ri-pair">
      <Breakdown title="Recorded product activity" rows={o.features}/>
      <Breakdown title="Demo requests by current status" rows={o.demos}/>
      <Breakdown title="New workspaces by country" rows={o.countries}/>
      <section className="card"><h2>AI reliability</h2><p>Failure rate · {percent(o.failed,o.requests)}</p>
      {o.estimated!=null&&<p>Known cost estimate · {o.requests?'USD '+(o.estimated/1e8).toFixed(8):'—'}</p>}
      <p>{o.unknown} requests with incomplete cost data</p><small>Provider invoices and service uptime are unavailable.</small></section>
    </div>
  </>
}
function Watchlist({directory,openWorkspace}){
  if(!directory)return null
  const now=Date.now()
  const items=directory.flatMap(w=>{
    if(!['Active','Trial','Ending'].includes(w.state))return []
    const end=w.state==='Trial'?w.trialEndsAt:w.history[0]?.periodEnd
    if(!end||Date.parse(end)<now||Date.parse(end)>now+7*86400000)return []
    return [{id:w.id,name:w.name,end,reason:w.state==='Trial'?'Trial expires':w.state==='Ending'?'Cancellation scheduled':'Manual renewal due'}]
  }).sort((a,b)=>a.end.localeCompare(b.end))
  return <section className="card"><h2>Upcoming deadlines · Next 7 days from now</h2>
    {!items.length&&<p>No trial or subscription deadlines in the next seven days.</p>}
    {items.map(w=><button key={w.id} className="line" onClick={()=>openWorkspace(w.id)}>
      <span className="grow"><strong>{w.name}</strong><small>{w.reason} · {new Date(w.end).toUTCString()}</small></span>View workspace →</button>)}
  </section>
}
export default function Intelligence({api,view,directory,openWorkspace}){
  const [period,setPeriod]=useState({from:utc(29),to:utc(0)})
  const [data,set]=useState(null),[error,fail]=useState('')
  useEffect(()=>{
    let active=true
    set(null);fail('')
    api('/admin/reports?'+new URLSearchParams(period)).then(r=>{if(active)set(r)}).catch(e=>{if(active)fail(e.message)})
    return ()=>{active=false}
  },[period])
  const financial=view==='Revenue'
  return <div className="ri stack">
    <div><h2>{financial?'Platform revenue':'Platform operations'}</h2>
      <p>{financial?'Subscription estimates by currency. Customer booking value, setup fees and collections are excluded.':'Activity and adoption across AuraOS workspaces. Dates use UTC.'}</p></div>
    <div className="actions">{[7,30,90].map(n=><Btn key={n} onClick={()=>setPeriod({from:utc(n-1),to:utc(0)})}>Last {n} days</Btn>)}</div>
    <form key={JSON.stringify(period)} className="actions" onSubmit={e=>{e.preventDefault();setPeriod(Object.fromEntries(new FormData(e.currentTarget)))}}>
      <label>From · UTC<input type="date" required name="from" max={utc(0)} defaultValue={period.from}/></label>
      <label>Through · UTC<input type="date" required name="to" max={utc(0)} defaultValue={period.to}/></label>
      <Btn primary type="submit">Apply dates</Btn>
    </form>
    {error?<p role="alert">{error}</p>:!data?<p role="status">Preparing report…</p>:<>
      <small>{data.from} – {data.to} · Updated {new Date(data.generatedAt).toISOString().slice(11,16)} UTC</small>
      {financial?<Finance report={data.financial}/>:<Operations o={data.operations}/>}
      {!financial&&<Watchlist {...{directory,openWorkspace}}/>}
      <details className="card"><summary>How these figures are calculated</summary>
      {financial?<><p>ARR uses agreed subscription prices. Monthly amounts are multiplied by 12. MRR is ARR divided by 12. Prices are grouped by currency without exchange rates. Values are rounded for display.</p>
      <p>Terms count until expiry, replacement or suspension. Scheduled cancellations count through the term. A switch of currency moves the contract out of one currency and into the other. Country uses the current workspace profile.</p>
      <p>Retention compares accounts active immediately before the period with those still active at its end, including reactivations. Suspended and expired accounts are excluded. No payment, invoice or refund data is connected.</p></>:<>
      <p>Trial conversion counts workspaces starting a timed trial in the period that accepted a plan by the cutoff. Payment is unverified. Activation time runs from workspace creation to the onboarding completion recorded in this period.</p>
      <p>Activity counts unique users and workspaces with saved staff events or AI requests. Public submissions count as feature events only. Deleted records may reduce counts. Demo statuses reflect the current request state. Acquisition attribution and support response times are unavailable.</p></>}
      </details>
    </>}
  </div>
}

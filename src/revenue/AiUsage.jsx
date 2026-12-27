import React,{useState} from 'react'
import {Btn,Field} from './UI'
const usd=n=>'$'+(n/1e8).toFixed(8)
export default function AiUsage({data,api,load,root,meters}){
 const [busy,wait]=useState(false),[msg,say]=useState('')
 const c=data.settings,t=data.total
 async function run(path,body,success){
   wait(true);say('')
   try{await api(path,body);await load();say(success)}
   catch(e){say(e.message)}finally{wait(false)}
 }
 function save(e){
   e.preventDefault()
   const f=new FormData(e.currentTarget)
   const p={revision:c.revision,enabled:f.has('enabled'),reason:f.get('reason')}
   for(const k of ['dailyRequests','maxOutput','warning'])p[k]=Number(f.get(k))
   for(const k of ['requestCents','dayCents','monthCents','workspaceCents'])p[k]=Math.round(100*Number(f.get(k)))
   if(p.enabled&&!confirm('Allow paid OpenAI requests for eligible workspaces under these limits?'))return
   run('/admin/ai-budget',p,'Budget saved.')
 }
 const line=(label,n,max,money=true)=>{
   const format=money?usd:String
   return <div key={label}><strong>{label}</strong><p>{format(n)} / {format(max)}</p>
     {max>0 && <><progress aria-label={label} style={{width:'100%',accentColor:'var(--gold)'}} value={Math.min(n,max)} max={max}/>
     {n*100>=max*c.warning&&<strong className="gold"> {n>=max?'Limit reached':'Approaching limit'}</strong>}</>}</div>
 }
 return <>
 <section className="card"><h2>AI controls · {c.enabled&&data.configured?'Enabled':'Off'}</h2>
 <p>{data.model} · {data.configured?'Server key present':'No server key configured'} · Standard · 30-minute cache</p>
 {root&&<><Btn disabled={busy||!data.configured} onClick={()=>run('/admin/ai-check',{},'Model access confirmed. No generation requested.')}>Check model access</Btn>
 <details open={!c.enabled}><summary>Platform budget</summary>
 <p>USD estimates include pending requests and a retry reserve. Day and month reset at UTC midnight. Workspace allowances follow the subscription anniversary.</p>
 <form key={c.revision} className="gridform" onSubmit={save}>
 {Object.entries({dayCents:'Daily USD',monthCents:'Monthly USD',workspaceCents:'USD per workspace period',requestCents:'USD per request including retry'}).map(([k,label])=><Field key={k} type="number" step="0.01" min="0" max="10000" required name={k} label={label} value={c[k]/100}/>)}
 <Field name="dailyRequests" label="Requests per day" type="number" required min="0" max="1000000" value={c.dailyRequests}/>
 <Field name="maxOutput" label="Output token ceiling" type="number" required min="400" max="1600" value={c.maxOutput}/>
 <Field name="warning" label="Warn at (%)" type="number" required min="1" max="100" value={c.warning}/>
 <Field name="reason" label="Change reason" required maxLength={400}/>
 <label>Enable live generation<input name="enabled" type="checkbox" defaultChecked={c.enabled}/></label>
 <Btn primary type="submit" disabled={busy}>Save budget</Btn></form></details></>}
 {msg&&<p role="status">{msg}</p>}
 <p>Effective output limit · {data.effectiveOutput} tokens. Only workspaces with AI enabled and a positive request allowance can generate.</p>
 </section>
 <section className="card"><h2>Platform limits</h2><div className="reportgrid">
 {line('Today',data.daily.units,c.dayCents*1e6)}{line('This month',t.estimated+t.held,c.monthCents*1e6)}
 {line('Requests today',data.daily.count,data.effectiveRequests,false)}</div></section>
 <section className="card"><h2>This month · Enquiry replies</h2>
 <p>{t.count} requests · {t.failed} failed · {t.pending} pending · {t.count>t.pending?Math.round(t.latency/(t.count-t.pending))+' ms average':'No completed timings'}</p>
 <p>Reported tokens · {t.input} input · {t.cached} cached · {t.writes} cache writes · {t.output} output</p>
 <p>Known estimate {usd(t.estimated)} · Additional holds {usd(t.held)} · {t.unknown} requests with incomplete cost data</p>
 <small>Estimates are local spending controls. Actual provider charges may differ. Missing usage and uncertain retries retain a reserve until the period resets.</small></section>
 <section className="card"><h2>Workspace allowances</h2>{data.teams.map(w=><article key={w.id} style={{marginBlock:18}}>
 <h2>{w.name} · {w.plan}</h2><small>Usage period from {new Date(w.since).toLocaleString()} · Calendar month estimate {usd(w.month.estimated)}</small>
 <div className="reportgrid">{line('Requests',w.used,w.allowance,false)}{line('Spend including holds',w.units,c.workspaceCents*1e6)}</div></article>)}</section>
 <section className="card"><h2>Latest 100 requests</h2>{!meters.length&&<p>No live requests recorded.</p>}
 {meters.map(m=><details key={m.id}><summary>{new Date(m.createdAt).toLocaleString()} · {m.status} · {m.metadata.estimatedHundredthMicroUSD==null?'Cost unknown':usd(m.metadata.estimatedHundredthMicroUSD)}</summary>
 <p>{m.workspaceId} · {m.metadata.tier} · {m.model} · {m.metadata.durationMs} ms · {m.metadata.retries||0} retries</p>
 <p>Rate card {m.metadata.card} · {m.metadata.error||'No error'} · {m.metadata.usage?.total_tokens??'Unknown'} tokens</p></details>)}</section></>
}

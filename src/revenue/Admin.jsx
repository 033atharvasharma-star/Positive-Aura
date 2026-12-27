import DemoInbox from './DemoInbox'
import React, { useEffect, useState } from 'react';
import { Link,useSearchParams } from 'react-router-dom';
import { Btn, Field, Empty } from './UI';
import { minor } from './metrics.mjs';
const Intelligence=React.lazy(()=>import('./Intelligence'))
const AiUsage=React.lazy(()=>import('./AiUsage'))
const states = ['Draft', 'Published', 'Inactive', 'Archived'];
const amounts = p => p.currency + ' ' + (p.amount / 100).toFixed(2) + ' / ' + p.interval + ' · setup ' + (p.setup / 100).toFixed(2);
export default function Admin({
  api,
  prices
}) {
  const [notice,say]=useState('')
  const [d, set] = useState(),
    [error, fail] = useState(''),
    [busy, wait] = useState(false),
    [q, search] = useState(''),
    [epoch,refresh]=useState(0);
  async function load() {
    try {
      set(await api(prices ? '/pricing' : '/admin'));
    } catch (e) {
      fail(e.message);
    }
  }
  useEffect(() => {
    load();
  }, []);
  const form = (action, children, base = {}, title = 'Save') => <form className="gridform" onSubmit={async e => {
    e.preventDefault();
    if (busy) return;
    wait(true);
    say('');
    fail('');
    const el = e.currentTarget,
      p = {
        ...base,
        ...Object.fromEntries(new FormData(el)),
        action
      };
    try {
      for (const key of ['position', 'seats', 'enquiries', 'ai']) if (key in p) p[key] = Number(p[key]);
      for (const key of ['amount', 'setup']) if (key in p) p[key] = minor(p[key]);
      for (const key of ['export', 'csv', 'assist', 'accepted']) p[key] = p[key] === 'on';
      await api('/admin', p);
      el.reset();
      await load();
      say('Saved · '+title);
    } catch (e) {
      fail(e.message);
      window.scrollTo(0, 0);
    } finally {
      wait(false);
    }
  }}>{children}<Btn type="submit" primary disabled={busy}>{title}</Btn></form>;
  const limits = t => ['seats', 'enquiries', 'ai'].map(k => <Field key={k} type="number" min="0" name={k} label={k === 'ai' ? 'AI requests per month' : k === 'seats' ? 'Seats' : 'Monthly enquiries'} value={t?.limits?.[k]} required />);
  const status = v => <Field name="status" label="Status" value={v} options={states} />;
  const tier = t => form('tier', <><Field name="name" label="Tier name" value={t?.name} required /><Field name="description" label="Description" value={t?.description} />{status(t?.status)}<Field type="number" name="position" label="Order" value={t?.position ?? 0} required />{limits(t)}{['csv', 'export', 'ai'].map(k => <label key={k}>{k.toUpperCase()}<input type="checkbox" name={k === 'ai' ? 'assist' : k} defaultChecked={t?.features[k]} /></label>)}</>, {
    id: t?.id
  });
  const card = t => <article className="card" key={t.id}><h2>{t.name}</h2><p>{t.description}</p><small>{t.limits.seats} seats · {t.limits.enquiries} enquiries / month · {t.limits.ai} AI requests / month</small>{t.prices.map(p => <p key={p.id}>{amounts(p)}</p>)}</article>;
  const all = d?.tiers.flatMap(t => t.prices.filter(p => p.status === 'Published' && t.status === 'Published' && Date.parse(p.start)<=Date.now() && (!p.end || Date.parse(p.end)>Date.now())).map(p => ({
    id: p.id,
    name: t.name + ' · ' + amounts(p) + ' · ' + p.start.slice(0, 10)
  })));
  const root=d?.role==='Administrator'
  const finance=root || d?.role==='Finance'
  const pages=['Overview',...(d?.role==='Support'?[]:['Revenue']),'Operations',...(d?.role==='Analyst'?[]:['Workspaces','Trials']),...(root?['Users','Demo requests']:[]),...(finance?['Subscriptions','Plans & prices','Usage']:[]),...(root?['Audit log']:[])]
  const [query,setQuery]=useSearchParams()
  const view=pages.includes(query.get('report'))?query.get('report'):'Overview'
  const tab=x=>setQuery(x==='Overview'?{}:{report:x})
  const find=(...values)=>values.join(' ').toLowerCase().includes(q.trim().toLowerCase())
  const filtered=d?.workspaces?.filter(w=>
    (view!=='Trials'||w.status==='Trial') && (view!=='Subscriptions'||w.history.length) &&
    find(w.name,w.id,w.state,w.country,w.members[0]?.user.email,w.history[0]?.snapshot.tier.name))
  const date=x=>x?new Date(x).toLocaleString():'No expiry'
  const reason=<Field name="reason" label="Reason for change" required maxLength={400}/>
  const acceptance=<label>Customer accepted these terms<input name="accepted" type="checkbox" required /></label>
  const summary=d?.summary
  const directory=w=>{
    const sub=w.history[0]
    const base={id:w.id,subscriptionId:sub?.id,revision:sub?.revision}
    const owner=w.members[0]?.user.email
    const paused=['Suspended','Archived'].includes(w.status)
    return <details className="card" key={w.id+'-'+w.state+'-'+sub?.revision+'-'+sub?.id}>
      <summary>{w.name} · {w.state} {sub && ' · '+sub.snapshot.tier.name}</summary>
      <p>{owner} · {[w.country,w.currency,w.zone].filter(Boolean).join(' · ')}</p>
      <small>{w.id} · Created {date(w.createdAt)} · {w.setupStep?'Setup in progress':'Setup complete'}</small>
      <p>{w._count.members} seats · {d.counts.find(c=>c.workspaceId===w.id)?._count || 0} enquiries · {w._count.usage} AI requests</p>
      {w.trialEndsAt ? <p>Original trial end · {date(w.trialEndsAt)}</p> : w.status==='Trial' && <p>Existing workspace · No trial deadline</p>}
      {sub && <><h2>{amounts(sub.snapshot)}</h2>
        <p>Access through {date(sub.periodEnd)} · {sub.cancelAtEnd?'Cancellation scheduled':'Manual renewal'}</p>
        {!paused && !w.expired && w.status==='Active' && <>
          {!sub.cancelAtEnd && form('renew',<>{reason}{acceptance}</>,base,'Extend one term')}
          {sub.periodEnd && form(sub.cancelAtEnd?'resume':'cancel',reason,base,sub.cancelAtEnd?'Remove cancellation':'Cancel at term end')}
        </>}
        <details><summary>Agreed terms and history</summary>{w.history.map(h=><p key={h.id}>{date(h.start)} – {date(h.closedAt||h.periodEnd)} · {h.snapshot.tier.name} · {amounts(h.snapshot)} · {h.snapshot.tier.limits.seats} seats · {h.snapshot.tier.limits.enquiries} enquiries · {h.snapshot.tier.limits.ai} AI requests</p>)}</details>
      </>}
      {finance && !paused && <><h2>{sub?'Change plan':'Activate subscription'}</h2>
        {all.length?form('assign',<><Field label="Effective published price" name="priceId" options={all}/>{acceptance}</>,base,'Start terms immediately'):<p>Publish an effective price in Plans &amp; prices first.</p>}</>}
      {root && <>
        <h2>Workspace access</h2>
        {form('status',<><Field label="Account status" name="status" options={[sub?'Active':'Trial','Suspended','Archived']} value={w.status}/>{reason}</>,{id:w.id},'Update access')}
        <h2>Temporary limits</h2>
        {w.overrides && <p>Until {date(w.overrides.end)} · {w.overrides.reason}</p>}
        {form('override',<>{limits(sub?.snapshot.tier)}<Field name="end" type="date" label="Expiry · UTC" required/>{reason}</>,{id:w.id},'Set override')}
      </>}
    </details>
  }
  return <div className="rd"><main><Link to="/desk">← Revenue Desk</Link><h1>{prices ? 'Workspace pricing' : 'AuraOS Admin'}</h1>{error && <p role="alert">{error}</p>}
 {!d ? !error && 'Loading…' : prices ? <div className="reportgrid">{d.tiers.length ? d.tiers.map(card) : <Empty>No plans are currently published.</Empty>}</div> : <>
 <div className="sectionhead"><small>INTERNAL · {d.role}</small><Btn onClick={()=>{fail('');say('');refresh(n=>n+1);load()}}>Refresh</Btn></div>
 <div className="tabs" style={{flexWrap:'wrap'}}>{pages.map(x=><button key={x} className={x===view?'on':''} onClick={()=>{tab(x);search('');say('');fail('')}}>{x}</button>)}</div>
 {notice && <p role="status">{notice}</p>}
 {pages.includes(view)&&['Revenue','Operations'].includes(view)&&<React.Suspense fallback={<p>Loading reports…</p>}><Intelligence key={epoch} view={view} api={api} directory={finance?d.workspaces:null} openWorkspace={id=>{search(id);tab("Workspaces")}}/></React.Suspense>}
 {view==='Overview' && <>
   <div className="reportgrid">{[['Workspaces',summary.workspaces],['User accounts',summary.users],['Setup in progress',summary.setup],...Object.entries(summary.status)].map(([label,value])=><article key={label} className="card"><small>{label}</small><h1>{value}</h1></article>)}</div>
   <section className="card"><h2>Trial conversion</h2><p>{summary.converted} of {summary.trials} timed trials converted to a plan{summary.trials?' · '+Math.round(100*summary.converted/summary.trials)+'%':''}</p><small>Excludes pre-existing workspaces without a trial deadline.</small></section>
   {d.role!=='Support' && <section className="card"><h2>Recurring subscription value</h2>
     {!summary.revenue.length && <p>No current contracts.</p>}
     {summary.revenue.map(x=><p key={x.currency}>{x.currency} · Monthly {(x.annualMinor/1200).toFixed(2)} · Annual {(x.annualMinor/100).toFixed(2)} · {x.contracts} contracts · {x.ending} ending</p>)}
     <small>Annualised current terms, including scheduled cancellations until expiry. Excludes setup fees and suspended accounts. Payments are not tracked.</small></section>}
   {finance && <section className="card"><h2>Plan distribution</h2>{!d.tiers.length && <p>No tiers configured.</p>}{d.tiers.map(t=><p key={t.id}>{t.name} · {d.workspaces.filter(w=>['Active','Ending'].includes(w.state) && w.history[0]?.snapshot.tier.id===t.id).length} current</p>)}</section>}
 </>}
 {['Users','Workspaces','Trials','Subscriptions','Audit log'].includes(view) && <input aria-label="Search" placeholder={'Search '+view.toLowerCase()} value={q} onChange={e=>search(e.target.value)}/>}
 {['Workspaces','Trials','Subscriptions'].includes(view) && (filtered.length?filtered.map(directory):<Empty>No matching workspaces.</Empty>)}
 {view==='Demo requests' && <DemoInbox key={d.logs[0]?.id} api={api}/>}
 {view==='Users' && d.users.filter(u=>find(u.email,u.name,u.id,u.platformRole)).map(u=><details className="card" key={u.id+u.disabledAt+u.platformRole}>
    <summary>{u.name} · {u.email} · {u.protected?'Administrator':u.platformRole||'Customer'} {u.disabledAt?'· Suspended':''}</summary>
    <p>{u.emailVerifiedAt?'Verified':u.legacyAccess?'Existing account':'Verification pending'} · Registered {date(u.createdAt)}</p>
    <small>{u.id}</small>{u.seats.map(s=><p key={s.workspaceId}>{d.workspaces.find(w=>w.id===s.workspaceId)?.name} · {s.role}</p>)}
    {u.protected?<p>Protected administrator · Managed by server configuration</p>:<>
      <p>Changing access signs this user out of all sessions.</p>
      {form('role',<><Field label="Internal role" name="role" options={['None','Support','Analyst','Finance']} value={u.platformRole||'None'}/>{reason}</>,{id:u.id},'Set internal role')}
      {form('user',reason,{id:u.id,disable:!u.disabledAt},u.disabledAt?'Restore sign-in':'Suspend sign-in')}
    </>}
 </details>)}
 {view === 'Plans & prices' && <><details className="card"><summary>New tier</summary>{tier()}</details>{d.tiers.map(t => <details key={JSON.stringify(t)} className="card"><summary>{t.name} · {t.status}</summary>{t.status !== 'Archived' && tier(t)}<h2>Preview · all versions</h2>{card(t)}{t.prices.map(p => <div key={p.id}><p>{amounts(p)} · {p.start.slice(0, 10)} · {p.status}</p>{p.status !== 'Archived' && form('price', status(p.status), {
                id: p.id
              }, 'Update status')}</div>)}
 {t.status !== 'Archived' && form('price', <><Field label="Currency" name="currency" options={['INR', 'GBP', 'USD', 'EUR', 'AED']} /><Field name="interval" label="Interval" options={['Monthly', 'Annual']} /><Field name="amount" label="Price" required /><Field name="setup" label="Setup fee" value="0" /><Field name="start" label="Effective from UTC" type="date" required /><Field name="end" label="End UTC" type="date" />{status()}</>, {
              tierId: t.id
            }, 'Add price version')}</details>)}</>}
 {view === 'Audit log' && <section className="card">{d.logs.filter(a=>find(a.actor,a.target,a.action,a.createdAt)).map(a => <details key={a.id}><summary>{a.createdAt} · {a.actor} · {a.action} · {a.target}</summary><p style={{
              overflowWrap: 'anywhere'
            }}>{JSON.stringify(a.changes)}</p></details>)}</section>}
 {view==='Usage' && <React.Suspense fallback={<p>Loading AI controls…</p>}><AiUsage {...{api,load,root}} data={d.ai} meters={d.meters}/></React.Suspense>}</>}</main></div>;
}

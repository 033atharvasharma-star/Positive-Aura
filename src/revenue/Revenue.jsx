const Payments=React.lazy(()=>import('./Integrations').then(m=>({default:m.Payments})))
const Catalogue=React.lazy(()=>import('./Catalogue'))
const Integrations=React.lazy(()=>import('./Integrations'))
import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../auth';
import { req } from '../api';
import { seed, simulate } from './demo';
import { day, shift, report, group, stages, outcomes, localTime, utc, minor, parseCSV, sources } from './metrics.mjs';
import { I, Btn, Field, Avatar, Empty, Badge, Chart } from './UI';
import Admin from './Admin';
import './desk.css';
import {PublicLinks,BusinessPage} from './BusinessPage'
const Team=React.lazy(()=>import('./Team'))
const Invitations=React.lazy(()=>import('./Team').then(m=>({default:m.Invitations})))
import { Setup, Expired } from './Activation'
const nav = {
  overview: 'Overview',
  revenue: 'Revenue dashboard',
  enquiries: 'Enquiries',
  follow: 'Follow-ups',
  customers: 'Customers',
  appointments: 'Appointments',
  assistant: 'AI assistant',
  reports: 'Reports',
  team:'Team',
  catalogue:'Services & catalogue',
  integrations:'Website integrations',
  settings: 'Settings'
};
const fields = {
  name: 'Business name',
  category: 'Category',
  city: 'Location',
  country: 'Country',
  zone: 'Time zone',
  currency: 'Currency',
  contact: 'Business contact',
  website: 'Website',
  social: 'Social links',
  logo: 'Logo URL',
  voice: 'Communication style',
  description: 'Business & clientele',
  hours: 'Opening hours',
  services: 'Services · one per line, name | price or range',
  faq: 'FAQs & policies'
};
const api = (path, body) => req('/api/desk' + path, body ? {
  method: 'POST',
  body
} : {}).then(r => {
  if (!Object.keys(r).length) throw Error('The API did not return data.');
  return r;
});
const formData = e => {
  e.preventDefault();
  return Object.fromEntries(new FormData(e.currentTarget));
};
function Profile({
  profile = {},
  save,
  busy
}) {
  return <form className="gridform" onSubmit={e => save(formData(e))}>{Object.entries(fields).filter(([name])=>name!=='services'||!profile.catalogueMode).map(([k, label]) => <Field key={k} label={label} required={['name', 'zone', 'currency', 'services'].includes(k)} name={k} value={profile[k] || {
      zone: 'Asia/Kolkata',
      currency: 'INR',
      country: 'India'
    }[k]} options={k === 'currency' ? ['INR', 'GBP', 'AED', 'USD', 'EUR'] : k === 'zone' ? Intl.supportedValuesOf('timeZone').concat(['Asia/Kolkata', 'UTC']).filter((v, i, a) => a.indexOf(v) === i) : null} long={['description', 'services', 'faq'].includes(k)} />)}<Btn type="submit" primary disabled={busy}>Save workspace</Btn></form>;
}
function Contact({
  c = {}
}) {
  return <><Field label="Customer name" name="name" value={c.name} required /><Field label="Phone or email required · Phone" name="phone" value={c.phone} type="tel" /><Field label="Email" type="email" name="email" value={c.email} /><Field label="Preferred channel" name="preference" value={c.preference} options={['Unspecified', 'Phone', 'Email', 'WhatsApp', 'Do not contact']} /><Field label="Contact consent" name="consent" options={['Unknown', 'Granted', 'Declined']} value={c.consent} /></>;
}
function validateContact(x) {
  if (!x.email && !x.phone) throw Error('Add a phone number or an email.');
  if (x.phone && !/^\+?[\d ()-]{7,22}$/.test(x.phone)) throw Error('Check the phone number.');
}
function Capture({
  id
}) {
  const [data, set] = useState(),
    [msg, error] = useState(''),
    [busy, wait] = useState(false);
  useEffect(() => {
    api('/form/' + id).then(set).catch(e => error(e.message));
  }, [id]);
  return <main className="rd solo"><section><h1>{data?.name || 'Enquire'}</h1>{msg && <p role="alert">{msg}</p>}{data?.services && <form className="gridform" onSubmit={async e => {
        const x = formData(e);
        try {
          validateContact(x);
          wait(true);
          await api('/form/' + id, x);
          set({
            name: data.name
          });
          error('Thank you. Your enquiry has been received.');
        } catch (e) {
          error(e.message);
        } finally {
          wait(false);
        }
      }}>
 <Contact /><Field name="service" label="Interested in" options={data.services} /><Field name="message" label="Message" long required /><input name="company" hidden tabIndex={-1} autoComplete="off" /><Btn type="submit" primary disabled={busy}>Submit enquiry</Btn></form>}</section></main>;
}
export default function Revenue({
  demo,
  admin,
  prices,
  capture,
  logo
}) {
  const {
      pathname
    } = useLocation(),
    navigate = useNavigate(),
    {
      user,
      signOut
    } = useAuth();
  const page = pathname.split('/')[2] || 'overview';
  if (admin || prices) return <Admin api={api} prices={prices} />;
  if (capture) return <Capture id={page} key={page} />;
  return <Desk key={demo ? 'demo' : user.id} {...{
    demo,
    user,
    signOut,
    navigate,
    logo
  }} page={Object.hasOwn(nav, page) ? page : 'overview'} />;
}
const cache = 'aura6.sample.v3';
function Desk({
  demo,
  user,
  signOut,
  navigate,
  logo,
  page
}) {
  const [data, set] = useState(() => demo ? JSON.parse(localStorage.getItem(cache) || 'null') || seed() : null);
  const [received,incoming]=useState([])
  const [person,assignFilter]=useState('')
  const [spaces, list] = useState([]),
    [initial, start] = useState(false),
    [error, fail] = useState(''),
    [busy, wait] = useState(false),
    [notice, say] = useState('');
  const [modal, open] = useState(null),
    [menu, toggle] = useState(false),
    [q, search] = useState(''),
    [filter, pick] = useState('All'),
    [range, period] = useState('7'),
    [custom, dates] = useState([]),
    [metric, choose] = useState('value'),
    [clock, tick] = useState(Date.now());
  const [draft, write] = useState(null),
    [csv, rows] = useState(null);
  const requestNumber = React.useRef(0);
  const [activation, activate] = useState(null)
  function show(kind, leadId, item) {
    requestNumber.current++;
    open(kind ? {
      kind,
      leadId,
      item
    } : null);
    fail('');
    write(null);
    rows(null);
  }
  function go(p, f = 'All') {
    show(null);
    toggle(false);
    search('');
    assignFilter('');
    pick(f);
    navigate((demo ? '/demo/' : '/desk/') + p);
  }
  async function load(id) {
    activate(null)
    incoming([])
    assignFilter('')
    set(null);
    fail('');
    start(false);
    try {
      const {
        spaces,invitations=[]
      } = await api('/spaces');
      list(spaces);
      incoming(invitations)
      const current = spaces.find(s=>s.id===id) || spaces.find(s=>!s.expired && ['Active','Trial'].includes(s.status)) || spaces[0]
      if (current?.expired) return activate(current)
      if (current?.setupStep) return activate(await api('/'+current.id+'/setup'))
      const chosen = current?.id;
      if (chosen) set(await api('/' + chosen));else start(true);
    } catch (e) {
      fail(e.message);
    }
  }
  useEffect(() => {
    if (!demo) load();
    const timer = setInterval(() => tick(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    const key = e => {
      if (e.key === 'Escape') {
        show(null);
        toggle(false);
      }
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);
  useEffect(() => {
    if (notice) {
      const t = setTimeout(() => say(''), 3200);
      return () => clearTimeout(t);
    }
  }, [notice]);
  async function save(action, p) {
    if (busy) return;
    wait(true);
    fail('');
    try {
      if (action === 'erase' && !confirm('Permanently delete this customer and their enquiries, appointments, notes and saved drafts?')) return;
      const updated = demo ? simulate(data, action, p) : await api('/' + data.id + '/' + action, p);
      if (demo) localStorage.setItem(cache, JSON.stringify(updated));
      set(updated);
      show(null);
      say(action === 'import' ? p.rows.length + ' enquiries imported' : action==='invite'?'Invitation created · No email sent':'Changes saved');
      return true
    } catch (e) {
      fail(e.message);
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    if (data?.accessUntil && clock >= Date.parse(data.accessUntil)) load(data.id)
  },[clock,data?.accessUntil])
  if(received.length) return <React.Suspense fallback={<p role="status">Loading invitations…</p>}><Invitations items={received} {...{api,load,signOut}} skip={()=>incoming([])}/></React.Suspense>
  if (activation?.expired) return <Expired {...{api,signOut,spaces,load}} space={activation}/>
  if (initial || activation) return <Setup {...{api,signOut,load}} initial={activation}/>
  if (!data) return <main className="rd solo"><section><h1>Revenue Desk</h1>{error && <p role="alert">{error}</p>}{error ? <Btn onClick={() => load()}>Try again</Btn> : 'Opening your workspace…'}<Link to="/demo">View sample workspace</Link></section></main>;
  const {
    profile,
    leads,
    tasks,
    customers,
    members,
    bookings,
    events,
    role
  } = data;
  const staff = role === 'Staff',
    manager = role === 'Manager',
    zone = profile.zone,
    today = day(clock, zone);
  const [from, to] = range === 'custom' ? custom : [shift(today, 1 - Number(range)), today];
  const r = report(data, from, to, clock),
    profileName = demo ? 'Aisha Sharma' : user.name;
  const money = n => (n / 100).toLocaleString(profile.currency === 'INR' ? 'en-IN' : 'en-GB', {
    style: 'currency',
    currency: profile.currency,
    minimumFractionDigits: n % 100 ? 2 : 0
  });
  const date = (d, time = false) => new Date(d).toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    ...(time ? {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    } : {}),
    timeZone: zone
  });
  const peopleById = new Map(customers.map(c => [c.id, c])),
    leadsById = new Map(leads.map(l => [l.id, l]));
  const customer = l => peopleById.get(l?.customerId) || {},
    lead = id => leadsById.get(id),
    owner = id => members.find(m => m.id === id)?.name || (id ? ((data.former||[]).find(m=>m?.id===id)?.name||'Former member')+' (former)' : 'Unassigned');
  const l = lead(modal?.leadId),
    c = customer(l),
    item = modal?.item || {},
    kind = modal?.kind;
  const matches = l => [customer(l).name, customer(l).phone, customer(l).email, l.service, l.source, l.message, owner(l.assignee)].join(' ').toLowerCase().includes(q.trim().toLowerCase());
  const options = profile.services.split('\n').map(v => v.split('|')[0].trim()).filter(Boolean);
  const actions = <div className="actions">{['overview', 'revenue', 'reports'].includes(page) && <><div className="range"><I n="appointments" size={16} /><select aria-label="Report dates" value={range} onChange={e => {
          dates([shift(today, -6), today]);
          period(e.target.value);
        }}><option value="1">Today</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="custom">Custom range</option></select><I n="down" size={14} /></div></>}
 {page === 'enquiries' && !staff && <Btn onClick={() => show('Import CSV')}>Import CSV</Btn>}
 {!staff && page!=='team' && <Btn icon="plus" primary onClick={() => show('New enquiry')}>New enquiry</Btn>}</div>;
  function table(entries, compact = false) {
    return entries.length ? <div className="scroll"><table><thead><tr>{['Customer', 'Service', 'Source', 'Status', 'Assigned to', compact ? 'Received' : 'Estimate', ''].map(t => <th key={t}>{t}</th>)}</tr></thead><tbody>{entries.map(x => <tr key={x.id} onClick={() => show('Enquiry', x.id)}><td><button><Avatar name={customer(x).name} />{customer(x).name}</button></td><td>{x.service}</td><td><span className={'source ' + x.source}><I n={x.source} size={16} />{x.source}</span></td><td><Badge v={x.stage} /></td><td>{owner(x.assignee)}</td><td>{compact ? date(x.createdAt, true) : money(x.value)}</td><td><I n="next" size={14} /></td></tr>)}</tbody></table></div> : <Empty />;
  }
  function taskList(arr, short = false) {
    return arr.length ? arr.map(t => {
      const a = lead(t.leadId);
      return <button className="line" key={t.id} onClick={() => show('Follow-up', a.id, t)}><Avatar name={customer(a).name} /><span className="grow"><strong>{customer(a).name}</strong><small>{short ? a.service : t.note + ' · ' + a.service + ' · ' + owner(t.assignee)}</small></span><span className={day(t.at, zone) < today && !t.doneAt ? 'red' : 'muted'}>{short ? day(t.at, zone) < today ? 'Overdue' : date(t.at, true).split(', ').pop() : date(t.at, true)}</span>{!short && <I n="next" />}</button>;
    }) : <Empty>No follow-ups here.</Empty>;
  }
  const heading = (name, p) => <div className="sectionhead"><h2>{name}</h2>{p && <button className="gold" onClick={() => go(p)}>View all <I n="arrow" size={15} /></button>}</div>;
  const kpis = [['Booking value', money(r.amount), 'value', 'value', '#e8c17b', r.recorded.length + ' confirmed or completed'], ['Total enquiries', r.leads.length, 'enquiries', 'count', '#86bffa', r.leads.filter(l => l.stage === 'New').length + ' new enquiries'], ['Appointments', r.appointments.length, 'appointments', 'visits', '#7ad1ae', r.appointments.filter(b => b.status === 'Completed').length + ' completed'], ['Conversion rate', r.rate + '%', 'rate', 'rate', '#b19dec', r.converted + ' of ' + r.leads.length + ' booked']];
  const trend = r.points.map(x => x[metric]),
    axis = i => new Date(r.points[i].day).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'short',
      timeZone: 'UTC'
    }),
    fmt = n => metric === 'value' ? money(n) : metric === 'rate' ? n + '%' : String(n);
  const overview = <>
 <div className="kpis">{kpis.map(([label, value, icon, key, color, note]) => <button key={key} className="card kpi" style={{
        '--tone': color
      }} onClick={() => choose(key)}><span><i><I n={icon} /></i>{label}</span><b>{value}</b><small>{note}</small><Chart small values={r.points.map(x => x[key])} color={color} /></button>)}</div>
 <div className="split"><section className="card graph"><div className="sectionhead"><h2>Revenue trends</h2><select aria-label="Chart measure" value={metric} onChange={e => choose(e.target.value)}><option value="value">Booking value</option><option value="count">Enquiries</option><option value="visits">Appointments</option><option value="rate">Conversion rate</option></select></div>
 <div className="chart"><div className="axis">{[4, 3, 2, 1, 0].map(n => <div key={n}><small>{fmt(Math.round(Math.max(...trend) * n / 4))}</small><hr /></div>)}</div><Chart values={trend} label={axis} format={fmt} /><div className="dates">{r.points.map((p, i) => i % Math.ceil(trend.length / 7) === 0 && <small key={i}>{axis(i)}</small>)}</div></div></section>
 <section className="card due">{heading('Follow-ups', 'follow')}<div className="counts"><button onClick={() => go('follow', 'Overdue')}><b>{r.late.length}</b> Overdue</button><button onClick={() => go('follow', 'Today')}><b>{r.due.length}</b> Due today</button></div>{taskList([...r.late, ...r.due].slice(0, 3), true)}</section></div></>;
  const breakdown = (label, counts) => <section className="card" key={label}>{heading(label)}{Object.keys(counts).length ? Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([k, v]) => <div className="line" key={k}><span className="grow">{k}</span><strong>{v}</strong></div>) : <Empty />}</section>;
  const reports = <><p>Booking value includes confirmed and completed visits by appointment date. Conversion counts distinct enquiries received in the period with a confirmed or completed visit. Follow-ups on the overview use today in {zone}. Values exclude invoices and payments.</p>
 <div className="reportgrid">{breakdown('Pipeline', {
        ...group(r.leads, 'stage'),
        'Open estimate': money(r.potential),
        'Recorded bookings': money(r.amount),
        'Booking conversion': r.rate + '%'
      })}{breakdown('Enquiry sources', group(r.leads, 'source'))}{breakdown('Service interest', group(r.leads, 'service'))}{breakdown('Appointment outcomes', group(r.appointments, 'status'))}{breakdown('Follow-ups', {
        Created: r.created.length,
        Completed: r.done.length,
        'Overdue now': r.late.length,
        'Due today': r.due.length
      })}{breakdown('Lost reasons', group(r.leads.filter(l => l.stage === 'Lost'), 'reason'))}{breakdown('Enquiries by owner', group(r.leads.map(l => ({
        name: owner(l.assignee)
      })), 'name'))}{breakdown('Completed follow-ups', group(r.done.map(t => ({
        name: owner(t.assignee)
      })), 'name'))}{breakdown('Booking value by employee', Object.fromEntries([...members,...(data.former||[])].map(m => [owner(m.id), money(r.recorded.filter(x => x.assignee === m.id).reduce((n, x) => n + x.value, 0))])))}</div></>;
  const tabs = items => <div className="tabs">{['All', ...items].map(v => <button key={v} className={filter === v ? 'on' : ''} onClick={() => pick(v)}>{v}</button>)}</div>;
  const searchBox = <div className="search"><I n="search" /><input placeholder="Search records…" aria-label="Search records" value={q} onChange={e => search(e.target.value)} /></div>;
  const settings = <>{!demo && role === 'Owner' && <section className="card"><h2>Website connections</h2><p><Link to="/desk/integrations">Embed a widget or manage website API →</Link></p><Link to="/desk/catalogue">Edit services &amp; catalogue →</Link></section>}{!demo && data.page && <><PublicLinks data={data}/>{role === 'Owner' && <BusinessPage key={data.id} {...{data,save,busy}}/>}</>}{data.subscription && <section className="card"><h2>Subscription · {data.subscription.state}</h2><p>{data.subscription.name || (data.trialEndsAt ? "7-day trial" : "Existing workspace")} {data.subscription.currency && [data.subscription.currency,(data.subscription.amount/100).toFixed(2),data.subscription.interval].join(" · ")}</p>{data.subscription.end && <p>Access through {new Date(data.subscription.end).toLocaleString()}</p>}<p>{data.members.length} / {data.plan.limits.seats} seats · {data.plan.limits.enquiries} enquiries and {data.plan.limits.ai} AI requests per month</p><Link to="/pricing">View plans</Link></section>}<section className="card">{heading('Business profile')}{role === 'Owner' ? <Profile profile={{...profile,catalogueMode:!!data.catalogue?.revision}} busy={busy} save={x => x.currency !== profile.currency && leads.length ? fail('Changing currency would relabel existing amounts.') : save('profile', x)} /> : <p>{profile.name} · {profile.zone} · {profile.currency}</p>}</section>
 <section className="card">{heading('Team','team')}<p>{members.length} members · Open Team to view permissions and workload.</p></section>
 <section className="card">{heading('Workspace tools')}{!demo && data.plan && <p>Monthly allowances · {data.plan.limits.enquiries} enquiries · {data.plan.limits.ai} AI requests · {data.plan.limits.seats} seats</p>}<div className="actions">
 {demo ? <Btn onClick={() => {
          if (confirm('Reset the sample records?')) {
            localStorage.removeItem(cache);
            set(seed());
            say('Sample restored');
          }
        }}>Reset sample</Btn> : !staff && <Link to={'/enquire/' + data.id}>Public enquiry form</Link>}
 {!staff && <Btn onClick={async () => {
          try {
            const file = demo ? data : await api('/' + data.id + '/export', {});
            const a = document.createElement('a');
            a.href = URL.createObjectURL(new Blob([JSON.stringify(file, null, 2)], {
              type: 'application/json'
            }));
            a.download = 'revenue-desk.json';
            a.click();
            setTimeout(() => URL.revokeObjectURL(a.href), 1000);
          } catch (e) {
            fail(e.message);
          }
        }}>Export JSON</Btn>}<Link to="/brand">Brand Brain</Link><Link to="/pricing">Pricing</Link></div></section></>;
  const pages = {
    overview: () => <>{!demo && <PublicLinks data={data} edit={role==='Owner'?()=>go('settings'):null}/>}{overview}<section className="card">{heading('Recent enquiries', 'enquiries')}{table(r.leads.slice(0, 6), true)}</section></>,
    revenue: () => <>{overview}{reports}</>,
    reports: () => reports,
    enquiries: () => <section className="card"><div className="actions">{searchBox}{!staff&&<select style={{width:'auto',maxWidth:'100%'}} aria-label="Filter by teammate" value={person} onChange={e=>assignFilter(e.target.value)}><option value="">Everyone</option><option value="none">Unassigned · open</option>{members.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select>}</div>{tabs(stages)}{table(leads.filter(x => (!person||(person==='none'?!x.assignee&&!['Lost','Completed'].includes(x.stage):x.assignee===person)) && matches(x) && (filter === 'All' || filter === x.stage)))}</section>,
    follow: () => <section className="card">{searchBox}{tabs(['Overdue', 'Today', 'Upcoming', 'Completed'])}{taskList(({
        Today: r.due,
        Overdue: r.late,
        Upcoming: r.upcoming,
        Completed: tasks.filter(t => t.doneAt)
      }[filter] || r.pending).filter(t => matches(lead(t.leadId))))}</section>,
    appointments: () => <section className="card">{data.payments&&<React.Suspense fallback={null}><Payments key={data.id} {...{data,api}}/></React.Suspense>}{searchBox}{tabs(outcomes)}{bookings.filter(b => matches(lead(b.leadId)) && (filter === 'All' || b.status === filter)).map(b => <button className="line" key={b.id} onClick={() => show('Appointment', b.leadId, b)}><span className="grow"><strong>{customer(lead(b.leadId)).name}</strong><small>{b.service} · {date(b.at, true)} · {owner(b.assignee)}</small></span>{money(b.value)}<Badge v={b.status} /><I n="next" /></button>)}{!bookings.some(b => matches(lead(b.leadId)) && (filter === 'All' || b.status === filter)) && <Empty>Record an appointment from an enquiry.</Empty>}</section>,
    customers: () => <section className="card">{searchBox}{customers.filter(c => leads.some(l => l.customerId === c.id && matches(l))).map(c => <button key={c.id} className="line" onClick={() => show('Customer', leads.find(l => l.customerId === c.id).id)}><Avatar name={c.name} /><span className="grow"><strong>{c.name}</strong><small>{c.phone || c.email}</small></span>{leads.filter(l => l.customerId === c.id).length} enquiries<I n="next" /></button>)}{!leads.some(matches) && <Empty />}</section>,
    assistant: () => <section className="card">{!demo&&data.aiUsage&&<><h2>AI Sales Assistant</h2><p>{data.aiUsage.status} · {data.aiUsage.used} / {data.aiUsage.limit} requests used</p>{data.aiUsage.warning&&<p role="status">Approaching your AI allowance.</p>}<Btn onClick={()=>load(data.id)}>Refresh allowance</Btn></>}{heading('Choose an enquiry')}<p>{demo ? 'Sample drafts use local templates. ' : ''}Review every draft before approval. Nothing is sent.</p>{searchBox}{leads.filter(matches).map(l => <button className="line" key={l.id} onClick={() => show('AI assistant', l.id)}><I n="assistant" /><span className="grow">{customer(l).name}<small>{l.service} · {l.message}</small></span><Badge v={l.stage} /></button>)}{!leads.some(matches) && <Empty />}</section>,
    team:()=> <React.Suspense fallback={<p role="status">Loading team…</p>}><Team {...{data,save,busy,demo}} report={r} refresh={()=>load(data.id)} inspect={id=>{go('enquiries');assignFilter(id)}}/></React.Suspense>,
    catalogue:()=> <React.Suspense fallback="Loading catalogue…"><Catalogue {...{data,api,save,busy}}/></React.Suspense>,
    integrations:()=> <React.Suspense fallback="Loading integrations…"><Integrations key={data.id} {...{data,api,demo}}/></React.Suspense>,
    settings: () => settings
  };
  async function generate() {
    wait(true);
    fail('');
    const token = requestNumber.current;
    try {
      const output = demo ? {
        summary: l.message,
        intent: 'Service enquiry',
        next: 'Ask about preferred dates and confirm details with the team.',
        reply: 'Hi ' + c.name.split(' ')[0] + ', thank you for contacting ' + profile.name + ' about ' + l.service.toLowerCase() + '. ' + (draft ? 'Is there a time that works well for a quick consultation?' : 'Which dates would work for you? We’ll check with the team before confirming.')
      } : await api('/' + data.id + '/assist', {
        leadId: l.id
      });
      if (requestNumber.current === token) write(output);
    } catch (e) {
      if (requestNumber.current === token) fail(e.message);
    } finally {
      if(!demo) api('/'+data.id+'/ai-usage').then(aiUsage=>set(prev=>prev?.id===data.id?{...prev,aiUsage}:prev)).catch(()=>{})
      wait(false);
    }
  }
  const assignee = <Field name="assignee" label="Assigned to" value={item.assignee || l?.assignee || ''} options={[{
    id: '',
    name: 'Unassigned'
  }, ...members.filter(m=>!m.disabled)]} disabled={staff} />;
  const service = <><Field label="Service" name="service" value={item.service || l?.service} list="services" required /><datalist id="services">{options.map(v => <option key={v}>{v}</option>)}</datalist></>;
  const amount = <Field label={(kind === 'Appointment' ? 'Booking value' : 'Estimated value') + ' · ' + profile.currency} name="value" type="number" min="0" max="9999999.99" step=".01" value={(item.value ?? l?.value ?? 0) / 100} required />;
  const submit = (action, body) => <form className="gridform" key={kind} onSubmit={e => {
    try {
      const x = formData(e);
      if (['create', 'customer'].includes(action)) validateContact(x);
      if ('value' in x) x.value = minor(x.value);
      if ('at' in x) x.at = utc(x.at, zone);
      if (staff) x.assignee = l.assignee;
      if ((x.stage === 'Lost' || ['Cancelled', 'No-show'].includes(x.status)) && !x.reason.trim()) throw Error('Add a reason for this outcome.');
      save(action, {
        ...x,
        id: item.id,
        leadId: l?.id
      });
    } catch (e) {
      fail(e.message);
    }
  }}>{body}<Btn primary type="submit" disabled={busy}>Save {kind.toLowerCase().replace('new ', '').replace('edit ', '')}</Btn></form>;
  function drawer() {
    if (kind === 'Search') return <>{searchBox}{leads.filter(matches).slice(0, 25).map(l => <button className="line" key={l.id} onClick={() => show('Enquiry', l.id)}>{customer(l).name}<span className="grow">{l.service}</span><Badge v={l.stage} /></button>)}{!leads.some(matches) && <Empty />}</>;
    if (kind === 'Workspace') return <div className="stack"><strong>{profile.name} · {role}</strong>{demo ? <><p>Fictional records saved in this browser. Use sample details only.</p><Link to="/signup?next=/desk">Create workspace</Link><Link to="/desk">Sign in</Link></> : <>{spaces.map(s => <Btn key={s.id} onClick={() => {
          if(page==='integrations' && new URLSearchParams(location.search).has('client_id'))show(null)
          else go('overview');
          load(s.id);
        }}>{s.name}</Btn>)}<Btn onClick={async () => {
          await signOut();
          navigate('/');
        }}>Sign out</Btn></>}<Link to="/brand">Brand Brain</Link><Link to="/pricing">Pricing</Link></div>;
    if (kind === 'Import CSV') return <div className="stack"><p>Use the header below with up to 100 rows. Include phone or email, a service and a supported source. Amounts use {profile.currency}.</p><code>name,phone,email,service,source,message,value</code><small>{sources.join(' · ')}</small><input type="file" accept=".csv" onChange={async e => {
        rows(null);
        fail('');
        try {
          const file = e.target.files[0];
          if (file.size > 65000) throw Error('Use a file under 65 KB.');
          rows(parseCSV(await file.text()));
        } catch (e) {
          fail(e.message);
        }
      }} />{csv && <><p>{csv.length} rows · First customer: {csv[0].name}</p><Btn primary disabled={busy} onClick={() => save('import', {
          rows: csv
        })}>Import {csv.length} enquiries</Btn></>}</div>;
    if (kind === 'New enquiry' || kind === 'Edit enquiry') return submit(l ? 'edit' : 'create', <>{!l && <Contact />}{service}{amount}<Field name="source" label="Source" options={sources} value={l?.source} />{assignee}{l && <><Field name="stage" label="Stage" value={l.stage} options={stages.filter(x => !['Booked', 'Completed'].includes(x) || x === l.stage)} /><Field name="reason" label="Loss reason" value={l.reason} /></>}<Field long label="Customer message" name="message" value={l?.message} /></>);
    if (kind === 'Edit contact') return submit('customer', <Contact c={c} />);
    if (kind === 'Follow-up' || kind === 'Appointment') return <><button className="gold" onClick={() => show('Enquiry', l.id)}>{c.name} · {l.service} <I n="next" /></button>{submit(kind === 'Follow-up' ? 'task' : 'booking', <><Field label={'Date & time · ' + zone} name="at" type="datetime-local" value={localTime(item.at || Date.now() + 3600000, zone)} required />{assignee}{kind === 'Appointment' ? <>{service}{amount}<Field label="Outcome" name="status" options={outcomes} value={item.status || 'Confirmed'} /><Field name="reason" label="Cancellation / no-show reason" value={item.reason} /></> : <Field long name="note" label="Next action" required value={item.note} />}</>)}{kind === 'Follow-up' && item.id && !item.doneAt && <Btn icon="check" disabled={busy} onClick={() => save('task', {
        ...item,
        doneAt: new Date().toISOString()
      })}>Mark complete</Btn>}</>;
    if(kind==='AI assistant'&&!demo&&!draft&&data.aiUsage?.status!=='Ready')return <Empty>{data.aiUsage?.status} You can still manage this enquiry manually.</Empty>
    if (kind === 'AI assistant' && !demo && !data.plan?.features.ai) return <Empty>AI is unavailable on this plan. You can still save a note from the enquiry.</Empty>;
    if (kind === 'AI assistant') return <div className="stack"><h2>{c.name} · {l.service}</h2><p>{l.message}</p><small>{demo ? 'Sample draft · local template' : 'OpenAI receives the enquiry, selected business details and recent staff notes. Review the draft before approval'} · No automatic sending</small><Btn icon="assistant" disabled={busy} onClick={generate}>{busy ? 'Working…' : draft ? 'Regenerate' : 'Draft reply'}</Btn>{draft && <><strong>{draft.intent}</strong><p>{draft.summary}</p><p>{draft.next}</p><label>Review draft<textarea rows="6" value={draft.reply} onChange={e => write({
            ...draft,
            reply: e.target.value
          })} /></label><div className="actions">{[false, true].map(ok => <Btn key={String(ok)} primary={ok} disabled={busy || !draft.reply.trim() || ok && (c.consent === 'Declined' || c.preference === 'Do not contact')} onClick={() => save('draft', {
            text: draft.reply,
            approved: ok,
            leadId: l.id
          })}>{ok ? 'Approve & save' : 'Save draft'}</Btn>)}<Btn onClick={() => save('flag', {
            leadId: l.id,
            text: 'Inaccurate draft reported'
          })}>Flag draft</Btn></div></>}</div>;
    const related = kind === 'Customer' ? leads.filter(a => a.customerId === c.id) : [l],
      includes = x => related.some(a => a.id === x.leadId);
    return <div className="stack"><button className="line" onClick={() => show('Customer', l.id)}><Avatar name={c.name} /><span className="grow"><h2>{c.name}</h2><small>{[c.phone, c.email].filter(Boolean).join(' · ')}</small></span><I n="next" /></button>
 {kind === 'Customer' ? <><p>{c.preference} · Consent {c.consent}</p><Btn onClick={() => show('Edit contact', l.id)}>Edit contact</Btn>{role === 'Owner' && <Btn disabled={busy} onClick={() => save('erase', {
          leadId: l.id
        })}>Delete customer</Btn>}<h2>Enquiries</h2>{related.map(x => <button className="line" key={x.id} onClick={() => show('Enquiry', x.id)}>{x.service}<small>{date(x.createdAt)}</small><Badge v={x.stage} /></button>)}<strong>Booking value · {money(bookings.filter(b => includes(b) && ['Completed', 'Confirmed'].includes(b.status)).reduce((n, b) => n + b.value, 0))}</strong></> : <>
 <div className="line"><Badge v={l.stage} />{l.service} · {l.source}</div><p>{l.message}</p><small>{owner(l.assignee)} · {money(l.value)} estimated · {date(l.createdAt, true)}</small>
 <div className="actions"><Btn onClick={() => show('Edit enquiry', l.id)}>Edit & assign</Btn><Btn onClick={() => show('Follow-up', l.id)}>Follow-up</Btn><Btn onClick={() => show('Appointment', l.id)}>Appointment</Btn><Btn primary icon="assistant" onClick={() => show('AI assistant', l.id)}>Draft reply</Btn></div>
 <form onSubmit={e => save('note', {
          ...formData(e),
          leadId: l.id
        })}><Field long label="Staff note" name="text" required /><Btn type="submit">Save note</Btn></form></>}
 <h2>Next actions & visits</h2>{taskList(r.pending.filter(includes))}{bookings.filter(includes).map(b => <button className="line" key={b.id} onClick={() => show('Appointment', b.leadId, b)}>{date(b.at, true)} · {money(b.value)}<Badge v={b.status} /></button>)}
 <h2>Activity</h2>{events.filter(includes).map(e => <div key={e.id}><small>{date(e.createdAt, true)} · {e.type}</small><p>{e.text}</p></div>)}</div>;
  }
  return <div className="rd">
 {menu && <button className="shade" aria-label="Hide menu" onClick={() => toggle(false)} />}
 <aside className={menu ? 'visible' : ''}><Link to="/" className="brand">{logo}</Link>
 <button className="space" onClick={() => show('Workspace')}><span className="monogram">{profile.name[0]}</span><span className="grow"><strong>{profile.name}</strong><small>{demo ? 'Sample workspace' : role}</small></span><I n="down" size={15} /></button>
 <nav>{Object.entries(nav).filter(([key])=>!['catalogue','integrations'].includes(key)||(!demo&&role==='Owner')).map(([key, label], i) => <React.Fragment key={key}>{[0, 2, 6, 8].includes(i) && <small>{{
              0: 'Workspace',
              2: 'Operations',
              6: 'Intelligence', 8:'Management'
            }[i]}</small>}<button className={page === key ? 'selected' : ''} onClick={() => go(key)}><I n={key} />{label}{key === 'follow' && r.late.length > 0 && <em>{r.late.length}</em>}</button></React.Fragment>)}</nav>
 <button className="identity" onClick={() => show('Workspace')}><Avatar name={profileName} /><span className="grow">{profileName}<small>{role}</small></span><I n="next" size={15} /></button></aside>
 <div className="workspace"><header><button className="hamb" aria-label="Open menu" onClick={() => toggle(true)}><I n="menu" /></button><div className="compactLogo">{logo}</div><strong>AI Revenue Desk</strong>{data.trialEndsAt && <Link className="demo" to="/pricing" title={new Date(data.trialEndsAt).toLocaleString()}>Trial · {Math.max(0,Math.ceil((Date.parse(data.trialEndsAt)-clock)/86400000))}d left</Link>}{demo && <span className="demo">Sample data</span>}<div className="grow" /><button aria-label="Search" onClick={() => {
          search('');
          show('Search');
        }}><I n="search" /></button><button className="bell" aria-label="Notifications" onClick={() => go('follow')}><I n="bell" />{r.late.length + r.due.length > 0 && <i />}</button>{demo ? <Link to="/desk">{user ? 'Open desk' : 'Sign in'} <I n="arrow" size={15} /></Link> : <button onClick={() => show('Workspace')}><Avatar name={profileName} /></button>}</header>
 <main><div className="title"><div><h1>{page === 'overview' ? 'Revenue overview' : nav[page]}</h1><small>{page === 'overview' ? new Date(clock).toLocaleDateString('en-GB', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric',
                timeZone: zone
              }) : profile.name + ' · ' + zone}</small></div>{actions}</div>
 {range === 'custom' && ['revenue', 'overview', 'reports'].includes(page) && <div className="actions"><input type="date" aria-label="Start" value={from} max={to} min={shift(to, -365)} onChange={e => {
            if (e.target.value && e.target.validity.valid) dates([e.target.value, to]);
          }} /><input type="date" aria-label="End" value={to} min={from} max={shift(from, 365)} onChange={e => {
            if (e.target.value && e.target.validity.valid) dates([from, e.target.value]);
          }} /></div>}
 {error && !modal && <p role="alert">{error}</p>}{pages[page]()}</main></div>
 {modal && <div className="overlay" onMouseDown={e => {
      if (e.target === e.currentTarget) show(null);
    }}><section className="drawer" role="dialog" aria-label={kind} aria-modal="true" key={kind}><div className="sectionhead"><h2>{kind}</h2><button aria-label="Close" onClick={() => show(null)}><I n="close" /></button></div>{error && <p role="alert">{error}</p>}{drawer()}</section></div>}
 {notice && <div role="status" className="toast">{notice}</div>}</div>;
}

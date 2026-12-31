import React,{useEffect,useState} from 'react'
import {Link} from 'react-router-dom'
import {useAuth} from '../auth'
import {req} from '../api'
import Pricing from './Pricing'
import './website.css'

export const publicPages={'/':'Home','/product':'Product','/how-it-works':'How it works','/industries':'Industries','/pricing':'Pricing','/book-demo':'Book a demo'}
const appOrigin=(import.meta.env.VITE_APP_ORIGIN||'').replace(/\/$/,'')
function AppLink({to,...props}){
  return appOrigin?<a href={appOrigin+to} {...props}/>:<Link to={to} {...props}/>
}
const workflows=[
 ['Capture the enquiry','Add a call, import a CSV or share your enquiry form. Repeat enquiries stay connected to one customer profile.','enquiries'],
 ['Give it an owner','Assign a teammate, review the customer’s history and set the next follow-up while the details are fresh.','follow'],
 ['Track the outcome','Record a booking, cancellation or missed visit. See which sources and services led to confirmed appointments.','reports']
]
const tools=[
 ['Enquiry inbox','Filter by stage and source. See the service requested, who owns the conversation and when to follow up.','enquiries'],
 ['Customer history','Open a customer profile to review past enquiries, notes, contact preferences and appointments.','customers'],
 ['Follow-up manager','See overdue tasks and today’s calls together. Reschedule a reminder or mark it complete.','follow'],
 ['AI sales assistant','On enabled plans, review suggested replies and next steps. Your team edits and approves each draft before sharing it.','assistant'],
 ['Appointment pipeline','Record requested dates, confirmed bookings, completed appointments and no-shows.','appointments'],
 ['Revenue intelligence','Compare recorded booking value by service, employee and source. Review conversion for a selected date range.','revenue']
]
const industries=[
 ['Salons & beauty studios','A colour consultation starts with a price question. Keep the estimate, stylist and next call together until the appointment is confirmed.','enquiries'],
 ['Bridal makeup teams','Record the event date in a note, log the package estimate and schedule a follow-up before the client chooses an artist.','follow'],
 ['Spas & wellness studios','Find a returning guest’s last booking, record the service they want and assign the next appointment request to reception.','customers']
]
const samples=[
 ['7 days','₹86,400','48','26','M0 119 C32 118 51 82 83 89 S138 112 166 78 S218 32 250 51 S299 87 333 52 S375 43 416 32 S466 1 500 10'],
 ['30 days','₹3,14,800','173','92','M0 124 L24 114 L45 118 L70 88 L93 95 L120 74 L147 93 L170 85 L196 65 L220 72 L252 41 L277 55 L300 39 L320 50 L350 32 L380 48 L402 43 L431 14 L452 22 L480 11 L500 10']
]
function Preview(){
  const [index,select]=useState(0)
  const [,value,total,booked,line]=samples[index]
  return <section className="mk-preview" aria-label="Illustrative sample dashboard">
    <div className="mk-row"><strong><i/> Maison Élan</strong><span>Sample data</span></div>
    <div className="mk-row"><b>Revenue overview</b><div className="mk-switch">{samples.map(([label],i)=><button key={label} aria-pressed={index===i} onClick={()=>select(i)}>{label}</button>)}</div></div>
    <div className="mk-numbers" aria-live="polite">{[['Booking value',value],['Enquiries',total],['Bookings',booked]].map(([k,v])=><div key={k}>{k}<strong>{v}</strong></div>)}</div>
    <svg viewBox="-5 -5 510 145" role="img" aria-label="Sample booking value trend"><defs><linearGradient id="mk-fill" x2="0" y2="1"><stop stopColor="#eab958" stopOpacity=".34"/><stop offset="1" stopColor="#eab958" stopOpacity="0"/></linearGradient></defs>
      {[10,50,90,130].map(y=><path key={y} d={'M0 '+y+'h500'} stroke="#ffffff1c" strokeDasharray="3 5"/>)}
      <path d={line+' V135 H0 Z'} fill="url(#mk-fill)"/><path d={line} stroke="#f5ce83" fill="none" strokeWidth="2.8"/><circle cx="500" cy="10" r="5" fill="#ffdf9d"/></svg>
    <div className="mk-row"><strong>Recent enquiries</strong><Link to="/demo/enquiries">View inbox ↗</Link></div>
    {[['AM','Ananya Mehta','Bridal makeup','Booked'],['RK','Riya Kapoor','Hair colour','Follow-up']].map(([initial,name,service,status])=><div className="mk-lead" key={name}><span>{initial}</span><strong>{name}</strong><small>{service}</small><em>{status}</em></div>)}
  </section>
}

function Cards({items}){
  return <div className="mk-cards">{items.map(([title,body,route],i)=><article key={title}>
    <small>0{i+1}</small><h3>{title}</h3><p>{body}</p><Link to={'/demo/'+route}>Try in demo ↗</Link>
  </article>)}</div>
}

function Booking(){
  const [busy,wait]=useState(false),[done,finish]=useState(false),[error,fail]=useState('')
  async function send(e){
    e.preventDefault()
    if(busy)return
    const body=Object.fromEntries(new FormData(e.currentTarget))
    body.consent=body.consent==='on'
    wait(true);fail('')
    try{
      const r=await req('/api/desk/demo-requests',{method:'POST',body})
      if(!r.ok)throw Error('Could not confirm your request. Please try again.')
      finish(true)
    }catch(e){fail(e.message)}finally{wait(false)}
  }
  const zone=Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC'
  return <section className="mk-book">
    <div><small>PERSONAL WALKTHROUGH</small><h1>Book a demo</h1><p>Show us where enquiries slow down. We’ll walk through a sample customer journey tailored to your team.</p><p>Request a time by email. Your appointment is confirmed once we agree on a slot.</p></div>
    {done?<article role="status"><h2>Request received</h2><p>Our team will follow up by email to agree on a time.</p><Link to="/demo">Explore the interactive demo →</Link></article>:
    <form onSubmit={send}>
      <label>Your name<input name="name" required maxLength={120} autoComplete="name"/></label>
      <label>Work email<input type="email" name="email" required maxLength={254} autoComplete="email"/></label>
      <label>Business name<input name="company" required maxLength={180} autoComplete="organization"/></label>
      <label>Time zone<select name="zone" defaultValue={zone}>{[...new Set([zone,'UTC',...Intl.supportedValuesOf('timeZone')])].map(z=><option key={z}>{z}</option>)}</select></label>
      <label>Preferred times or topics (optional)<textarea name="message" maxLength={800} rows="3" placeholder="Please leave out client details."/></label>
      <input hidden name="website" tabIndex={-1} autoComplete="off"/>
      <label className="mk-consent"><input type="checkbox" required name="consent"/>Aura6Media may contact me about this request.</label>
      {error && <p role="alert">{error}</p>}
      <button className="mk-primary" disabled={busy}>{busy?'Submitting…':'Request my demo →'}</button>
    </form>}
  </section>
}

export default function Website({path,logo}){
  const [menu,toggle]=useState(false)
  const {user}=useAuth()
  const home=path==='/'
  useEffect(()=>{
    document.title=(home?'':publicPages[path]+' | ')+'AuraOS AI Revenue Desk'
    return ()=>{document.title='AuraOS AI Revenue Desk'}
  },[path,home])
  const cta=<AppLink className="mk-primary" to={user?'/desk':'/signup'}>{user?'Open Revenue Desk':'Start free trial'} <span>→</span></AppLink>
  const content={
    '/product':['One desk for your team','See what each customer needs, who’s following up and which conversations turn into appointments.',tools],
    '/how-it-works':['From enquiry to appointment','Follow a sample enquiry through the three steps your team uses each day.',workflows],
    '/industries':['Built around appointments','Explore how a front desk, independent artist or multi-person team can manage enquiries.',industries]
  }[path]
  return <div className="mk">
    <header><div className="mk-wrap"><Link to="/" aria-label="AuraOS home">{logo}</Link>
      <nav id="mk-nav" className={menu?'expanded':''}>{Object.entries(publicPages).slice(1).map(([url,title])=><Link onClick={()=>toggle(false)} key={url} to={url} aria-current={path===url?'page':undefined}>{title}</Link>)}
        <Link to="/demo">Interactive demo</Link>{!user&&<AppLink to="/signin">Sign in</AppLink>}</nav>
      <div className="mk-action">{!user&&<AppLink to="/signin">Sign in</AppLink>}{cta}<button aria-label="Navigation menu" aria-expanded={menu} aria-controls="mk-nav" onClick={()=>toggle(!menu)}>{menu?'×':'☰'}</button></div>
    </div></header>
    <main>
      {home?<><section className="mk-hero">
        <svg className="mk-lines" viewBox="0 0 1500 680" preserveAspectRatio="none" aria-hidden="true">{Array.from({length:32},(_,i)=><path key={i} d={'M-30 '+(540+i*6)+' C 460 '+(720+i*3)+' 810 '+(480-i*14)+' 1550 '+(30+i*14)}/>)}</svg>
        <div className="mk-wrap mk-split"><div><small>AI REVENUE DESK</small>
          <h1>Turn enquiries<br/>into <em>bookings.</em></h1>
          <p>Bring enquiries, follow-ups and appointments together. Give every lead an owner and see which bookings drive revenue.</p>
          <div className="mk-buttons">{cta}<Link className="mk-secondary" to="/demo"><span aria-hidden="true">▷</span> Interactive demo</Link></div>
          <div className="mk-note">7 days free &nbsp; · &nbsp; No credit card required</div>
        </div><Preview/></div>
      </section>
      <section className="mk-wrap mk-section"><small>HOW IT WORKS</small><h2>Every enquiry has a next step.</h2><Cards items={workflows}/></section></>:
      <div className="mk-wrap mk-section">
        {content && <><small>{publicPages[path].toUpperCase()}</small><h1>{content[0]}</h1><p>{content[1]}</p><Cards items={content[2]}/></>}
        {path==='/pricing' && <Pricing cta={cta}/>}
        {path==='/book-demo' && <Booking/>}
      </div>}
      {path!=='/book-demo' && <section className="mk-wrap mk-end"><h2>See AuraOS in action.</h2><div className="mk-buttons"><Link className="mk-primary" to="/book-demo">Book a demo →</Link><Link to="/demo">Explore sample workspace ↗</Link></div></section>}
    </main>
    <footer className="mk-wrap"><Link to="/">{logo}</Link><Link to="/product">Product</Link><Link to="/pricing">Pricing</Link><Link to="/demo">Demo</Link><a href="/auraos-booking-guide.pdf" download>Booking setup guide (PDF)</a><AppLink to={user?'/desk':'/signin'}>{user?'Workspace':'Sign in'}</AppLink><span>© {new Date().getFullYear()} Aura6Media</span></footer>
  </div>
}

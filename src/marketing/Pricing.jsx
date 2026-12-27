import React,{useEffect,useState} from 'react'
import {Link} from 'react-router-dom'
import {req} from '../api'
import {choices,offers,money} from './catalogue.mjs'

export default function Pricing({cta}){
  const [tiers,set]=useState(),[error,fail]=useState(false),[attempt,retry]=useState(0)
  const [currency,choose]=useState(''),[interval,term]=useState('Monthly')
  useEffect(()=>{
    let active=true
    fail(false)
    req('/api/desk/pricing').then(data=>{
      if(!Array.isArray(data.tiers)) throw Error()
      if(active)set(data.tiers)
    }).catch(()=>{if(active)fail(true)})
    return ()=>{active=false}
  },[attempt])
  const {currencies,selected,periods,billing}=choices(tiers||[],currency,interval)
  return <>
    <small>PRICING</small><h1>Plans for your team</h1>
    <p>Start with a free 7-day trial. Your trial begins when you create a workspace. No card required.</p>
    {error?<article role="alert">We couldn’t load pricing. <button className="mk-secondary" onClick={()=>retry(attempt+1)}>Try again</button></article>:
    !tiers?<p role="status">Loading plans…</p>:!currencies.length?<article><h2>Request current pricing</h2>
      <p>Tell us your team size and monthly enquiry volume. We’ll help you compare options in your currency.</p>
      <div className="mk-buttons"><Link className="mk-primary" to="/book-demo">Talk to our team →</Link>{cta}</div></article>:
    <>
      <div className="mk-buttons"><label>Currency <select value={selected} onChange={e=>choose(e.target.value)}>{currencies.map(c=><option key={c}>{c}</option>)}</select></label>
        <div className="mk-switch">{periods.map(v=><button key={v} aria-pressed={v===billing} onClick={()=>term(v)}>{v}</button>)}</div>
      </div>
      <div className="mk-cards">{offers(tiers,selected,billing).map(({tier,price})=><article key={price.id}>
        <h3>{tier.name}</h3><p>{tier.description}</p>
        <h2>{money(price.amount,selected)}</h2><p>per {billing==='Annual'?'year':'month'} · {price.setup?money(price.setup,selected)+' setup fee':'No setup fee'}</p>
        <ul><li>{tier.limits.seats} team seats</li><li>{tier.limits.enquiries} enquiries per month</li>
        {tier.features.ai && tier.limits.ai>0 && <li>{tier.limits.ai} AI requests per month</li>}
        {tier.features.csv && <li>CSV import</li>}{tier.features.export && <li>Data export</li>}</ul>
        {price.end && <p>Available until {new Date(price.end).toUTCString()}</p>}
        <Link to="/book-demo">Discuss this plan →</Link>
      </article>)}</div>
      <div className="mk-buttons">{cta}<span>Paid plans are activated after you accept the terms.</span></div>
    </>}
  </>
}

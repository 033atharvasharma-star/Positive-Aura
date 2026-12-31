import React,{useState,useEffect} from 'react'
import {Link,useLocation} from 'react-router-dom'
import Connections from './Connections'
import './catalogue.css'

function Partners({api,data}){
  const {search}=useLocation()
  const [list,set]=useState([]),[review,ask]=useState(null),[error,fail]=useState(''),[busy,wait]=useState(false)
  const params=Object.fromEntries(new URLSearchParams(search))
  const path='/'+data.id+'/partners'
  function reload(){api(path).then(v=>set(v.grants)).catch(e=>fail(e.message))}
  useEffect(()=>{
    reload()
    if(params.client_id)api(path,{...params,action:'review'}).then(ask).catch(e=>fail(e.message))
  },[search,data.id])
  async function act(action,id){
    wait(true)
    try{
      const result=await api(path,action==='revoke'?{action,id}:{...params,action})
      if(result.redirect)window.location.assign(result.redirect)
      else set(result.grants)
    }catch(e){fail(e.message)}
    finally{wait(false)}
  }
  return <section className="card">
    <h2>Connected apps</h2>
    {review?<><h3>Allow {review.name} to connect to {data.profile.name}?</h3>
      <p>Read the public catalogue and send enquiries and appointment requests. {review.webhook?'Receive event notifications without contact details.':''} Access lasts 24 hours. You will return to {review.host}.</p>
      <button className="gold" disabled={busy} onClick={()=>act('approve')}>Allow access</button>{' '}
      <button disabled={busy} onClick={()=>act('deny')}>Decline</button></>:
      <p>Start the connection from a registered partner app. Review access here before approving.</p>}
    {list.map(g=><div className="cat-head" key={g.id}><p>{g.name} · Expires {new Date(g.expiresAt).toLocaleString()}</p>
      <button disabled={busy} onClick={()=>act('revoke',g.id)}>Revoke access</button></div>)}
    {error&&<p role="alert">{error}</p>}
  </section>
}
export default function Integrations({data,api,demo}){
  const [mode,set]=useState('booking'),[status,say]=useState('')
  const {search}=useLocation()
  if(data.role!=='Owner'||demo)return <section className="card">Sign in as the business owner to connect a website.</section>
  const slug=data.page?.slug
  const base=(import.meta.env.VITE_API_BASE_URL||location.origin).replace(/\/$/,'')+'/api/v1/public/'
  const snippet='<script src="'+base+'widget.js" data-business="'+slug+'" data-mode="'+mode+'" defer></script>'
  const copy=async value=>{try{await navigator.clipboard.writeText(value);say('Copied')}catch{say('Select the text and copy it manually.')}}
  return <div className="cat">
    {search&&<Partners key={data.id+search} {...{data,api}}/>}
    <section className="card"><div className="cat-head"><h2>Embed on your website</h2>
      <a className="guide-download" href="/auraos-booking-guide.pdf" download>Download booking setup guide (PDF)</a>
    </div>
    {!data.page?.published?<p><Link to="/desk/settings">Publish your business website in Settings</Link> to activate the catalogue and widget.</p>:
      <div className="cat-grid"><div>
        <p>Choose a layout. Paste the code into an HTML block on your existing site. No private key required.</p>
        <label>Widget layout<select value={mode} onChange={e=>{set(e.target.value);say('')}}>
          <option value="booking">Booking and enquiries</option><option value="catalogue">Service and price list</option>
          <option value="enquiry">Enquiry form</option><option value="floating">Floating button</option>
        </select></label>
        <label>Embed code<textarea readOnly rows="5" onFocus={e=>e.target.select()} value={snippet}/></label>
        <button className="gold" onClick={()=>copy(snippet)}>Copy code</button> <span role="status">{status}</span>
        <p><Link to="/desk/catalogue">Edit services and availability</Link></p>
        <details><summary>WordPress shortcode</summary>
          <p><a href="/auraos-widget.zip" download>Download plugin</a> and install it in WordPress. Paste this into a Shortcode block.</p>
          <code>[auraos business="{slug}" mode="{mode}"]</code></details>
        <details><summary>Live catalogue API</summary>
          <p>Public services and prices in minor currency units</p>
          <code>{base+slug+'/services'}</code>
          <p><button onClick={()=>copy(base+slug+'/services')}>Copy API URL</button></p>
          <a href="/catalogue-api.md" download>Download public API guide</a>
        </details>
      </div><div><small>PREVIEW · No records will be created</small>
      <iframe title="Live widget preview" referrerPolicy="no-referrer" src={base+'frame.html?preview=1&business='+slug+'&mode='+mode}/></div></div>}
    </section>
    {!search&&<Partners key={data.id} {...{data,api}}/>}
    <Connections workspaceId={data.id} api={api}/>
  </div>
}

export function Payments({data,api}){
  const [result,set]=useState(null),[busy,wait]=useState(false)
  if(!data.payments)return null
  const rows=data.bookings.filter(v=>v.status==='Confirmed'&&v.value>0)
  const [open,mark]=useState({})
  function customer(v){
    const lead=data.leads.find(l=>l.id===v.leadId)
    return data.customers.find(c=>c.id===lead?.customerId)?.name
  }
  async function link(id,close=false){
    wait(true)
    try{const {url}=await api('/'+data.id+'/payment-link',{id,close});set({id,url,close});mark({...open,[id]:!close})}
    catch(e){set({id,error:e.message})}
    finally{wait(false)}
  }
  return <details className="card cat"><summary>Collect deposits and payments</summary>
    <p>Share a Stripe Checkout link directly with the customer. No message is sent automatically.</p>
    {rows.map(v=><article key={v.id}>
      <div className="cat-head"><p>{customer(v)} · {v.service} · {new Date(v.at).toLocaleString(undefined,{timeZone:data.profile.zone})} · {v.dueMinor&&v.dueMinor<v.value?'Deposit ':''}{data.profile.currency} {(v.dueMinor||v.value)/100}</p>
      {v.paidAt?<strong>Payment received</strong>:<>
        <button disabled={busy} onClick={()=>link(v.id)}>Get payment link</button>
        {(open[v.id]??v.checkoutOpen)&&<button disabled={busy} onClick={()=>link(v.id,true)}>Close payment link</button>}
      </>}</div>
      {result?.id===v.id&&(result.error?<p role="alert">{result.error}</p>:result.close?<p>Link closed.</p>:<input aria-label="Payment link" readOnly value={result.url} onFocus={e=>e.target.select()}/>)}
    </article>)}</details>
}

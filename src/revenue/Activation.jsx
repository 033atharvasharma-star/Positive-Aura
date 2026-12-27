import React, {useState} from 'react'
import {Link, Navigate} from 'react-router-dom'
import {useAuth} from '../auth'
import {req} from '../api'
import './activation.css'

function useAction() {
  const [busy,wait] = useState(false)
  const [error,fail] = useState('')
  async function run(fn) {
    if (busy) return
    wait(true)
    fail('')
    try { await fn() } catch(e) { fail(e.message) } finally { wait(false) }
  }
  return {run,busy,error}
}

function Panel({title,step,children,error,signOut}) {
  return <main className="activation"><section>
    <header><b>AURA<span>OS</span></b><button onClick={signOut}>Sign out</button></header>
    {step != null && <><small>WORKSPACE SETUP · {step+1} OF 4</small>
      <progress value={step+1} max="4" aria-label="Setup progress"/></>}
    <h1>{title}</h1>
    {error && <p role="alert">{error}</p>}
    {children}
  </section></main>
}

export function VerifyEmail() {
  const {user,loading,refresh,signOut} = useAuth()
  const {run,busy,error} = useAction()
  const [resent,set] = useState(false)
  if (loading) return <p>Opening account…</p>
  if (!user) return <Navigate to="/signin?next=/verify-email" replace/>
  if (user.emailVerifiedAt) return <Navigate to="/desk" replace/>
  return <Panel title="Verify your email" {...{signOut,error}}>
    <p>Account · <strong>{user.email}</strong></p>
    {user.deliveryPending && !resent ? <p role="alert">Your account is saved. Delivery failed. Request a new code.</p> :
      user.localMail ? <p>Local testing · Open the newest message for your address in <code>%LOCALAPPDATA%\AuraOS-Revenue\mail</code>. No email was sent.</p> :
      <p>Check your inbox for your AuraOS verification code.</p>}
    <form onSubmit={e=>{
      e.preventDefault()
      const code=new FormData(e.currentTarget).get('code')
      run(async()=>{await req('/api/auth/verify-email',{method:'POST',body:{code}});await refresh()})
    }}>
      <label>Verification code<input name="code" autoComplete="one-time-code" required maxLength={12} minLength={12}/></label>
      <p>Codes expire in 20 minutes. Your trial starts when you create a workspace.</p>
      <button className="continue" disabled={busy}>Verify email →</button>
    </form>
    <button disabled={busy} onClick={()=>run(async()=>{await req('/api/auth/resend-verification',{method:'POST',body:{}});set(true)})}>Request another code</button>
    {resent && <p role="status">New code issued. Use the latest message.</p>}
  </Panel>
}

export function Setup({initial,api,signOut,load}) {
  const {user}=useAuth()
  const [state,set] = useState(initial)
  const {run,busy,error} = useAction()
  if (!user.emailVerifiedAt) return <Navigate to="/verify-email" replace/>
  const step=state?.setupStep || 0
  const zone=Intl.DateTimeFormat().resolvedOptions().timeZone
  const p=state?.profile
  const submit=e=>{
    e.preventDefault()
    const values=Object.fromEntries(new FormData(e.currentTarget))
    run(async()=>{
      if (!step) {
        const w=await api('/spaces',values)
        return load(w.id)
      }
      const next=await api('/'+state.id+'/setup',{...values,step})
      if (!next.setupStep) return load(state.id)
      set(next)
    })
  }
  return <Panel {...{signOut,error,step}} title={['Create your workspace','Add your services','Set your business hours','Review your workspace'][step]}>
    <form key={step} onSubmit={submit}>
      {!step && <>
        <p>Start your free 7-day trial. No payment details required.</p>
        <label>Business name<input name="name" required maxLength={240} autoComplete="organization"/></label>
        <label>Industry<input name="category" placeholder="e.g. Beauty studio" required maxLength={240}/></label>
        <label>Country<input name="country" autoComplete="country-name" required maxLength={240}/></label>
        <label>Time zone<select name="zone" defaultValue={zone}>{[...new Set([zone,'UTC',...Intl.supportedValuesOf('timeZone')])].map(z=><option key={z}>{z}</option>)}</select></label>
        <label>Booking currency<select name="currency">{['INR','USD','GBP','AED','EUR'].map(c=><option key={c}>{c}</option>)}</select></label>
      </>}
      {step===1 && <>
        <p>These services appear on your public enquiry form. You can change them later in Settings.</p>
        <label>One service per line · optional price in {p.currency}<textarea rows={5} required name="services" maxLength={3000} defaultValue={p.services} placeholder="Consultation | 500"/></label>
      </>}
      {step===2 && <>
        <p>Both fields are optional. You can invite your team from Settings after setup.</p>
        <label>Opening hours<input name="hours" placeholder="Mon–Sat, 9 am to 6 pm" maxLength={240}/></label>
        <label>Business phone or email<input name="contact" maxLength={240}/></label>
      </>}
      {step===3 && <><h2>{p.name}</h2><p>{p.category} · {p.country} · {p.currency}<br/>{p.zone}</p>
        <p style={{whiteSpace:'pre-line'}}>{p.services}</p><p>{p.hours} {p.contact}</p>
        <p>Next, add your first enquiry in Enquiries or share your public form from Settings.</p></>}
      {step>0 && <p>Progress saved · Trial ends {new Date(state.trialEndsAt).toLocaleString()}</p>}
      <button className="continue" disabled={busy}>{busy?'Saving…':['Start 7-day trial →','Save services →','Continue →','Open Revenue Desk →'][step]}</button>
    </form>
  </Panel>
}

export function Expired({space,api,signOut,spaces,load}) {
  const {run,error,busy}=useAction()
  return <Panel title={space.paid ? "Your subscription has ended" : "Your trial has ended"} {...{error,signOut}}>
    <p>{space.name} · Your records are saved. Contact the platform administrator to activate a plan.</p>
    <Link to="/pricing">View pricing</Link>
    <button disabled={busy} onClick={()=>run(async()=>{
      const data=await api('/'+space.id+'/expired-export',{})
      const a=document.createElement('a')
      a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}))
      a.download='workspace.json'
      a.click()
      setTimeout(()=>URL.revokeObjectURL(a.href),1000)
    })}>Export records as owner</button>
    {spaces.filter(s=>s.id!==space.id).map(s=><button key={s.id} onClick={()=>load(s.id)}>{s.name}</button>)}
  </Panel>
}

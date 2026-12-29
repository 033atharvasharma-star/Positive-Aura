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

export function VerifyEmail({Shell, Submit}) {
  const {user,loading,refresh,signOut} = useAuth()
  const {run,busy,error} = useAction()
  const [resent,set] = useState(false)
  const [code, setCode] = useState('')
  const [action, setAction] = useState('')
  if (loading) return <Shell title="Verify your email" subtitle="Opening your account…" />
  if (!user) return <Navigate to="/signin?next=/verify-email" replace/>
  if (user.emailVerifiedAt) return <Navigate to="/desk" replace/>
  const pending = user.deliveryPending && !resent
  function verify(e) {
    e.preventDefault()
    setAction('verify')
    run(async () => {
      await req('/api/auth/verify-email', {method:'POST', body:{code}})
      await refresh()
    })
  }
  function resend() {
    setAction('resend')
    run(async () => {
      await req('/api/auth/resend-verification', {method:'POST', body:{}})
      setCode('')
      set(true)
    })
  }
  return <Shell title="Verify your email"
    subtitle={<>{pending || user.localMail ? 'Verifying ' : 'Enter the 12-character code sent to '}
      <strong style={{color:'#f5f0e6',overflowWrap:'anywhere'}}>{user.email}</strong></>}
    footer={<div className="verify-links">
      <button disabled={busy} onClick={resend}>{busy && action==='resend' ? 'Requesting code…' : 'Request another code'}</button>
      <button disabled={busy} onClick={signOut}>Sign out</button>
    </div>}>
    <form className="verify-form" onSubmit={verify}>
      {user.localMail && <details>
        <summary>Local testing · Find your code</summary>
        Open the latest message in <code>%LOCALAPPDATA%\AuraOS-Revenue\mail</code>. No email was sent.
      </details>}
      {(error || pending) && <p role="alert">{error || 'Your account is saved. We couldn’t send the email. Request another code.'}</p>}
      {resent && !error && !busy && <p role="status">New code issued. Use the latest message.</p>}
      <label htmlFor="email-code">Verification code</label>
      <input id="email-code" name="code" autoComplete="one-time-code" autoCapitalize="characters"
        spellCheck={false} required minLength={12} maxLength={12} placeholder="Enter your code"
        aria-describedby="code-help" value={code} readOnly={busy}
        onChange={e=>setCode(e.target.value.toUpperCase())}/>
      <p id="code-help">Your code expires in 20 minutes.</p>
      <Submit disabled={busy} style={{width:'100%'}}>{busy && action==='verify' ? 'Verifying…' : 'Verify email →'}</Submit>
    </form>
  </Shell>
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

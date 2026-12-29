import React,{useState} from 'react'

export default function Connections({workspaceId,api}){
  const [rows,setRows]=useState(null)
  const [busy,setBusy]=useState(false)
  const [notice,setNotice]=useState('')
  const [rotate,setRotate]=useState(null)
  const [key,setKey]=useState('')
  const [domain,setDomain]=useState('')
  const [bookings,setBookings]=useState(false)

  function reset(target=null){
    setRotate(target)
    setKey('')
    setBookings(false)
    setDomain('')
    setNotice('')
  }
  async function run(body){
    if(busy)return
    setBusy(true)
    setNotice('')
    try{
      const result=await api('/'+workspaceId+'/connections',body)
      if(!Array.isArray(result.connections)) throw Error('Connections unavailable.')
      setRows(result.connections)
      if(body){
        reset()
        setNotice({create:'Connected. Give the connection ID below to your website developer.',
          rotate:'Key rotated. Switch your server to the new private key now.',
          revoke:'Connection revoked.'}[body.action])
      }
    }catch(e){setNotice(e.message)}
    finally{setBusy(false)}
  }
  function submit(e){
    e.preventDefault()
    if(rotate){
      if(window.confirm('Replace the key for '+rotate.domain+' immediately? The old key will stop working.'))
        run({action:'rotate',id:rotate.id,publicKey:key.trim()})
    }else run({action:'create',domain,publicKey:key.trim(),allowBookings:bookings})
  }

  return <section className="card page-editor" style={{marginBottom:18}}>
    <h2>Website connections</h2>
    <p>Receive enquiries and appointment requests from an existing website. Keep its domain and hosting.</p>
    <details onToggle={e=>{if(e.currentTarget.open && !rows)run()}}>
      <summary>Manage website API</summary>
      <p>Ask your developer to run <code>node auraos-connector.mjs init</code> on the website server. Register only the public key here. Each key lasts 90 days.</p>
      <div className="page-actions"><a href="/auraos-connector.mjs" download>Download Node connector</a>
        <a href="/website-api.md" download>Integration guide</a></div>
      {rows && <form onSubmit={submit}>
        <fieldset disabled={busy}>
          <h3>{rotate?'Rotate key for '+rotate.domain:'Connect a website'}</h3>
          <div className="page-fields">
            {!rotate && <label>Website hostname<input required value={domain} placeholder="studio.example.com" maxLength={253} onChange={e=>setDomain(e.target.value)}/></label>}
            <label>Ed25519 public key<input required autoComplete="off" value={key} pattern="[A-Za-z0-9_\-]{43}" placeholder="43 characters" onChange={e=>setKey(e.target.value)}/></label>
          </div>
          {!rotate && <label><input type="checkbox" style={{width:'auto'}} checked={bookings} onChange={e=>setBookings(e.target.checked)}/> Allow this server to import confirmed bookings and affect revenue reports</label>}
          <p>The hostname labels the connection. Anyone holding its private key can submit data. Only enable confirmations for a trusted booking system.</p>
          <div className="page-actions"><button className="publish" type="submit">{rotate?'Replace key':'Connect website'}</button>
            {rotate && <button type="button" onClick={()=>reset()}>Cancel</button>}</div>
        </fieldset>
      </form>}
      <p role="status">{busy?'Working…':notice}</p>
      <div className="page-actions"><button disabled={busy} type="button" onClick={()=>run()}>Refresh connections</button></div>
      {rows?.length===0 && <p>No connected websites yet.</p>}
      {rows?.map(row=><article key={row.id} style={{overflowWrap:'anywhere'}}>
        <h3>{row.domain}</h3>
        <p>Connection ID <code>{row.id}</code><br/>
          Enquiries · Requests{row.allowBookings?' · Confirmed bookings':''}<br/>
          {Date.parse(row.expiresAt)<=Date.now()?'Expired':'Expires'} {new Date(row.expiresAt).toLocaleDateString()} · Last received {row.lastUsedAt?new Date(row.lastUsedAt).toLocaleString():'never'}</p>
        <div className="page-actions">
          <button disabled={busy} type="button" onClick={e=>{reset(row);e.currentTarget.closest('details').querySelector('form').scrollIntoView({block:'center'})}}>Rotate key</button>
          <button disabled={busy} type="button" onClick={()=>{if(window.confirm('Stop accepting submissions from '+row.domain+' immediately?'))run({action:'revoke',id:row.id})}}>Revoke</button>
        </div>
      </article>)}
    </details>
  </section>
}

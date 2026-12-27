import React,{useState} from 'react'
import {Avatar,Btn,Field,Empty} from './UI'
import './team.css'

export function Invitations({items,api,load,skip,signOut}){
  const [error,fail]=useState(''),[busy,wait]=useState(false)
  async function answer(id,answer){
    wait(true)
    try{
      const result=await api('/invitations',{id,answer})
      await load(result.workspaceId)
    }catch(e){fail(e.message)}finally{wait(false)}
  }
  return <main className="rd solo"><section><h1>Team invitations</h1>
    <p>Join an existing workspace without starting a new trial. Only accept invitations you recognise.</p>
    {error && <p role="alert">{error}</p>}
    {items.map(i=><article key={i.id} className="card"><h2>{i.name} · {i.role}</h2>
      <p>Expires {new Date(i.expiresAt).toLocaleString()}</p>
      <div className="actions"><Btn primary disabled={busy} onClick={()=>answer(i.id,'accept')}>Join workspace</Btn>
      <Btn disabled={busy} onClick={()=>answer(i.id,'decline')}>Decline</Btn></div></article>)}
    <div className="actions"><Btn onClick={skip}>Decide later</Btn><Btn onClick={signOut}>Sign out</Btn></div>
  </section></main>
}

export default function Team({data,save,busy,demo,report,inspect,refresh}){
  const {members,role,viewerId,invites=[],leads}=data
  const [query,search]=useState(''),[filter,pick]=useState('All'),[mode,choose]=useState('')
  const owner=role==='Owner', manager=role==='Manager', edit=owner||manager
  const capacity=data.plan?.limits.seats
  const full=capacity!=null && members.length+invites.length>=capacity
  const visible=members.filter(m=>(filter==='All'||m.role===filter)&&
    [m.name,m.email,m.role].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  const count=(rows,id)=>rows.filter(r=>r.assignee===id).length
  const unassigned=leads.filter(l=>!l.assignee&&!['Lost','Completed'].includes(l.stage)).length
  return <div className="team stack">
    <div className="tm-stats">
      <div><small>Team seats</small><b>{members.length}{capacity!=null?' / '+capacity:''}</b><small>{invites.length} reserved for invitations</small></div>
      <div><small>Pending follow-ups</small><b>{report.pending.length}</b><small>{report.late.length} overdue</small></div>
      {edit&&<button onClick={()=>inspect('none')}><small>Unassigned · open</small><b>{unassigned}</b><small>View inbox →</small></button>}
    </div>
    <section className="card">
      <div className="sectionhead"><h2>Team members</h2><div className="actions">
        {!demo&&<Btn onClick={refresh} disabled={busy}>Refresh</Btn>}
        {edit&&<Btn primary icon={mode?'close':'plus'} disabled={full&&!mode} onClick={()=>choose(mode?'':demo?'member':'invite')}>{mode?'Close':demo?'Add sample member':'Add teammate'}</Btn>}
      </div></div>
      {edit&&full&&<p>All seats are in use or reserved. Free a seat to add someone.</p>}
      {mode && <div className="tm-add">
        {!demo&&<div className="tabs">{[['invite','Invite by email address'],['member','Add existing account']].map(([k,label])=><button key={k} className={mode===k?'on':''} onClick={()=>choose(k)}>{label}</button>)}</div>}
        <p>{demo?'Use fictional details only.':mode==='invite'?'This reserves a seat for 7 days. No email is sent. Ask your teammate to sign in or register with this email and open Revenue Desk to accept.':'Grants immediate access to a registered account. Check the address before adding.'}</p>
        <form className="actions" onSubmit={async e=>{
          e.preventDefault()
          const fields=Object.fromEntries(new FormData(e.currentTarget))
          if(await save(mode,fields))choose('')
        }}>
          <Field label="Email address" name="email" required type="email" maxLength={254}/>
          <Field label="Role" name="role" options={owner?['Staff','Manager']:['Staff']}/>
          <Btn type="submit" disabled={busy||full} primary>{mode==='invite'?'Create invitation':'Add member'}</Btn>
        </form>
      </div>}
      <div className="tm-filters"><input value={query} aria-label="Find a teammate" placeholder="Find a teammate" onChange={e=>search(e.target.value)}/>
        <select aria-label="Filter by role" value={filter} onChange={e=>pick(e.target.value)}>{['All','Owner','Manager','Staff'].map(r=><option key={r} value={r}>{r==='All'?'All roles':r}</option>)}</select>
      </div>
      {!visible.length&&<Empty>No matching team members.</Empty>}
      {visible.map(m=><div className="tm-member" key={m.id+m.role}>
        <div className="tm-person"><Avatar name={m.name}/><div><strong>{m.name}{m.id===viewerId?' · You':''}</strong><small>{m.email}{m.disabled?' · Suspended':''}</small></div></div>
        <span className="tm-role">{m.role}</span>
        {edit&&<button className="tm-work" onClick={()=>inspect(m.id)}><strong>{count(leads,m.id)} enquiries ↗</strong><small>{count(report.pending,m.id)} follow-ups · {count(report.late,m.id)} overdue</small></button>}
        {owner&&m.role!=='Owner'&&<details><summary>Manage</summary><div className="tm-add">
          <Btn disabled={busy} onClick={()=>{const next=m.role==='Staff'?'Manager':'Staff'
            if(confirm('Change '+m.name+' to '+next+'? '+(next==='Manager'?'Managers can access all enquiries and add staff.':'Pending invitations they created will be revoked. Work outside their enquiries will be unassigned.')))save('member',{id:m.id,role:next})
          }}>Change to {m.role==='Staff'?'Manager':'Staff'}</Btn>
          <form className="actions" onSubmit={e=>{
            e.preventDefault()
            const replacement=new FormData(e.currentTarget).get('replacement')
            if(confirm('Remove '+m.name+' from this workspace and transfer assignments? Their account and completed activity will be kept.'))save('remove',{id:m.id,replacement})
          }}>
            <Field label="Transfer enquiries and open work to" name="replacement" options={[{id:'',name:'Leave unassigned'},...members.filter(x=>x.id!==m.id&&!x.disabled)]}/>
            <Btn type="submit" disabled={busy}>Remove access</Btn>
          </form>
          <small>Staff can only receive work attached to their enquiries. Other open work becomes unassigned.</small>
        </div></details>}
      </div>)}
    </section>
    {invites.length>0&&<section className="card"><h2>Pending invitations</h2>{invites.map(i=><div key={i.id} className="line">
      <div className="grow"><strong>{i.email} · {i.role}</strong><small>Expires {new Date(i.expiresAt).toLocaleString()}</small></div>
      {(owner||i.actor===viewerId)&&<Btn disabled={busy} onClick={()=>confirm('Revoke this invitation?')&&save('revoke',{id:i.id})}>Revoke</Btn>}
    </div>)}<p>Share this sign-in address with invited teammates. No message is sent automatically.</p><code>{location.origin}/desk</code></section>}
    <section className="card"><h2>Workspace permissions</h2>
      <p><strong>Owner</strong> · Manage access, roles, business settings and all enquiries.</p>
      <p><strong>Manager</strong> · Manage all enquiries and add staff.</p>
      <p><strong>Staff</strong> · Work with assigned enquiries and related customer records.</p>
    </section>
  </div>
}

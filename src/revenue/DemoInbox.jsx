import React,{useEffect,useState} from 'react'
import {Btn,Empty,Field} from './UI'

export default function DemoInbox({api}){
  const [rows,set]=useState(),[error,fail]=useState(''),[busy,wait]=useState(false)
  const route='/admin/demo-requests'
  useEffect(()=>{api(route).then(r=>set(r.rows)).catch(e=>fail(e.message))},[])
  async function update(e,row){
    e.preventDefault()
    const status=new FormData(e.currentTarget).get('status')
    wait(true)
    fail('')
    try {
      await api(route,{id:row.id,status,before:row.status})
      set(rows.map(r=>r.id===row.id?{...r,status}:r))
    } catch(e){fail(e.message)} finally {wait(false)}
  }
  return <>{error && <p role="alert">{error}</p>}
    {!rows && !error && 'Loading requests…'}
    {rows?.length===0 && <Empty>No demo requests yet.</Empty>}
    {rows?.map(r=><details className="card" key={r.id}>
      <summary>{r.company} · {r.status} · {new Date(r.createdAt).toLocaleDateString()}</summary>
      <p>{r.name} · {r.email} · {r.zone}</p><p style={{overflowWrap:'anywhere'}}>{r.message}</p>
      <form className="gridform" onSubmit={e=>update(e,r)}>
        <Field label="Request status" name="status" value={r.status} options={['New','Contacted','Scheduled','Closed']}/>
        <Btn primary type="submit" disabled={busy}>Update status</Btn>
      </form>
    </details>)}</>
}

import React,{useState} from 'react'
import {Link} from 'react-router-dom'
import './catalogue.css'

const weekdays=['Mon','Tue','Wed','Thu','Fri','Sat','Sun']
const blank={name:'',category:'General',description:'',visible:true,pricing:'Fixed',amount:0,deposit:0,duration:30}
const edit=s=>({...s,amount:String(s.amount/100),deposit:String((s.deposit||0)/100)})
const minor=v=>Math.round(Number(v)*100)

function Extract({api,data,append}){
  const [url,setUrl]=useState(''),[content,setContent]=useState(''),[busy,setBusy]=useState(false),[notice,setNotice]=useState('')
  async function load(){
    setBusy(true)
    try{
      const target=new URL(url)
      if(target.protocol!=='https:')throw Error()
      const response=await fetch(target,{credentials:'omit',referrerPolicy:'no-referrer',redirect:'error',signal:AbortSignal.timeout(8000)})
      if(!response.ok||!/^text\/(plain|html)/.test(response.headers.get('content-type')))throw Error()
      const reader=response.body.getReader(),decoder=new TextDecoder()
      let result=''
      while(result.length<250000){
        const part=await reader.read()
        if(part.done)break
        result+=decoder.decode(part.value,{stream:true})
      }
      await reader.cancel()
      const template=document.createElement('template')
      template.innerHTML=result
      template.content.querySelectorAll('script,style,iframe,noscript,nav,footer').forEach(n=>n.remove())
      setContent(template.content.textContent.replace(/\s+/g,' ').trim().slice(0,6000))
      setNotice('Review the first 6,000 characters before sending.')
    }catch{setNotice('This site did not allow loading. Paste your service list below.')}
    finally{setBusy(false)}
  }
  async function extract(){
    setBusy(true)
    try{
      const result=await api('/'+data.id+'/catalogue-import',{content})
      append(result.services)
      setContent('')
      setNotice('Review the hidden drafts below. Missing durations default to 30 minutes.')
    }catch(e){setNotice(e.message)}
    finally{setBusy(false)}
  }
  function paste(){
    try{
      const rows=content.split(/\r?\n/).filter(s=>s.trim()).map(line=>{
        const [name,value,category,minutes,...extra]=line.split('|').map(s=>s.trim())
        if(!name||name.length>100||!/^\d{1,7}(\.\d{1,2})?$/.test(value||'')||extra.length||
          (category||'').length>60||(minutes&&(!/^\d+$/.test(minutes)||+minutes<5||+minutes>480)))throw Error('Use one row per service, for example Haircut | 500 | Hair | 30.')
        return {...blank,name,category:category||'General',duration:Number(minutes||30),amount:minor(value),visible:false}
      })
      append(rows)
      setContent('')
      setNotice('Review the hidden drafts. Check List publicly for each service you want to publish.')
    }catch(e){setNotice(e.message)}
  }
  return <details><summary>Import a price list or website</summary>
    <p>Load your own public page if it allows browser access, or paste its price list below.</p>
    <label>Website address<input type="url" placeholder="https://studio.example/services" value={url} onChange={e=>setUrl(e.target.value)}/></label>
    <button type="button" disabled={!url||busy} onClick={load}>Load page</button>
    <label>Service list<textarea rows="4" maxLength={6000} value={content} onChange={e=>setContent(e.target.value)}/></label>
    <p>For direct import, enter one service per line. Example — Haircut | 500 | Hair | 30. Category and minutes are optional.</p>
    <button type="button" disabled={!content.trim()||busy} onClick={paste}>Import rows</button>
    <p>For unstructured lists, remove personal information first. AI extraction sends the text to OpenAI and uses your AI allowance. {data.aiUsage?.status}</p>
    <button type="button" disabled={!content.trim()||busy||data.aiUsage?.status!=='Ready'} onClick={extract}>Create drafts with AI</button>
    <p role="status">{busy?'Working…':notice}</p>
  </details>
}

export default function Catalogue({data,api,save,busy}){
  if(!data.catalogue)return <section className="card"><h2>Listed services</h2>{data.profile.services.split('\n').map((v,i)=><p key={i}>{v}</p>)}<p>Only a workspace owner can edit the catalogue.</p></section>
  return <Editor key={data.id+'-'+data.catalogue.revision} {...{data,api,save,busy}}/>
}
function Editor({data,api,save,busy}){
  const {currency,zone}=data.profile
  const [items,setItems]=useState(()=>data.catalogue.items.map(edit))
  const [schedule,set]=useState({...data.catalogue.schedule,staffIds:(data.catalogue.schedule.staffIds||[]).filter(id=>data.members.some(m=>m.id===id&&!m.disabled))})
  const [active,choose]=useState(0)
  const [notice,setNotice]=useState('')
  const item=items[active]
  const patch=delta=>setItems(items.map((s,i)=>i===active?{...s,...delta}:s))
  function append(rows){
    if(items.length+rows.length>60)throw Error('Catalogue limit is 60 services.')
    setItems([...items,...rows.map(edit)])
    choose(items.length)
  }
  function submit(e){
    e.preventDefault()
    const rows=items.map(s=>({...s,amount:s.pricing==='Quote'?0:minor(s.amount),deposit:s.pricing==='Fixed'?minor(s.deposit):0,duration:Number(s.duration)}))
    const invalid=rows.findIndex((s,i)=>!s.name.trim()||!s.category.trim()||s.duration<5||s.duration>480||s.deposit>s.amount||
      (s.pricing!=='Quote'&&!/^\d{1,7}(\.\d{1,2})?$/.test(items[i].amount)))
    if(invalid>=0){choose(invalid);setNotice('Check this service’s name, category, duration, price and deposit.');return}
    setNotice('')
    save('catalogue',{revision:data.catalogue.revision,items:rows,schedule})
  }
  return <form className="cat" onSubmit={submit}>
    <section className="card">
      <div className="cat-head"><div><h2>Service library</h2><p>{items.filter(s=>s.visible).length} listed · {items.length} total · {currency}</p></div>
      <button type="button" onClick={()=>append([blank])} disabled={items.length>=60}>+ Add service</button></div>
      <a className="guide-download" href="/auraos-booking-guide.pdf" download>Download booking setup guide (PDF)</a>
      <Extract {...{data,api,append}}/>
      <div className="cat-grid"><div className="cat-list">
        {items.map((s,i)=><button type="button" aria-pressed={i===active} key={i} onClick={()=>choose(i)}>
          <small>{s.category} · {s.visible?'Listed':'Hidden'}</small>
          <strong>{s.name||'New service'}</strong>
          <small>{s.pricing==='Quote'?'On enquiry':(s.pricing==='From'?'From ':'')+currency+' '+s.amount} · {s.duration} min</small>
        </button>)}
      </div>
      <div className="cat-edit" key={active}>
        <label>Service name<input required maxLength={100} value={item.name} onChange={e=>patch({name:e.target.value})}/></label>
        <label>Category<input required maxLength={60} list="categories" value={item.category} onChange={e=>patch({category:e.target.value})}/></label>
        <datalist id="categories">{[...new Set(items.map(s=>s.category))].map(c=><option key={c}>{c}</option>)}</datalist>
        <label className="wide">Description<textarea rows="2" maxLength={350} value={item.description} onChange={e=>patch({description:e.target.value})}/></label>
        <label>Price type<select value={item.pricing} onChange={e=>patch({pricing:e.target.value})}>
          <option>Fixed</option><option value="From">Starting price</option><option value="Quote">On enquiry</option>
        </select></label>
        {item.pricing!=='Quote'&&<label>Price · {currency}<input type="number" min="0" max="9999999.99" step="0.01" required value={item.amount} onChange={e=>patch({amount:e.target.value})}/></label>}
        <label>Minutes<input type="number" min="5" max="480" required value={item.duration} onChange={e=>patch({duration:e.target.value})}/></label>
        {item.pricing==='Fixed'&&<label>Deposit · {currency}<input type="number" min="0" step="0.01" max={item.amount} value={item.deposit} onChange={e=>patch({deposit:e.target.value})}/></label>}
        <label className="wide"><input type="checkbox" checked={item.visible} onChange={e=>patch({visible:e.target.checked})}/> List publicly on my published site and embeds</label>
        <button type="button" disabled={items.length<2} onClick={()=>{if(confirm('Remove this service when you save? Past bookings stay unchanged.')){
          setItems(items.filter((_,i)=>i!==active));choose(Math.max(0,active-1))}}}>Remove service</button>
      </div></div>
      <p>{data.payments?'For confirmed appointments, generate a payment link to collect the deposit or the full fixed price if the deposit is zero.':'Online payments are off. Deposit settings alone do not collect money.'}</p>
    </section>
    <section className="card"><h2>Online scheduling</h2>
      <label><input type="checkbox" checked={schedule.enabled} onChange={e=>set({...schedule,enabled:e.target.checked})}/> Accept appointment requests</label>
      <p>Times use {zone}. Requested and confirmed visits reserve the full service duration. Cancel unwanted requests to free the time.</p>
      {schedule.enabled&&<details><summary>Staff calendars · {schedule.staffIds.length||'Shared'}</summary>
        <p>Leave all unchecked for one shared calendar. Selected staff names appear publicly and can take appointments in parallel. Unassigned visits block everyone.</p>
        {data.members.filter(m=>!m.disabled).map(m=><label key={m.id}><input type="checkbox" checked={schedule.staffIds.includes(m.id)}
          onChange={e=>set({...schedule,staffIds:e.target.checked?[...schedule.staffIds,m.id]:schedule.staffIds.filter(id=>id!==m.id)})}/> {m.name}</label>)}
      </details>}
      {schedule.enabled&&<><div className="cat-days">{weekdays.map((d,i)=><button key={d} type="button" aria-pressed={schedule.days.includes(i+1)}
        onClick={()=>set({...schedule,days:schedule.days.includes(i+1)?schedule.days.filter(x=>x!==i+1):[...schedule.days,i+1]})}>{d}</button>)}</div>
        <div className="cat-edit">{['open','close'].map(k=><label key={k}>{k==='open'?'Opens':'Closes'}<input required type="time" value={schedule[k]} onChange={e=>set({...schedule,[k]:e.target.value})}/></label>)}</div></>}
    </section>
    <div className="cat-head card"><div>{notice&&<p role="alert">{notice}</p>}<Link to="/desk/integrations">Website integrations →</Link></div>
      <button type="submit" className="gold" disabled={busy}>Save catalogue</button></div>
  </form>
}

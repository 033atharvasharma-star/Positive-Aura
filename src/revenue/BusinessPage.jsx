import React,{useState} from 'react'
import './businessPage.css'

export function PublicLinks({data,edit}){
  const [status,setStatus]=useState('')
  const s=data.page
  if(!s)return null
  const url=s.websiteUrl || window.location.origin+'/enquire/'+data.id
  const share='https://wa.me/?text='+encodeURIComponent(data.profile.name+' · '+url)
  async function copy(){
    try{await navigator.clipboard.writeText(url);setStatus('Link copied')}
    catch{setStatus('Select the address above and copy it.')}
  }
  return <section className="card business-links">
    <div><h2>{s.published?'Public website':'Public enquiry form'}</h2>
      <a href={url} target="_blank" rel="noopener noreferrer">{url}</a></div>
    <div className="page-actions">
      <a href={url} target="_blank" rel="noopener noreferrer">Website ↗</a>
      <button onClick={copy}>Copy link</button>
      <a href={share} target="_blank" rel="noopener noreferrer">Share on WhatsApp ↗</a>
      {s.whatsapp && <a href={'https://wa.me/'+s.whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp chat ↗</a>}
      {edit && <button onClick={edit}>{s.published?'Edit website':'Create website'}</button>}
    </div>
    {status && <small role="status">{status}</small>}
  </section>
}

export function BusinessPage({data,save,busy}){
  const s=data.page
  const [draft,update]=useState(()=>({...s, slug:s.slug || data.profile.name.toLowerCase().replace(/[^a-z0-9]+/g,'-').slice(0,48).replace(/^-|-$/g,'')}))
  const [saved,setSaved]=useState(false)
  function change(key,value){update({...draft,[key]:value});setSaved(false)}
  function field(key,title,type='text',hint='',max=600){
    return <label>{title}<input type={type} value={draft[key]} placeholder={hint} maxLength={max}
      onChange={e=>change(key,e.target.value)}/></label>
  }
  async function publish(e){
    e.preventDefault()
    const {slug,domain,website,whatsapp,template,title,description,cta,color,logo,image}=draft
    if(await save('site',{published:true,slug,domain,website,whatsapp,template,
      ...(s.premium?{title,description,cta,color,logo,image}:{})}))setSaved(true)
  }
  return <section className="card page-editor">
    <h2>Customer website</h2>
    <p>{data.profile.category} · Choose one of two starter designs. Both send appointment requests to Enquiries.</p>
    <form onSubmit={publish}>
      <fieldset disabled={busy}>
        <div className="page-choices">{s.choices.map((name,i)=>{
          const template=i?'directory':'editorial'
          return <button type="button" key={template} aria-pressed={template===draft.template} onClick={()=>change('template',template)}>
            <span className={'sample '+template} style={{backgroundColor:draft.color}} aria-hidden="true">
              <span/><span/><span/></span>
            <strong>{name}</strong><small>{i?'Request form first':'Services first'}</small>
          </button>
        })}</div>
        <div className="page-fields">
          <label>Business address<input required value={draft.slug} readOnly={!!s.slug} pattern="[a-z0-9][a-z0-9\-]{1,46}[a-z0-9]"
            onChange={e=>change('slug',e.target.value.toLowerCase())}/></label>
          {field('domain','Your own domain (optional)','text','book.example.com',253)}
          {field('website','Existing website (optional)','url','https://example.com')}
          {field('whatsapp','Public WhatsApp with country code','tel','+91 …',30)}
        </div>
        <p>{draft.slug || 'business'}.aura6media.com · {s.subdomainLive?'Connected':'Needs DNS setup'}</p>
        {draft.domain && <p>{draft.domain} · {s.customLive && draft.domain===s.domain?'Connected':'Awaiting ownership verification and DNS setup'}</p>}
        <p>Publishing reserves your business address. Contact Aura6Media with your domain and workspace ID <code>{data.id}</code> to activate it. Until then, share the website link above.</p>
        <h3>Custom branding · {s.premium?'Included':'Paid plans'}</h3>
        {s.premium?<div className="page-fields">
          {field('title','Headline','text','',80)}
          {field('cta','Button label','text','',40)}
          {field('description','Intro and social description','text','',200)}
          {field('color','Brand colour','color')}
          {field('logo','Logo URL','url','https://…')}
          {field('image','Cover photo URL','url','https://…')}
        </div>:<p>Upgrade to change colours, logo, cover photo, heading, button and social description.</p>}
        <p>Customers will see your business name, industry, services, listed prices, opening hours and any contact links above.</p>
        <div className="page-actions">
          <button className="publish" type="submit">{s.published?'Publish changes':'Publish website'}</button>
          {s.published && <button type="button" onClick={()=>{setSaved(false);save('site',{published:false})}}>Unpublish website</button>}
        </div>
        {saved && <p role="status">Published. Copy the link above to share your page.</p>}
      </fieldset>
    </form>
    {s.published && <details><summary>Social preview</summary>
      <img loading="lazy" alt={'Share card for '+data.profile.name} src={s.websiteUrl+'/share.png'}/>
      <p>{s.description || s.title}</p></details>}
  </section>
}

export const stages=['New','Contacted','Qualified','Follow-up due','Booked','Completed','Lost']
export const outcomes=['Requested','Confirmed','Completed','Cancelled','No-show']
export const sources=['Instagram','WhatsApp','Website','Phone','Walk-in','Referral','Advertisement','Other']
const formatters=new Map()
export function day(d,zone='Asia/Kolkata'){
 if(!formatters.has(zone))formatters.set(zone,new Intl.DateTimeFormat('sv-SE',{timeZone:zone}))
 return formatters.get(zone).format(new Date(d))
}
export const shift=(d,n)=>new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10)
export function localTime(d,zone){
  return day(d,zone)+'T'+new Date(d).toLocaleTimeString('en-GB',{timeZone:zone,hour:'2-digit',minute:'2-digit'})
}
export function utc(local,zone){
  let target=Date.parse(local+'Z'),guess=target
  for(let i=0;i<3;i++) guess+=target-Date.parse(localTime(guess,zone)+'Z')
  if(localTime(guess,zone)!==local) throw Error('Choose a valid local time.')
  return new Date(guess).toISOString()
}
export const booked=a=>['Completed','Confirmed'].includes(a.status)
export const group=(arr,key)=>arr.reduce((m,x)=>{let k=x[key]||'Unspecified';m[k]=(m[k]||0)+1;return m},Object.create(null))
export function report(data,from,to,now=Date.now()){
 const zone=data.profile.zone, today=day(now,zone), inside=v=>v&&day(v,zone)>=from&&day(v,zone)<=to
 const leads=data.leads.filter(l=>inside(l.createdAt)), appointments=data.bookings.filter(b=>inside(b.at))
 const confirmed=new Set(data.bookings.filter(booked).map(a=>a.leadId))
 const pending=data.tasks.filter(t=>!t.doneAt).sort((a,b)=>a.at.localeCompare(b.at))
 const active=leads.filter(l=>!['Lost','Completed','Booked'].includes(l.stage))
 const converted=leads.filter(l=>confirmed.has(l.id)).length
 const recorded=appointments.filter(booked)
 const total=a=>a.reduce((n,l)=>n+l.value,0)
 const days=new Map(),points=[]
 for(let d=from;d<=to;d=shift(d,1)){
  const point={day:d,count:0,converted:0,value:0,bookings:0,visits:0,rate:0}
  days.set(d,point);points.push(point)
 }
 for(const l of leads){const point=days.get(day(l.createdAt,zone));point.count++;if(confirmed.has(l.id))point.converted++;point.rate=Math.round(1000*point.converted/point.count)/10}
 for(const b of appointments){const point=days.get(day(b.at,zone));point.visits++;if(booked(b)){point.bookings++;point.value+=b.value}}
 return {leads,appointments,recorded,converted,pending,points,active,amount:total(recorded),potential:total(active),
   rate:leads.length?Math.round(1000*converted/leads.length)/10:0,
   due:pending.filter(t=>day(t.at,zone)===today),late:pending.filter(t=>day(t.at,zone)<today),
   upcoming:pending.filter(t=>day(t.at,zone)>today),created:data.tasks.filter(t=>inside(t.createdAt)),done:data.tasks.filter(t=>inside(t.doneAt))}
}
export function parseCSV(text){
 let rows=[],row=[],s='',quoted=false,closed=false
 for(let i=0;i<=text.length;i++){
  const c=text[i]??'\n'
  if(quoted){
   if(c==='"'&&text[i+1]==='"'){s+='"';i++}
   else if(c==='"'){quoted=false;closed=true}
   else s+=c
  }else if(c===','||c==='\n'||c==='\r'){
   row.push(s.trim());s='';closed=false
   if(c!==','){if(row.some(Boolean))rows.push(row);row=[]}
  }else if(c==='"'&&!s&&!closed)quoted=true
  else if(closed||c==='"')throw Error('Check CSV quotation marks.')
  else s+=c
 }
 const fields=['name','phone','email','service','source','message','value']
 if(quoted||rows.shift()?.join(',')!==fields.join(',')||!rows.length||rows.length>100)throw Error('Use the template header and 1–100 complete rows.')
 return rows.map((r,i)=>{
  if(r.length!==7||!r[0]||!(r[1]||r[2])||!r[3]||!sources.includes(r[4])||!/^(?:\d{1,7}(?:\.\d{1,2})?)?$/.test(r[6]))throw Error('Check row '+(i+2))
  return {...Object.fromEntries(fields.map((k,j)=>[k,r[j]])),value:minor(r[6])}
 })
}
export function minor(v){
 if(!/^\d{1,7}(\.\d{1,2})?$/.test(String(v||'0')))throw Error('Enter a positive amount with up to two decimals.')
 const [a,b='']=String(v||0).split('.')
 return +a*100+Number(b.padEnd(2,'0'))
}

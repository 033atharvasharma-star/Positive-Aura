import test from 'node:test'
import assert from 'node:assert/strict'
import {seed,simulate} from '../src/revenue/demo.js'
import {day,report,utc,parseCSV,minor} from '../src/revenue/metrics.mjs'

const today=day(Date.now())
const run=data=>report(data,today,today)
test('booking transitions change totals and distinct conversion',()=>{
 let data=seed()
 const base=run(data),leadId=data.leads[0].id,at=new Date().toISOString()
 data=simulate(data,'booking',{leadId,status:'Confirmed',at,value:1000})
 data=simulate(data,'booking',{leadId,status:'Completed',at,value:1100})
 assert.equal(run(data).amount,base.amount+2100)
 assert.equal(run(data).converted,base.converted+1)
 data=simulate(data,'booking',{...data.bookings[0],status:'Cancelled'})
 assert.equal(run(data).amount,base.amount+1000)
 assert.equal(data.leads[0].stage,'Booked')
})
test('follow-up due, rescheduled and completed',()=>{
 let d=seed(),t=run(d).late[0]
 assert.equal(run(d).due.length,4)
 d=simulate(d,'task',{...t,at:new Date().toISOString()})
 assert.equal(run(d).late.length,0)
 assert.equal(run(d).due.length,5)
 d=simulate(d,'task',{...t,doneAt:new Date().toISOString()})
 assert.equal(run(d).due.length,4)
 assert.equal(run(d).done.length,1)
})
test('date boundaries use the business zone, with invalid DST times rejected',()=>{
 assert.equal(utc('2026-01-01T00:00','Asia/Kolkata'),'2025-12-31T18:30:00.000Z')
 assert.throws(()=>utc('2026-03-29T01:30','Europe/London'))
 assert.equal(report(seed(),'2000-01-01','2000-02-01').rate,0)
})
test('quoted CSV, minor units and malformed rows',()=>{
 const header='name,phone,email,service,source,message,value\n'
 const records=parseCSV(header+'Test,,u@example.invalid,Colour,Website,"Red, please",99.99')
 assert.equal(records[0].value,9999)
 assert.equal(records[0].message,'Red, please')
 assert.throws(()=>parseCSV(header+'Test,,,,Website,"oops,13'))
 assert.throws(()=>minor('1.234'))
})
test('repeat enquiries share one profile and erasure removes associated history',()=>{
 const d=seed(),c=d.customers[0]
 const updated=simulate(d,'create',{name:c.name,email:c.email,service:'Bridal makeup',value:10000})
 assert.equal(updated.customers.length,d.customers.length)
 assert.equal(run(updated).leads.length,run(d).leads.length+1)
 const clean=simulate(updated,'erase',{leadId:updated.leads[0].id})
 assert.ok(!clean.leads.some(l=>l.customerId===c.id))
 assert.ok(clean.events.every(e=>clean.leads.some(l=>l.id===e.leadId)))
})

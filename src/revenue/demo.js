import { day, shift, utc, booked } from './metrics.mjs';
const uid = () => crypto.randomUUID();
const names = ['Ananya Mehta', 'Riya Kapoor', 'Aarav Shah', 'Ishita Rao', 'Priya Malhotra', 'Naina Joshi', 'Aditya Arora', 'Mira Patel', 'Sana Khan', 'Veda Desai', 'Rhea Sethi', 'Tara Singh', 'Kabir Roy', 'Aditi Jain', 'Arjun Das', 'Nisha Kapoor', 'Zoya Mirza', 'Kiara Sen', 'Nitya Batra', 'Varun Nair', 'Meera Kumar', 'Avni Gupta', 'Arya Bose', 'Samir Gill', 'Sara Anand', 'Anika Rai', 'Mahi Chopra', 'Eva Sinha', 'Ira Reddy', 'Karan Verma', 'Diya Menon', 'Nisha Roy'];
export function seed() {
  const profile = {
    name: 'Maison Élan',
    category: 'Luxury salon',
    city: 'Indore',
    zone: 'Asia/Kolkata',
    currency: 'INR',
    country: 'India',
    services: 'Bridal makeup | 18000\nHair colour | 4500\nHair spa | 2200\nKeratin treatment | 6500\nSignature facial | 3800\nCut & style | 1600',
    voice: 'Warm and personal',
    hours: '10 am – 8 pm'
  };
  const members = ['Aisha Sharma', 'Neha Roy', 'Vivaan Shah', 'Simran Kaur'].map((name, i) => ({
    id: 's' + i,
    name,
    role: ['Owner', 'Manager', 'Staff', 'Staff'][i]
  }));
  const customers = names.map((name, i) => ({
    name,
    id: 'c' + i,
    email: 'guest' + i + '@example.invalid',
    phone: '',
    preference: 'Email',
    consent: 'Unknown'
  }));
  const stamp = (d, h, m = 0) => utc(shift(day(Date.now()), -d) + 'T' + String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0'), profile.zone);
  const leads = [],
    tasks = [],
    bookings = [],
    events = [];
  const days = [5, 8, 6, 12, 9, 14, 11, 4, 7, 3, 5, 8, 6, 5, 2, 3, 6, 5, 2, 4, 6, 4, 6, 8, 3, 7, 4, 5, 3, 5];
  for (let d = 0; d < days.length; d++) for (let j = 0; j < days[d]; j++) {
    let i = leads.length,
      id = 'e' + i,
      customerId = 'c' + i % names.length,
      assignee = 's' + i % 4;
    let [service, price] = profile.services.split('\n')[(i + d) % 6].split(' | ');
    let stage = ['New', 'Qualified', 'Contacted', 'New', 'Follow-up due', 'Qualified', 'Booked', 'Completed', 'Completed', 'Lost', 'Booked'][i % 11];
    if (d === 0) stage = ['New', 'Qualified', 'Contacted', 'New', 'Booked'][j];
    const createdAt = d ? stamp(d, 19 - j, 15) : new Date(Math.max(Date.parse(stamp(0, 0)), Date.now() - (5 + 27 * j) * 60000)).toISOString();
    const source = ['Instagram', 'WhatsApp', 'Website', 'Phone', 'Instagram', 'Referral', 'WhatsApp'][i % 7];
    const message = i === 0 ? 'Hi, I’m getting married in February. Could we discuss bridal looks and a trial?' : 'Could you share details and timings for ' + service.toLowerCase() + '?';
    const value = +price * 100;
    leads.push({
      id,
      customerId,
      service,
      source,
      stage,
      assignee,
      value,
      createdAt,
      message,
      reason: stage === 'Lost' ? 'Timing' : ''
    });
    events.push({
      leadId: id,
      id: 'ev' + i,
      type: 'Enquiry received',
      createdAt,
      text: message
    });
    if (['Booked', 'Completed'].includes(stage) || i % 11 === 9) bookings.push({
      id: 'b' + i,
      leadId: id,
      at: stamp(d, 16 - j % 6),
      assignee,
      value,
      service,
      status: stage === 'Booked' ? 'Confirmed' : stage === 'Completed' ? 'Completed' : i % 2 ? 'Cancelled' : 'No-show'
    });
  }
  ;
  [5, 1, 6, 2, 12, 15, 16, 28, 36].forEach((i, k) => {
    const l = leads[i];
    tasks.push({
      leadId: l.id,
      id: 't' + i,
      assignee: l.assignee,
      at: stamp(k === 0 ? 1 : k < 5 ? 0 : -k + 4, 9 + k, 30),
      createdAt: l.createdAt,
      note: ['Confirm consultation', 'Share colour options', 'Call about hair spa', 'Discuss treatment', 'Confirm trial date'][k] || 'Check preferred time'
    });
  });
  return {
    profile,
    leads,
    customers,
    tasks,
    events,
    members,
    bookings,
    role: 'Owner',
    id: 'demo'
  };
}
export function simulate(state, action, p) {
  const d = structuredClone(state),
    now = new Date().toISOString();
  const log = (leadId, type, text = '') => d.events.unshift({
    id: uid(),
    leadId,
    type,
    text,
    createdAt: now
  });
  function add(x) {
    let c = d.customers.find(c => x.email && x.email === c.email || x.phone && x.phone === c.phone);
    if (!c) {
      c = {
        id: uid(),
        name: x.name,
        phone: x.phone,
        email: x.email,
        consent: x.consent || 'Unknown',
        preference: x.preference || ''
      };
      d.customers.unshift(c);
    }
    const lead = {
      ...x,
      id: uid(),
      customerId: c.id,
      stage: 'New',
      createdAt: now
    };
    d.leads.unshift(lead);
    log(lead.id, 'Enquiry received', x.message);
  }
  if (action === 'import') p.rows.slice().reverse().forEach(add);
  if (action === 'create') add(p);
  if (action === 'remove') {
    d.members = d.members.filter(m => m.id !== p.id);
    d.former=[...(d.former||[]),state.members.find(m=>m.id===p.id)]
    for (const row of [...d.leads,...d.tasks.filter(t=>!t.doneAt),...d.bookings.filter(b=>['Requested','Confirmed'].includes(b.status))]) if(row.assignee===p.id) row.assignee=p.replacement||null;
  }
  if (action === 'profile') d.profile = p;
  if (action === 'member') {
    if (p.id) Object.assign(d.members.find(m => m.id === p.id), p);else d.members.push({
      ...p,
      id: uid(),
      name: p.email.split('@')[0]
    });
  }
  const l = d.leads.find(l => l.id === p.leadId);
  if (l) {
    const {
      leadId,
      id,
      ...fields
    } = p;
    if (action === 'erase') {
      const ids = d.leads.filter(x => x.customerId === l.customerId).map(x => x.id);
      for (const key of ['tasks', 'bookings', 'events']) d[key] = d[key].filter(x => !ids.includes(x.leadId));
      d.customers = d.customers.filter(x => x.id !== l.customerId);
      d.leads = d.leads.filter(x => !ids.includes(x.id));
      return d;
    }
    if (action === 'edit') {
      if (l.assignee !== fields.assignee) for (const t of d.tasks) if (t.leadId === l.id && !t.doneAt) t.assignee = fields.assignee;
      Object.assign(l, fields);
    }
    if (action === 'customer') Object.assign(d.customers.find(c => c.id === l.customerId), fields);
    if (action === 'task' || action === 'booking') {
      const rows = action === 'task' ? d.tasks : d.bookings;
      if (id) Object.assign(rows.find(a => a.id === id), fields);else rows.unshift({
        ...p,
        id: uid(),
        createdAt: now
      });
      if (action === 'booking') {
        const active = rows.filter(b => b.leadId === leadId && booked(b));
        l.stage = active.some(b => b.status === 'Completed') ? 'Completed' : active.length ? 'Booked' : 'Contacted';
      }
    }
    log(l.id, {
      edit: 'Enquiry updated',
      customer: 'Contact updated',
      task: p.doneAt ? 'Follow-up completed' : 'Follow-up scheduled',
      booking: 'Appointment · ' + p.status,
      note: 'Staff note',
      draft: p.approved ? 'Approved draft' : 'Saved draft',
      flag: 'Draft flagged'
    }[action], p.text || p.note || p.reason || p.stage || '');
  }
  return d;
}

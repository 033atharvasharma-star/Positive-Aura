import React, { useId, useState } from 'react';
const paths = {
  catalogue:'M3 4h18v16H3z M7 9h10 M7 14h10',
  integrations:'M3 12a9 9 0 0 0 18 0 9 9 0 0 0-18 0 M3 12h18 M12 3q-8 9 0 18 8-9 0-18',
  overview: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  revenue: 'M3 3v18h18 M7 15l4-5 4 2 6-7 M16 5h5v5',
  enquiries: 'M3 5h18v13H9l-6 4z M7 10h10 M7 14h6',
  customers: 'M15 20v-2a6 5 0 00-12 0v2 M13 7a4 4 0 11-8 0 4 4 0 018 0 M16 4q6 3 0 7 M17 14q5 0 5 6',
  appointments: 'M3 5h18v16H3z M7 3v5 M17 3v5 M3 10h18 M8 15l3 3 5-5',
  follow: 'M21 12a9 9 0 11-9-9q5 0 8 4 M20 3v5h-5 M12 7v6l3 2',
  assistant: 'M10 3Q11 12 19 13Q11 14 10 22Q9 14 1 13Q9 12 10 3Z M19 2v6 M16 5h6',
  reports: 'M4 20V9h3v11z M11 20V4h3v16z M18 20v-7h3v7z',
  team:'M8 11a4 4 0 1 0 0-8 4 4 0 1 0 0 8 M1 21v-2a7 5 0 0 1 14 0v2 M16 4a4 4 0 0 1 0 7 M17 14q6 0 6 7',
  settings: 'M10 2h4l1 3 3 1 3 3-1 3 1 3-3 4-3 0-1 3h-4l-1-3-3-1-3-3 1-3-1-3 3-3 3-1z M15 12a3 3 0 11-6 0 3 3 0 016 0',
  search: 'M17 10a7 7 0 11-14 0 7 7 0 0114 0 M15 15l6 6',
  bell: 'M9 20q3 4 6 0 M3 17q2-3 2-7a7 7 0 0114 0q0 4 2 7Z M12 2v1',
  plus: 'M5 12h14 M12 5v14',
  next: 'M9 6l6 6-6 6',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  down: 'M6 9l6 6 6-6',
  close: 'M5 5l14 14M19 5L5 19',
  menu: 'M3 5h18M3 12h18M3 19h18',
  value: 'M3 6h17v15H3z M3 6l14-4v4 M21 12h-6v4h6z',
  rate: 'M4 20L20 4 M9 7a3 3 0 11-6 0 3 3 0 016 0 M21 17a3 3 0 11-6 0 3 3 0 016 0',
  Instagram: 'M7 3h10q4 0 4 4v10q0 4-4 4H7q-4 0-4-4V7q0-4 4-4 M16 12a4 4 0 11-8 0 4 4 0 018 0 M17 7h.4',
  WhatsApp: 'M3 21l1-5a9 9 0 113 4z M9 8q0 6 7 8l1-2-3-1-1 1-3-3 1-1-1-3z',
  Website: 'M21 12a9 9 0 11-18 0 9 9 0 0118 0 M3 12h18 M12 3q-8 9 0 18 8-9 0-18',
  Phone: 'M5 3l4 1 1 5-2 2 5 5 3-2 5 2v4Q5 22 3 5z',
  check: 'M4 12l5 5L20 6'
};
export function I({
  n,
  size = 18
}) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"><path d={paths[n] || paths.customers} /></svg>;
}
export function Avatar({
  name
}) {
  return <span className={'avatar color' + (name.charCodeAt(0) + name.length) % 5}>{name.split(' ').slice(0, 2).map(x => x[0]).join('').toUpperCase()}</span>;
}
export const Badge = ({
  v
}) => <span className={'badge ' + v.split(' ')[0]}>{v}</span>;
export const Empty = ({
  children
}) => <div className="empty">{children || 'No records in this view.'}</div>;
export function Btn({
  icon,
  children,
  primary,
  ...props
}) {
  return <button type="button" className={primary ? 'btn primary' : 'btn'} {...props}>{icon && <I n={icon} />}{children}</button>;
}
export function Field({
  label,
  name,
  value,
  options,
  long,
  ...props
}) {
  const fields = {
    name,
    defaultValue: value ?? '',
    ...props
  };
  return <label className={long ? 'span' : ''}>{label}{options ? <select {...fields}>{options.map(x => <option key={x.id ?? x} value={x.id ?? x}>{x.name ?? x}</option>)}</select> : long ? <textarea rows="3" {...fields} /> : <input {...fields} />}</label>;
}
export function Chart({
  values,
  small = false,
  color = '#e7c482',
  label,
  format = String
}) {
  const id = useId(),
    [hover, set] = useState(null);
  const max = Math.max(1, ...values),
    h = small ? 38 : 175,
    w = small ? 112 : 640;
  const pts = values.map((v, i) => [values.length === 1 ? w / 2 : i * w / (values.length - 1), h - 4 - (h - 10) * v / max]);
  let path = 'M' + pts[0];
  pts.slice(1).forEach(([x, y], i) => {
    let [a, b] = pts[i],
      mid = (a + x) / 2;
    path += ' C' + mid + ',' + b + ' ' + mid + ',' + y + ' ' + x + ',' + y;
  });
  return <div className={small ? 'spark' : 'plot'} onMouseLeave={() => set(null)} onMouseMove={e => {
    if (!small) {
      const r = e.currentTarget.getBoundingClientRect();
      set(Math.min(values.length - 1, Math.max(0, Math.round((e.clientX - r.left) / r.width * (values.length - 1)))));
    }
  }}>
 <svg viewBox={'0 0 ' + w + ' ' + h} width="100%" height="100%" preserveAspectRatio="none" style={{
      overflow: 'visible'
    }}>
 <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop stopColor={color} stopOpacity=".31" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient></defs>
 <path d={path + ' L' + pts.at(-1)[0] + ' ' + h + ' L' + pts[0][0] + ' ' + h + 'Z'} fill={'url(#' + id + ')'} />
 <path d={path} stroke={color} fill="none" strokeWidth={small ? 1.7 : 2.5} vectorEffect="non-scaling-stroke" />
 {!small && pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={hover === i ? 6 : pts.length > 31 ? 0 : 3.5} stroke={color} strokeWidth="2" fill="#191919" />)}
 </svg>{!small && hover != null && pts[hover] && <b className="tip" style={{
      left: Math.max(14, Math.min(86, pts[hover][0] / w * 100)) + '%'
    }}>{label(hover)} · {format(values[hover])}</b>}</div>;
}

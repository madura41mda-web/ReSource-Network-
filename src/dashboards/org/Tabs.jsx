import React, { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Download, Printer } from 'lucide-react';
import { useStore } from '../../store/store';
import { Card, Counter, Empty, Field, Magnetic, SectionTitle, Stat, StatusBadge } from '../../ui';
import { ProgressBar, Stars, download, esc, fmtDate, toCsv } from './parts';

const tip = { background: '#0F1112', border: '1px solid rgba(242,240,234,.12)', borderRadius: 12, color: '#F2F0EA' };

export function Capacity({ d }) {
  const { actions } = useStore();
  const o = d.org;
  const [intake, setIntake] = useState(o.dailyIntake);
  const [storage, setStorage] = useState(o.storage);
  const [people, setPeople] = useState(o.peopleCapacity);
  const used = (o.receivedToday || 0) + d.incomingQty;
  const pct = o.dailyIntake ? (used / o.dailyIntake) * 100 : 0;
  return (
    <div className="grid lg:grid-cols-2 gap-6">
      <div className="space-y-4">
        <SectionTitle>Capacity today</SectionTitle>
        <Card className="p-6">
          <div className="label">Remaining intake</div>
          <div className="font-display text-5xl text-pop"><Counter value={d.remaining} /> <span className="text-xl text-bone-dim">of {o.dailyIntake}</span></div>
          <div className="my-4"><ProgressBar pct={pct} tone={pct > 85 ? 'coral' : 'pop'} /></div>
          <div className="grid grid-cols-3 gap-3 text-sm">
            <div><div className="label">Received</div>{o.receivedToday || 0}</div>
            <div><div className="label">Incoming</div>{d.incomingQty}</div>
            <div><div className="label">Storage</div>{o.storage}</div>
          </div>
        </Card>
        <Card className="p-6">
          <div className="label">Non-perishables and clothing stock</div>
          <p className="text-sm text-bone-muted">Phase 2. Clothing, fabric and dry goods inventory will appear here once those categories open.</p>
        </Card>
      </div>
      <div>
        <SectionTitle>Declared capacity</SectionTitle>
        <Card className="p-6 space-y-4">
          <Field label="Daily intake limit"><input type="number" min="1" className="input" value={intake} onChange={(e) => setIntake(e.target.value)} /></Field>
          <Field label="People served capacity"><input type="number" min="1" className="input" value={people} onChange={(e) => setPeople(e.target.value)} /></Field>
          <Field label="Storage"><select className="input" value={storage} onChange={(e) => setStorage(e.target.value)}><option>Dry</option><option>Cold</option><option>Dry + cold</option></select></Field>
          <Magnetic onClick={() => {
            if (!(Number(intake) > 0) || !(Number(people) > 0)) return actions.say('Enter valid numbers.', 'warn');
            actions.updateOrgCapacity(o.id, { dailyIntake: Number(intake), peopleCapacity: Number(people), storage });
            actions.say('Capacity updated.');
          }}>Save capacity</Magnetic>
        </Card>
      </div>
    </div>
  );
}

export function Reach({ d }) {
  const [range, setRange] = useState('week');
  const s = d.stats;
  const data = useMemo(() => {
    const days = range === 'week' ? 7 : 30;
    const out = [];
    for (let i = days - 1; i >= 0; i--) {
      const start = new Date(); start.setHours(0, 0, 0, 0); start.setDate(start.getDate() - i);
      const end = +start + 86400000;
      const people = d.deliveredTasks.filter((t) => t.deliveredAt >= +start && t.deliveredAt < end).reduce((a, t) => a + (t.peopleServed || 0), 0);
      out.push({ day: start.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }), people });
    }
    return out;
  }, [d.deliveredTasks, range]);
  const monthPeople = d.deliveredTasks.filter((t) => t.deliveredAt > Date.now() - 30 * 86400000).reduce((a, t) => a + (t.peopleServed || 0), 0);
  return (
    <div className="space-y-6">
      <SectionTitle right={<div className="flex gap-2">{['week', 'month'].map((r) => <button key={r} type="button" onClick={() => setRange(r)} className={`text-xs px-3 py-1.5 rounded-full border ${range === r ? 'bg-pop text-ink border-pop' : 'border-bone/15 text-bone-muted'}`}>{r === 'week' ? '7 days' : '30 days'}</button>)}</div>}>People reached</SectionTitle>
      <div className="grid sm:grid-cols-3 gap-4">
        <Stat label="People served this week" value={s.peopleWeek} accent="sky" />
        <Stat label="People served this month" value={monthPeople} />
        <Stat label="All time" value={s.people} accent="bone" hint="aggregate counts only" />
      </div>
      <Card className="p-5">
        <div style={{ width: '100%', height: 280 }}>
          <ResponsiveContainer>
            <BarChart data={data} margin={{ top: 10, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid stroke="rgba(242,240,234,.07)" vertical={false} />
              <XAxis dataKey="day" stroke="#6B6F6D" fontSize={11} tickLine={false} interval={range === 'week' ? 0 : 4} />
              <YAxis stroke="#6B6F6D" fontSize={11} tickLine={false} axisLine={false} />
              <Tooltip contentStyle={tip} cursor={{ fill: 'rgba(200,255,46,.06)' }} />
              <Bar dataKey="people" fill="#C8FF2E" radius={[6, 6, 0, 0]} animationDuration={900} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <p className="text-xs text-bone-dim mt-2">Totals only. No personal data about beneficiaries is stored.</p>
      </Card>
    </div>
  );
}

function receiptHtml(d, t) {
  const l = d.listingOf(t.listingId); const g = d.giverOf(t.giverId); const c = d.collectorOf(t.collectorId);
  return `<!doctype html><html><head><meta charset="utf-8"><title>Receipt ${esc(t.id)}</title><style>body{font-family:system-ui;max-width:560px;margin:40px auto;color:#111}h1{font-size:22px}td{padding:6px 0;border-bottom:1px solid #ddd}td:first-child{color:#666;width:42%}</style></head><body><h1>Donation receipt</h1><p>${esc(d.org.name)}</p><table width="100%">
<tr><td>Receipt</td><td>${esc(t.id)}</td></tr><tr><td>Donor</td><td>${esc(g?.name)}</td></tr><tr><td>Collector</td><td>${esc(c?.name)}</td></tr><tr><td>Recipient</td><td>${esc(d.org.name)}</td></tr>
<tr><td>Item</td><td>${esc(l?.description)}</td></tr><tr><td>Quantity received</td><td>${esc(t.deliveredQty)} ${esc(l?.unit)}</td></tr><tr><td>People served</td><td>${esc(t.peopleServed)}</td></tr>
<tr><td>Picked up</td><td>${esc(fmtDate(t.pickedAt))}</td></tr><tr><td>Delivered</td><td>${esc(fmtDate(t.deliveredAt))}</td></tr></table><script>window.onload=function(){window.print()}<\/script></body></html>`;
}

export function History({ d }) {
  const rows = d.deliveredTasks;
  const csv = () => download(`${d.org.id}-deliveries.csv`, toCsv([
    ['Delivery', 'Giver', 'Collector', 'Item', 'Quantity', 'People served', 'Delivered at'],
    ...rows.map((t) => [t.id, d.giverOf(t.giverId)?.name, d.collectorOf(t.collectorId)?.name, d.listingOf(t.listingId)?.description, t.deliveredQty, t.peopleServed, new Date(t.deliveredAt).toISOString()]),
  ]));
  const print = (t) => {
    const w = window.open('', '_blank');
    if (!w) return;
    w.document.write(receiptHtml(d, t)); w.document.close();
  };
  return (
    <div>
      <SectionTitle right={rows.length > 0 && <Magnetic variant="ghost" onClick={csv}><Download size={14} /> Export CSV</Magnetic>}>Delivery history</SectionTitle>
      <div className="space-y-2">
        {rows.map((t) => {
          const l = d.listingOf(t.listingId);
          return (
            <Card key={t.id} className="p-4 flex flex-wrap items-center gap-x-6 gap-y-2">
              <div className="min-w-[180px] flex-1">
                <div className="font-medium">{t.deliveredQty} {l?.unit} · {l?.description}</div>
                <div className="text-xs text-bone-dim">{d.giverOf(t.giverId)?.name} via {d.collectorOf(t.collectorId)?.name}</div>
              </div>
              <div className="text-sm text-bone-muted">{fmtDate(t.deliveredAt)}</div>
              <div className="text-sm text-bone-muted">{t.peopleServed || 0} people</div>
              {l && <StatusBadge status={l.status} />}
              <button type="button" onClick={() => print(t)} className="text-sky text-sm inline-flex items-center gap-1"><Printer size={14} /> Receipt</button>
            </Card>
          );
        })}
      </div>
      {!rows.length && <Empty title="No deliveries yet" body="Verified deliveries are listed here with receipts." />}
    </div>
  );
}

export function Feedback({ d }) {
  const { state, actions } = useStore();
  const [sel, setSel] = useState(null);
  const [gScore, setG] = useState(5); const [cScore, setC] = useState(5); const [note, setNote] = useState(''); const [reason, setReason] = useState('');
  const recent = d.deliveredTasks.slice(0, 8);
  const task = recent.find((t) => t.id === sel);
  const rated = (t) => state.ratings.some((r) => r.taskId === t.id && r.fromId === d.org.id);
  return (
    <div className="grid lg:grid-cols-2 gap-6">
      <div>
        <SectionTitle>Pick a delivery</SectionTitle>
        <div className="space-y-2">
          {recent.map((t) => (
            <button key={t.id} type="button" onClick={() => setSel(t.id)} className={`w-full text-left card p-4 border ${sel === t.id ? 'border-pop' : ''}`}>
              <div className="font-medium">{d.listingOf(t.listingId)?.description}</div>
              <div className="text-xs text-bone-dim">{d.giverOf(t.giverId)?.name} · {fmtDate(t.deliveredAt)} {rated(t) && '· rated'}</div>
            </button>
          ))}
          {!recent.length && <Empty title="Nothing to rate" body="Rate givers and collectors after a delivery." />}
        </div>
      </div>
      <div>
        <SectionTitle>Rate or dispute</SectionTitle>
        {task ? (
          <Card className="p-6 space-y-5">
            <div><div className="label">Giver · {d.giverOf(task.giverId)?.name} (food quality, packaging)</div><Stars value={gScore} onChange={setG} /></div>
            <div><div className="label">Collector · {d.collectorOf(task.collectorId)?.name} (punctuality)</div><Stars value={cScore} onChange={setC} /></div>
            <Field label="Note"><input className="input" value={note} onChange={(e) => setNote(e.target.value)} /></Field>
            <Magnetic disabled={rated(task)} onClick={() => {
              actions.rate(task.id, d.org.id, task.giverId, gScore, note);
              actions.rate(task.id, d.org.id, task.collectorId, cScore, note);
              actions.say('Thanks. Ratings saved.');
            }}>{rated(task) ? 'Already rated' : 'Submit ratings'}</Magnetic>
            <div className="border-t border-bone/10 pt-5">
              <div className="label">Raise a dispute</div>
              <input className="input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="What went wrong?" />
              <div className="mt-3"><Magnetic variant="danger" onClick={() => {
                if (!reason.trim()) return actions.say('Describe the problem first.', 'warn');
                actions.raiseDispute(task.id, d.org.id, reason.trim()); setReason(''); actions.say('Dispute raised. Admin notified.');
              }}>Raise dispute</Magnetic></div>
            </div>
          </Card>
        ) : <Empty title="Select a delivery" body="Choose one on the left." />}
      </div>
    </div>
  );
}

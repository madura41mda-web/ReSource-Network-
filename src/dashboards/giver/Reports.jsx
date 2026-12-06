import React, { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card, Counter, Empty, Magnetic, SectionTitle, Stat, StatusBadge, Tag, inr } from '../../ui';
import { CONFIG } from '../../store/engine';
import { statsFor } from '../../store/store';
import { Chip, Toggle, buildRecords, download, fmtDate, fmtDateTime, toCsv, useLocal } from './helpers';

const TT = { background: '#0F1112', border: '1px solid rgba(242,240,234,.12)', borderRadius: 12, color: '#F2F0EA', fontSize: 12 };

/* ---------------- Rewards ---------------- */
export function Rewards({ state, giver }) {
  const rows = useMemo(() => {
    return state.payouts
      .filter((p) => p.giverId === giver.id)
      .map((p) => {
        const t = state.tasks.find((x) => x.id === p.taskId);
        const l = state.listings.find((x) => x.id === t?.listingId);
        return { ...p, desc: l?.description || '-', listingId: l?.id };
      })
      .sort((a, b) => b.at - a.at);
  }, [state, giver.id]);
  // Deliveries that are done but not yet paid (disputed or awaiting verification).
  const pending = state.listings.filter((l) => l.giverId === giver.id && ['DELIVERED', 'VERIFIED', 'DISPUTED'].includes(l.status));
  const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0);
  const month = rows.filter((r) => r.status === 'PAID' && r.at >= +monthStart).reduce((a, r) => a + r.giverReward, 0);
  const total = rows.filter((r) => r.status === 'PAID').reduce((a, r) => a + r.giverReward, 0);
  const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0);
  const today = rows.filter((r) => r.status === 'PAID' && r.at >= +todayStart).reduce((a, r) => a + r.giverReward, 0);

  const exportCsv = () => {
    download(`rewards-${giver.id}.csv`, toCsv([
      ['Date', 'Listing', 'Verified meals', 'Reward (INR)', 'Status'],
      ...rows.map((r) => [fmtDateTime(r.at), r.desc, r.meals, r.giverReward, r.status === 'PAID' ? 'Paid' : r.status === 'HELD_CAP' ? 'Held (daily cap)' : 'Pending']),
    ]));
  };

  return (
    <div className="space-y-5">
      <SectionTitle right={<Magnetic variant="ghost" onClick={exportCsv}>Download statement (CSV)</Magnetic>}>Rewards and earnings</SectionTitle>
      <div className="grid sm:grid-cols-3 gap-4">
        <Stat label="This month" value={month} prefix="₹" decimals={2} />
        <Stat label="All time" value={total} prefix="₹" decimals={2} accent="sky" />
        <Stat label="Today vs daily cap" value={today} prefix="₹" decimals={2} accent="bone" hint={`Cap ${inr(CONFIG.dailyPayoutCapGiver)} per day`} />
      </div>
      <Card className="p-5">
        <div className="text-xs text-bone-dim mb-3">Reward = ₹1.5 per verified meal. Paid only after delivery is verified. Payments are simulated.</div>
        {!rows.length && !pending.length && <Empty title="No rewards yet" body="Rewards appear once a delivery is verified." />}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-bone-dim text-xs uppercase tracking-wider">
              <tr><th className="py-2 pr-3">Listing</th><th className="pr-3">Verified</th><th className="pr-3">Reward</th><th className="pr-3">Date</th><th>Status</th></tr>
            </thead>
            <tbody>
              {pending.map((l) => (
                <tr key={l.id} className="border-t border-bone/8">
                  <td className="py-2.5 pr-3">{l.description}</td><td className="pr-3">-</td><td className="pr-3">-</td><td className="pr-3">-</td>
                  <td><Tag tone={l.status === 'DISPUTED' ? 'coral' : 'sky'}>{l.status === 'DISPUTED' ? 'On hold (dispute)' : 'Pending'}</Tag></td>
                </tr>
              ))}
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-bone/8">
                  <td className="py-2.5 pr-3">{r.desc}</td>
                  <td className="pr-3">{r.meals}</td>
                  <td className="pr-3 text-pop font-semibold">{inr(r.giverReward)}</td>
                  <td className="pr-3 text-bone-muted">{fmtDate(r.at)}</td>
                  <td><Tag tone={r.status === 'PAID' ? 'pop' : 'coral'}>{r.status === 'PAID' ? 'Paid' : r.status === 'HELD_CAP' ? 'Held (cap)' : 'Pending'}</Tag></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

/* ---------------- Impact and compliance ---------------- */
export function Impact({ state, giver }) {
  const s = statsFor(state, { giverId: giver.id });
  const records = buildRecords(state, giver.id);

  const exportCsv = () => {
    download(`donation-records-${giver.id}.csv`, toCsv([
      ['Record', 'Date', 'Donor', 'Recipient', 'Collector', 'Item', 'Quantity', 'Unit', 'Diet', 'People served', 'Status'],
      ...records.map((r) => [r.id, fmtDateTime(r.at), r.donor, r.recipient, r.collector, r.item, r.qty, r.unit, r.diet, r.people, r.status]),
    ]));
  };

  return (
    <div className="space-y-5">
      <div className="print:hidden space-y-5">
        <SectionTitle right={
          <div className="flex gap-2">
            <Magnetic variant="ghost" onClick={exportCsv}>Export CSV</Magnetic>
            <Magnetic onClick={() => window.print()}>Print / save PDF</Magnetic>
          </div>
        }>Impact and compliance</SectionTitle>
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          <Stat label="Meals recovered" value={s.meals} />
          <Stat label="Est. weight (kg)" value={s.weightKg} accent="sky" />
          <Stat label="Organisations served" value={s.orgsServed} accent="coral" />
          <Stat label="Collectors paid" value={s.collectorsPaid} accent="bone" />
          <Stat label="People reached" value={s.people} />
        </div>
      </div>

      <Card className="p-5 print:bg-white print:text-black print:border-0">
        <div className="hidden print:block mb-4">
          <h1 className="text-2xl font-bold">Donation record: {giver.name}</h1>
          <div className="text-sm">{giver.address} · {giver.licence} · Generated {fmtDateTime(Date.now())}</div>
          <div className="text-sm mt-1">Meals recovered: {s.meals} · Weight: ~{s.weightKg} kg · Organisations: {s.orgsServed} · People: {s.people}</div>
          <div className="text-xs mt-1">Check the current FSSAI surplus food rules for exact record-keeping requirements. Not legal advice.</div>
        </div>
        <div className="font-display text-lg mb-3 print:hidden">Per-delivery donation records</div>
        {!records.length && <Empty title="No deliveries yet" body="Each verified delivery creates one record." />}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-bone-dim print:text-black text-xs uppercase tracking-wider">
              <tr><th className="py-2 pr-3">Record</th><th className="pr-3">Date</th><th className="pr-3">Donor</th><th className="pr-3">Recipient</th><th className="pr-3">Collector</th><th className="pr-3">Item</th><th className="pr-3">Qty</th></tr>
            </thead>
            <tbody>
              {records.map((r) => (
                <tr key={r.id} className="border-t border-bone/8 print:border-black/20 align-top">
                  <td className="py-2.5 pr-3 font-mono text-xs">{r.id}</td>
                  <td className="pr-3 whitespace-nowrap">{fmtDate(r.at)}</td>
                  <td className="pr-3">{r.donor}</td>
                  <td className="pr-3">{r.recipient}</td>
                  <td className="pr-3">{r.collector}</td>
                  <td className="pr-3">{r.item}</td>
                  <td className="pr-3">{r.qty} {r.unit}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

/* ---------------- History and analytics ---------------- */
export function History({ state, giver, onRepost }) {
  const mine = state.listings.filter((l) => l.giverId === giver.id);
  const [schedules, setSchedules] = useLocal(`rs_sched_${giver.id}`, [
    { id: 1, label: 'Dinner buffet leftovers', when: 'Daily, 9:30 PM' },
  ]);
  const [draft, setDraft] = useState({ label: '', when: '' });

  const byDay = useMemo(() => {
    const days = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - i);
      const next = +d + 86400000;
      const qty = mine.filter((l) => l.postedAt >= +d && l.postedAt < next).reduce((a, l) => a + l.quantity, 0);
      days.push({ day: d.toLocaleDateString('en-IN', { weekday: 'short' }), qty });
    }
    return days;
  }, [mine]);

  const byHour = useMemo(() => {
    const hours = Array.from({ length: 24 }, (_, h) => ({ hour: `${h}h`, qty: 0 }));
    mine.forEach((l) => { hours[new Date(l.postedAt).getHours()].qty += l.quantity; });
    return hours.filter((_, h) => h >= 8 && h <= 23);
  }, [mine]);

  const ended = mine.filter((l) => ['PAID', 'VERIFIED', 'EXPIRED', 'CANCELLED', 'DISPUTED'].includes(l.status));
  const rate = (st) => (ended.length ? Math.round((ended.filter((l) => st.includes(l.status)).length / ended.length) * 100) : 0);

  const add = () => {
    if (!draft.label.trim() || !draft.when.trim()) return;
    setSchedules([...schedules, { id: Date.now(), ...draft }]);
    setDraft({ label: '', when: '' });
  };

  return (
    <div className="space-y-5">
      <SectionTitle>History and analytics</SectionTitle>
      <div className="grid sm:grid-cols-3 gap-4">
        <Stat label="Success rate" value={rate(['PAID', 'VERIFIED'])} suffix="%" />
        <Stat label="Cancellation rate" value={rate(['CANCELLED'])} suffix="%" accent="coral" />
        <Stat label="Expired / disputed" value={rate(['EXPIRED', 'DISPUTED'])} suffix="%" accent="sky" />
      </div>
      <div className="grid lg:grid-cols-2 gap-4">
        <Card className="p-5">
          <div className="label">Surplus by day (last 7)</div>
          <div className="h-52"><ResponsiveContainer><BarChart data={byDay}><CartesianGrid stroke="rgba(242,240,234,.06)" vertical={false} /><XAxis dataKey="day" stroke="#6B6F6D" fontSize={11} /><YAxis stroke="#6B6F6D" fontSize={11} width={30} /><Tooltip contentStyle={TT} cursor={{ fill: 'rgba(200,255,46,.08)' }} /><Bar dataKey="qty" name="Quantity" fill="#C8FF2E" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div>
        </Card>
        <Card className="p-5">
          <div className="label">Surplus by hour posted</div>
          <div className="h-52"><ResponsiveContainer><BarChart data={byHour}><CartesianGrid stroke="rgba(242,240,234,.06)" vertical={false} /><XAxis dataKey="hour" stroke="#6B6F6D" fontSize={10} interval={1} /><YAxis stroke="#6B6F6D" fontSize={11} width={30} /><Tooltip contentStyle={TT} cursor={{ fill: 'rgba(79,224,240,.08)' }} /><Bar dataKey="qty" name="Quantity" fill="#4FE0F0" radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer></div>
        </Card>
      </div>

      <Card className="p-5">
        <div className="font-display text-lg mb-3">Past listings</div>
        {!mine.length && <Empty title="No history" body="Your listings appear here." />}
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <tbody>
              {[...mine].sort((a, b) => b.postedAt - a.postedAt).map((l) => (
                <tr key={l.id} className="border-t border-bone/8 first:border-0">
                  <td className="py-2.5 pr-3">{l.description}</td>
                  <td className="pr-3 text-bone-muted">{l.quantity} {l.unit}</td>
                  <td className="pr-3 text-bone-dim whitespace-nowrap">{fmtDate(l.postedAt)}</td>
                  <td className="pr-3"><StatusBadge status={l.status} /></td>
                  <td className="text-right"><Magnetic variant="ghost" className="!py-1.5 !px-3 text-xs" onClick={() => onRepost(l)}>Repost</Magnetic></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="p-5">
        <div className="font-display text-lg">Recurring surplus schedule <Tag>P2 preview</Tag></div>
        <div className="text-xs text-bone-dim mb-3">A reminder list for now. Prediction for collector standby comes later.</div>
        <div className="space-y-2">
          {schedules.map((s) => (
            <div key={s.id} className="flex items-center gap-2 rounded-xl bg-bone/5 px-3 py-2 text-sm">
              <span className="flex-1">{s.label}</span><span className="text-bone-muted">{s.when}</span>
              <button className="text-bone-dim hover:text-coral" aria-label="Remove" onClick={() => setSchedules(schedules.filter((x) => x.id !== s.id))}>×</button>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 mt-3">
          <input className="input flex-1 min-w-40" placeholder="What" value={draft.label} onChange={(e) => setDraft({ ...draft, label: e.target.value })} />
          <input className="input flex-1 min-w-40" placeholder="When, e.g. Weekdays 3 PM" value={draft.when} onChange={(e) => setDraft({ ...draft, when: e.target.value })} />
          <Magnetic variant="ghost" onClick={add}>Add</Magnetic>
        </div>
      </Card>
    </div>
  );
}

/* ---------------- Settings ---------------- */
const digits10 = (v) => v.replace(/\D/g, '').slice(0, 10);
const fmt12 = (t) => { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };
export function Settings({ giver, actions }) {
  const [cfg, setCfg] = useLocal(`rs_settings_${giver.id}`, {
    hours: giver.hours, contact: giver.phone,
    staff: [{ id: 1, name: 'Manager', phone: giver.phone }],
    notify: { matched: true, onway: true, arrived: true, delivered: true, reward: true, expired: true },
  });
  const [staff, setStaff] = useState({ name: '', phone: '' });
  const found = String(cfg.hours || '').match(/\d{1,2}:\d{2}/g) || [];
  const pad = (t) => (t ? t.padStart(5, '0') : '');
  const hours = [pad(found[0]) || '09:00', pad(found[1]) || '21:00'];
  const setHours = (a, b) => setCfg({ ...cfg, hours: `${a} – ${b}` });
  const labels = { matched: 'Matched with a receiver', onway: 'Collector on the way', arrived: 'Collector arrived', delivered: 'Delivered', reward: 'Reward credited', expired: 'Listing expired' };

  return (
    <div className="space-y-5">
      <SectionTitle>Settings</SectionTitle>
      <div className="grid lg:grid-cols-2 gap-4">
        <Card className="p-5 space-y-4">
          <div className="font-display text-lg">Pickup details</div>
          <div>
            <span className="label">Pickup hours</span>
            <div className="flex items-center gap-2">
              <input type="time" className="input flex-1" aria-label="Pickup from" value={hours[0]} onChange={(e) => setHours(e.target.value, hours[1])} />
              <span className="text-bone-muted">to</span>
              <input type="time" className="input flex-1" aria-label="Pickup until" value={hours[1]} onChange={(e) => setHours(hours[0], e.target.value)} />
            </div>
            <div className="text-xs text-bone-dim mt-1">{fmt12(hours[0])} – {fmt12(hours[1])}</div>
          </div>
          <div><span className="label">Contact phone</span><input className="input" type="tel" inputMode="numeric" maxLength={10} placeholder="10-digit number" value={digits10(String(cfg.contact || '').replace(/\D/g, '').slice(-10))} onChange={(e) => setCfg({ ...cfg, contact: digits10(e.target.value) })} /></div>
          <Magnetic onClick={() => actions.say(/^\d{10}$/.test(String(cfg.contact || '').replace(/\D/g, '').slice(-10)) ? 'Settings saved.' : 'Enter a 10-digit contact phone.')}>Save</Magnetic>
        </Card>
        <Card className="p-5">
          <div className="font-display text-lg mb-2">Notifications</div>
          {Object.keys(labels).map((k) => (
            <Toggle key={k} label={labels[k]} on={cfg.notify[k]} onChange={(v) => setCfg({ ...cfg, notify: { ...cfg.notify, [k]: v } })} />
          ))}
        </Card>
      </div>
      <Card className="p-5">
        <div className="font-display text-lg mb-3">Staff contacts</div>
        <div className="space-y-2">
          {cfg.staff.map((s) => (
            <div key={s.id} className="flex items-center gap-2 rounded-xl bg-bone/5 px-3 py-2 text-sm">
              <span className="flex-1">{s.name}</span><span className="text-bone-muted">{s.phone}</span>
              <button aria-label="Remove" className="text-bone-dim hover:text-coral" onClick={() => setCfg({ ...cfg, staff: cfg.staff.filter((x) => x.id !== s.id) })}>×</button>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 mt-3">
          <input className="input flex-1 min-w-40" placeholder="Name" value={staff.name} onChange={(e) => setStaff({ ...staff, name: e.target.value })} />
          <input className="input flex-1 min-w-40" placeholder="10-digit phone" type="tel" inputMode="numeric" maxLength={10} value={staff.phone} onChange={(e) => setStaff({ ...staff, phone: digits10(e.target.value) })} />
          <Magnetic variant="ghost" onClick={() => { if (!/^\d{10}$/.test(staff.phone)) { actions.say('Enter a 10-digit phone number.'); return; } if (staff.name.trim()) { setCfg({ ...cfg, staff: [...cfg.staff, { id: Date.now(), ...staff }] }); setStaff({ name: '', phone: '' }); } }}>Add staff</Magnetic>
        </div>
      </Card>
    </div>
  );
}

/* ---------------- Profile editor ---------------- */
export function Onboarding({ giver }) {
  const [f, setF] = useLocal(`rs_onboard_${giver.id}`, { name: giver.name, type: giver.type, address: giver.address, contact: giver.phone });
  const [sent, setSent] = useLocal(`rs_onboard_sent_${giver.id}`, false);
  const types = ['Restaurant', 'Caterer'];
  return (
    <Card className="p-6 max-w-2xl mx-auto mt-6">
      <div className="inline-flex items-center gap-2 text-pop text-xs font-semibold uppercase tracking-wider"><span className="w-2 h-2 rounded-full bg-pop pulse-dot" />Business profile</div>
      <h2 className="font-display text-2xl mt-2">Keep your profile current</h2>
      <p className="text-sm text-bone-muted mt-1">Your account is active. Update these details whenever your business changes.</p>
      <div className="grid sm:grid-cols-2 gap-4 mt-5">
        <div><span className="label">Business name</span><input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
        <div><span className="label">Type</span><div className="flex flex-wrap gap-1.5 pt-1">{types.map((t) => <Chip key={t} active={f.type === t} onClick={() => setF({ ...f, type: t })}>{t}</Chip>)}</div></div>
        <div><span className="label">Address</span><input className="input" value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} /></div>
        <div><span className="label">Contact</span><input className="input" value={f.contact} onChange={(e) => setF({ ...f, contact: e.target.value })} /></div>
      </div>
      <div className="mt-5 flex items-center gap-3">
        <Magnetic disabled={sent} onClick={() => setSent(true)}>{sent ? 'Saved' : 'Save profile'}</Magnetic>
        {sent && <Tag tone="sky">Profile saved.</Tag>}
      </div>
    </Card>
  );
}

export { Counter };

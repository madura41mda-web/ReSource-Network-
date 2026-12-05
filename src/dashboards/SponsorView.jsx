import React, { useState } from 'react';
import { motion } from 'motion/react';
import { useStore, statsFor } from '../store/store.jsx';
import {
  Card, Magnetic, Counter, Stat, Tag, SectionTitle, cx, inr, ago,
} from '../ui/index.jsx';

const byId = (arr, id) => arr.find((x) => x.id === id);
const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;

function Gauge({ pct }) {
  const r = 78, circ = 2 * Math.PI * r;
  return (
    <div className="relative w-52 h-52 mx-auto">
      <svg viewBox="0 0 200 200" className="w-full h-full -rotate-90">
        <circle cx="100" cy="100" r={r} fill="none" stroke="rgba(242,240,234,.08)" strokeWidth="16" />
        <motion.circle cx="100" cy="100" r={r} fill="none" stroke="#C8FF2E" strokeWidth="16" strokeLinecap="round" strokeDasharray={circ}
          initial={{ strokeDashoffset: circ }} animate={{ strokeDashoffset: circ * (1 - Math.min(1, pct)) }} transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div><div className="font-display text-4xl text-pop"><Counter value={pct * 100} suffix="%" /></div><div className="text-xs text-bone-dim">of wallet used</div></div>
      </div>
    </div>
  );
}

function Sparkline({ values }) {
  if (values.length < 2) return <div className="text-xs text-bone-dim">Needs two or more deliveries.</div>;
  const W = 300, H = 70, max = Math.max(...values), min = Math.min(...values);
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * W},${H - 6 - ((v - min) / (max - min || 1)) * (H - 12)}`).join(' ');
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-[70px]">
      <motion.polyline points={pts} fill="none" stroke="#4FE0F0" strokeWidth="2.5" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.2 }} />
    </svg>
  );
}

export default function SponsorView() {
  const { state, actions } = useStore();
  const [added, setAdded] = useState(0);
  const stats = statsFor(state);
  const committed = state.sponsor.committed + added;
  const used = state.sponsor.used;
  const remaining = Math.max(0, committed - used);
  const pct = committed ? used / committed : 0;

  const paid = state.payouts.filter((p) => p.status === 'PAID').sort((a, b) => a.at - b.at);
  const perMeal = paid.map((p) => (p.meals ? p.sponsorCost / p.meals : 0));
  const orgRows = state.orgs.map((o) => ({ org: o, ...statsFor(state, { orgId: o.id }) })).filter((r) => r.meals > 0).sort((a, b) => b.meals - a.meals);
  const maxMeals = Math.max(1, ...orgRows.map((r) => r.meals));

  const download = () => {
    const head = ['Payout', 'Date', 'Giver', 'Organisation', 'Collector', 'Meals', 'Collector pay', 'Giver reward', 'Platform fee', 'Sponsor cost', 'Cost per meal', 'Status'];
    const rows = paid.map((p) => {
      const t = byId(state.tasks, p.taskId);
      return [p.id, new Date(p.at).toISOString(), byId(state.givers, p.giverId)?.name, t && byId(state.orgs, t.orgId)?.name, byId(state.collectors, p.collectorId)?.name,
        p.meals, p.collectorPay, p.giverReward, p.platformFee, p.sponsorCost, p.meals ? (p.sponsorCost / p.meals).toFixed(2) : '', p.status];
    });
    const csv = [head, ...rows].map((r) => r.map(csvCell).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url; a.download = 'resource-sponsor-report.csv'; a.click();
    URL.revokeObjectURL(url);
    actions.say('Report downloaded.');
  };

  const addFunds = (n) => { setAdded((x) => x + n); actions.say(`${inr(n)} added to the wallet (simulated).`); };

  return (
    <div className="space-y-8 p-4 md:p-8 max-w-6xl mx-auto">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="label">Sponsor impact · read only</div>
          <h1 className="font-display text-4xl">{state.sponsor.name}</h1>
        </div>
        <div className="flex gap-2 items-center"><Tag tone="sky">Wallet simulated</Tag><Magnetic onClick={download}>Download CSV report</Magnetic></div>
      </motion.div>

      <section className="grid md:grid-cols-5 gap-4">
        <Card className="md:col-span-2 p-6 space-y-4">
          <div className="label">Funds committed vs used</div>
          <Gauge pct={pct} />
          <div className="grid grid-cols-3 gap-2 text-center">
            <div><div className="label">Committed</div><div className="font-mono text-sm"><Counter value={committed} prefix="₹" /></div></div>
            <div><div className="label">Used</div><div className="font-mono text-sm text-pop"><Counter value={used} prefix="₹" /></div></div>
            <div><div className="label">Left</div><div className="font-mono text-sm"><Counter value={remaining} prefix="₹" /></div></div>
          </div>
          <div className="flex gap-2">
            <Magnetic variant="ghost" className="flex-1 !text-xs" onClick={() => addFunds(10000)}>+ ₹10,000</Magnetic>
            <Magnetic variant="ghost" className="flex-1 !text-xs" onClick={() => addFunds(25000)}>+ ₹25,000</Magnetic>
          </div>
          <div className="text-[11px] text-bone-dim text-center">Added funds exist only in this session. No real payment is made.</div>
        </Card>

        <div className="md:col-span-3 grid grid-cols-2 gap-3 content-start">
          <Stat label="Cost per meal" value={stats.costPerMeal} prefix="₹" decimals={2} accent="pop" hint="Collector + reward + 10% fee" />
          <Stat label="Meals delivered" value={stats.meals} accent="sky" hint={`${stats.weightKg} kg est.`} />
          <Stat label="Organisations served" value={stats.orgsServed} accent="bone" />
          <Stat label="People reached" value={stats.people} accent="coral" hint="Aggregate counts only" />
          <Card className="col-span-2 p-4">
            <div className="label">Cost per meal, delivery by delivery</div>
            <Sparkline values={perMeal} />
          </Card>
        </div>
      </section>

      <section className="grid md:grid-cols-2 gap-4">
        <div>
          <SectionTitle>Where the meals went</SectionTitle>
          <Card className="p-5 space-y-3">
            {orgRows.length === 0 && <div className="text-sm text-bone-dim">No verified deliveries yet.</div>}
            {orgRows.map((r, i) => (
              <div key={r.org.id}>
                <div className="flex justify-between text-sm mb-1"><span>{r.org.name}</span><span className="font-mono text-bone-muted">{r.meals} meals · {r.people} people</span></div>
                <div className="h-2.5 rounded-full bg-bone/10 overflow-hidden">
                  <motion.div className={cx('h-full rounded-full', i % 2 ? 'bg-sky' : 'bg-pop')} initial={{ width: 0 }} animate={{ width: `${(r.meals / maxMeals) * 100}%` }} transition={{ duration: 0.9, delay: i * 0.08 }} />
                </div>
              </div>
            ))}
          </Card>
        </div>
        <div>
          <SectionTitle>Recent funded deliveries</SectionTitle>
          <Card className="p-4">
            {[...paid].reverse().slice(0, 7).map((p, i) => {
              const t = byId(state.tasks, p.taskId);
              const l = t && byId(state.listings, t.listingId);
              return (
                <motion.div key={p.id} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }} className="flex justify-between gap-3 py-2 border-b border-bone/10 last:border-0">
                  <div className="min-w-0"><div className="text-sm truncate">{l?.description}</div><div className="text-xs text-bone-dim">{byId(state.givers, p.giverId)?.name} · {ago(p.at)}</div></div>
                  <div className="text-right shrink-0"><div className="font-mono text-sm text-pop">{inr(p.sponsorCost)}</div><div className="text-[10px] text-bone-dim">{p.meals} meals</div></div>
                </motion.div>
              );
            })}
          </Card>
        </div>
      </section>
    </div>
  );
}

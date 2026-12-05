import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { useStore } from '../store/store';

const PANELS = [
  { key: 'giver', title: 'Giver', sub: 'Spice Route Restaurant', src: '/giver?embed=1', tone: 'text-pop' },
  { key: 'org', title: 'Organisation', sub: 'Asha Night Shelter', src: '/org?embed=1', tone: 'text-sky' },
  { key: 'collector', title: 'Collector', sub: 'Raghavendra Rao', src: '/collector?embed=1', tone: 'text-coral' },
];
const DEMO_LISTING_KEY = 'resource_demo_listing_id';

function demoPhoto(label) {
  try {
    const c = document.createElement('canvas');
    c.width = 480; c.height = 320;
    const g = c.getContext('2d');
    g.fillStyle = '#16191B'; g.fillRect(0, 0, 480, 320);
    g.fillStyle = '#C8FF2E'; g.fillRect(40, 60, 400, 200);
    g.fillStyle = '#08090A'; g.font = 'bold 28px sans-serif'; g.fillText(label, 60, 150);
    g.font = '16px monospace'; g.fillText(new Date().toLocaleString('en-IN'), 60, 190);
    return c.toDataURL('image/jpeg', 0.6);
  } catch {
    return 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';
  }
}

export default function DemoPage() {
  const { state, actions } = useStore();
  const [listingId, setListingId] = useState(() => {
    try { return localStorage.getItem(DEMO_LISTING_KEY); } catch { return null; }
  });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    try {
      if (listingId) localStorage.setItem(DEMO_LISTING_KEY, listingId);
      else localStorage.removeItem(DEMO_LISTING_KEY);
    } catch { /* storage is optional */ }
  }, [listingId]);

  const listing = state.listings.find((l) => l.id === listingId);
  const task = listing ? state.tasks.find((t) => t.listingId === listing.id) : null;
  const orgOffer = listing && state.offers.find((o) => o.listingId === listing.id && o.kind === 'org' && o.status === 'pending');
  const colOffer = listing && state.offers.find((o) => o.listingId === listing.id && o.kind === 'collector' && o.status === 'pending');

  const steps = useMemo(() => [
    {
      title: '1. Giver posts 40 dinner portions',
      hint: 'Safe for 3 hours. Matching offers it to the shelter whose standing demand is dinner, 7 to 9 pm.',
      done: !!listing,
      enabled: !listing,
      go: () => {
        const now = Date.now();
        const cooked = new Date(now - 20 * 60000);
        const res = actions.postListing('g1', {
          category: 'cooked', description: 'Veg dinner thali, sealed trays', quantity: 40, unit: 'meals', diet: 'veg', mealType: 'Dinner',
          allergens: [], cookedAt: cooked.toDateString() === new Date(now).toDateString() ? +cooked : now, safeUntil: now + 3 * 3600000,
          checklist: { sealed: true, labelled: true, covered: true }, notes: 'Back door, ask for the manager',
        });
        if (res.ok) setListingId(res.id); else actions.say(Object.values(res.errors)[0] || 'Could not post', 'error');
      },
    },
    { title: '2. Shelter accepts the offer', hint: 'Organisation screen shows a live offer with a countdown.', done: !!listing && !orgOffer && !!(task || colOffer || ['ACCEPTED', 'ESCALATED', 'PICKED_UP', 'DELIVERED', 'VERIFIED', 'PAID'].includes(listing.status)), enabled: !!orgOffer, go: () => actions.orgRespond(orgOffer.id, true) },
    { title: '3. Collector accepts the pickup', hint: 'Collector view gets the offer with pay breakdown.', done: !!task, enabled: !!colOffer, go: () => actions.collectorRespond(colOffer.id, true) },
    { title: '4. Collector arrives, OTP #1 appears', hint: 'OTP shows large on the giver screen.', done: !!task?.arrivedPickupAt, enabled: !!task && !task.arrivedPickupAt, go: () => actions.arriveAtPickup(task.id) },
    {
      title: '5. Collector enters OTP #1 with photo',
      hint: 'Pickup proof: OTP, timestamped photo, quantity.',
      done: !!task?.pickedAt, enabled: !!task?.otp1Shown && !task.pickedAt,
      go: () => { const r = actions.verifyPickup(task.id, task.otp1Shown, demoPhoto('PICKUP 40 meals'), 40); if (!r.ok) actions.say(r.error, 'error'); },
    },
    { title: '6. Collector reaches the shelter, OTP #2 appears', hint: 'OTP shows on the collector screen.', done: !!task?.arrivedDropAt, enabled: !!task?.pickedAt && !task.arrivedDropAt, go: () => actions.arriveAtDrop(task.id) },
    {
      title: '7. Shelter enters OTP #2, quantity, people served',
      hint: 'Delivery verifies, payout releases, totals update live.',
      done: !!task?.deliveredAt, enabled: !!task?.otp2Shown && !task.deliveredAt,
      go: () => { const r = actions.verifyDelivery(task.id, task.otp2Shown, { qty: 40, people: 38, note: '' }); if (!r.ok) actions.say(r.error, 'error'); },
    },
  ], [listing, task, orgOffer, colOffer, actions]);

  const current = steps.findIndex((s) => !s.done);
  const next = current === -1 ? null : steps[current];

  const reset = () => { actions.resetDemo(); setListingId(null); };

  const auto = async () => {
    setBusy(true);
    actions.say('Running the full flow...');
    // each step needs the previous state render, so stagger them
    const seq = [0, 1, 2, 3, 4, 5, 6];
    for (const i of seq) {
      await new Promise((r) => setTimeout(r, i === 0 ? 100 : 1500));
      document.getElementById(`demo-step-${i}`)?.click();
    }
    setBusy(false);
  };

  return (
    <div className="mx-auto max-w-[1600px] px-4 pb-10">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-5">
        <div>
          <div className="label">90-second walkthrough</div>
          <h1 className="font-display text-4xl md:text-5xl">Live demo <span className="text-pop">control room</span></h1>
        </div>
        <div className="flex gap-2">
          <button onClick={auto} disabled={busy || !!listing} className="btn-pop px-5 py-2.5 text-sm disabled:opacity-40">{busy ? 'Running...' : 'Auto-run all steps'}</button>
          <button onClick={reset} className="btn-ghost px-5 py-2.5 text-sm hover:border-pop hover:text-pop transition-colors">Reset</button>
        </div>
      </div>

      <div className="grid gap-2 mb-5 md:grid-cols-4 xl:grid-cols-7">
        {steps.map((s, i) => (
          <button key={s.title} id={`demo-step-${i}`} onClick={s.go} disabled={!s.enabled}
            className={`text-left p-3 rounded-2xl border transition-all ${s.done ? 'border-pop/40 bg-pop/10' : i === current ? 'border-pop bg-ink-700 shadow-[0_0_30px_-8px_rgba(200,255,46,.5)]' : 'border-bone/10 bg-ink-800/70'} ${s.enabled ? 'hover:-translate-y-0.5' : 'opacity-60'}`}>
            <div className={`text-xs font-semibold ${s.done ? 'text-pop' : 'text-bone'}`}>{s.done ? 'Done · ' : ''}{s.title}</div>
            <div className="text-[11px] text-bone-dim mt-1 leading-snug">{s.hint}</div>
          </button>
        ))}
      </div>

      {next && <div className="text-sm text-bone-muted mb-3 font-mono">Next: <span className="text-pop">{next.title}</span></div>}
      {!next && <div className="text-sm text-pop mb-3 font-mono">All steps done. Open the Giver and Organisation impact tabs to see totals and the donation record.</div>}

      <div className="grid gap-4 lg:grid-cols-3">
        {PANELS.map((p, i) => (
          <motion.div key={p.key} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 * i }} className="card">
            <div className="flex items-center justify-between px-4 py-3 border-b border-bone/10">
              <div><span className={`font-display text-lg ${p.tone}`}>{p.title}</span><span className="text-xs text-bone-dim ml-2">{p.sub}</span></div>
              <a href={p.src.replace('?embed=1', '')} target="_blank" rel="noreferrer" className="text-xs text-bone-dim hover:text-pop">Open</a>
            </div>
            <iframe title={p.title} src={p.src} loading="lazy" className="w-full h-[72vh] bg-ink" />
          </motion.div>
        ))}
      </div>
    </div>
  );
}

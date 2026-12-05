import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useStore, statsFor } from '../store/store.jsx';
import { CONFIG } from '../store/engine.js';
import {
  Card, Magnetic, Stat, StatusBadge, Tag, EventFeed, Empty, SectionTitle, cx, inr, ago,
} from '../ui/index.jsx';

const byId = (arr, id) => arr.find((x) => x.id === id);

function ApprovalColumn({ title, kind, items, docKey, onApprove }) {
  const pending = items.filter((x) => !x.verified);
  const verified = items.filter((x) => x.verified);
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between mb-3">
        <div className="font-display text-lg">{title}</div>
        {pending.length > 0 ? <Tag tone="coral">{pending.length} pending</Tag> : <Tag tone="pop">All verified</Tag>}
      </div>
      <AnimatePresence initial={false}>
        {pending.map((x) => (
          <motion.div key={x.id} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, x: 40, height: 0 }}
            className="mb-2 rounded-xl bg-coral/10 border border-coral/25 p-3 overflow-hidden">
            <div className="text-sm font-semibold">{x.name}</div>
            <div className="text-xs text-bone-dim mb-2">{x.type || x.vehicle} · {x[docKey] || 'No document'}</div>
            <Magnetic className="!py-1.5 !text-xs" onClick={() => onApprove(kind, x.id, x.name)}>Approve</Magnetic>
          </motion.div>
        ))}
      </AnimatePresence>
      <div className="space-y-1.5">
        {verified.map((x) => (
          <div key={x.id} className="flex items-center justify-between text-sm">
            <span className="truncate">{x.name}</span><span className="text-pop text-xs shrink-0">✓ verified</span>
          </div>
        ))}
      </div>
    </Card>
  );
}

function TrustBars({ title, rows }) {
  return (
    <Card className="p-4">
      <div className="label">{title}</div>
      <div className="space-y-2.5">
        {rows.map((r) => (
          <div key={r.id}>
            <div className="flex justify-between text-xs mb-1"><span className="truncate">{r.name}</span><span className="font-mono text-bone-muted">{r.trust}</span></div>
            <div className="h-1.5 rounded-full bg-bone/10 overflow-hidden">
              <motion.div className={cx('h-full', r.trust < 75 ? 'bg-coral' : 'bg-pop')} initial={{ width: 0 }} animate={{ width: `${r.trust}%` }} transition={{ duration: 0.9 }} />
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

export default function AdminView() {
  const { state, actions } = useStore();
  const [confirmReset, setConfirmReset] = useState(false);
  const totals = statsFor(state);
  const everyone = [...state.givers, ...state.orgs, ...state.collectors];
  const name = (id) => (id === 'system' ? 'System check' : everyone.find((x) => x.id === id)?.name || id);
  const openDisputes = state.disputes.filter((d) => d.status === 'open');
  const closedDisputes = state.disputes.filter((d) => d.status !== 'open');
  const held = state.payouts.filter((p) => p.status === 'HELD_CAP');
  const platformFees = state.payouts.filter((p) => p.status === 'PAID').reduce((a, p) => a + p.platformFee, 0);
  const pendingTotal = [...state.givers, ...state.orgs, ...state.collectors].filter((x) => !x.verified).length;

  const approve = (kind, id, n) => { actions.approve(kind, id); actions.say(`${n} approved.`); };
  const resolve = (id, outcome) => { actions.resolveDispute(id, outcome); actions.say(outcome === 'release' ? 'Dispute resolved, payment released.' : 'Dispute resolved, delivery cancelled.'); };

  return (
    <div className="space-y-8 p-4 md:p-8 max-w-7xl mx-auto">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="label">Platform team</div>
          <h1 className="font-display text-4xl">Admin console</h1>
        </div>
        <div className="flex gap-2">
          <Tag tone={pendingTotal ? 'coral' : 'pop'}>{pendingTotal} awaiting approval</Tag>
          <Tag tone={openDisputes.length ? 'coral' : 'pop'}>{openDisputes.length} open disputes</Tag>
        </div>
      </motion.div>

      <section>
        <SectionTitle>Platform totals</SectionTitle>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <Stat label="Meals recovered" value={totals.meals} hint={`${totals.weightKg} kg est.`} />
          <Stat label="Deliveries" value={totals.deliveries} accent="sky" hint={`${totals.successRate}% success`} />
          <Stat label="People reached" value={totals.people} accent="bone" hint={`${totals.orgsServed} organisations`} />
          <Stat label="Avg time to pickup" value={totals.avgPickupMin} suffix=" min" accent="coral" />
          <Stat label="Giver rewards" value={totals.rewards} prefix="₹" accent="pop" />
          <Stat label="Collector earnings" value={totals.earnings} prefix="₹" accent="sky" hint={`${totals.collectorsPaid} collectors`} />
          <Stat label="Platform fees" value={platformFees} prefix="₹" decimals={0} accent="bone" />
          <Stat label="Cost per meal" value={totals.costPerMeal} prefix="₹" decimals={2} accent="coral" />
        </div>
      </section>

      <section>
        <SectionTitle>Approvals</SectionTitle>
        <div className="grid md:grid-cols-3 gap-4">
          <ApprovalColumn title="Givers" kind="giver" items={state.givers} docKey="licence" onApprove={approve} />
          <ApprovalColumn title="Organisations" kind="org" items={state.orgs} docKey="registration" onApprove={approve} />
          <ApprovalColumn title="Collectors" kind="collector" items={state.collectors} docKey="plate" onApprove={approve} />
        </div>
      </section>

      <section className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">
          <SectionTitle>Disputes</SectionTitle>
          <Card className="p-4">
            {openDisputes.length === 0 && <Empty title="No open disputes" body="Quantity or quality mismatches over 15% appear here." />}
            <AnimatePresence initial={false}>
              {openDisputes.map((d) => {
                const t = byId(state.tasks, d.taskId);
                const l = byId(state.listings, d.listingId);
                const canRelease = !!t?.deliveredAt;
                return (
                  <motion.div key={d.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: 30 }} className="py-3 border-b border-bone/10 last:border-0">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-semibold">{l?.description || d.listingId}</div>
                        <div className="text-xs text-bone-dim">Raised by {name(d.raisedBy)} · {ago(d.at)}</div>
                        <div className="text-sm text-coral mt-1">{d.reason}</div>
                      </div>
                      {l && <StatusBadge status={l.status} />}
                    </div>
                    <div className="flex gap-2 mt-2">
                      <Magnetic className="!py-1.5 !text-xs" disabled={!canRelease} onClick={() => resolve(d.id, 'release')}>Release payment</Magnetic>
                      <Magnetic variant="ghost" className="!py-1.5 !text-xs" onClick={() => resolve(d.id, 'cancel')}>Cancel delivery</Magnetic>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
            {closedDisputes.length > 0 && (
              <div className="mt-3 pt-3 border-t border-bone/10">
                <div className="label">Resolved</div>
                {closedDisputes.slice(0, 4).map((d) => <div key={d.id} className="text-xs text-bone-dim py-0.5">{d.reason} · {d.outcome === 'release' ? 'payment released' : 'cancelled'}</div>)}
              </div>
            )}
          </Card>

          <SectionTitle>Payouts held by cap</SectionTitle>
          <Card className="p-4">
            <div className="text-xs text-bone-dim mb-2">Daily caps: {inr(CONFIG.dailyPayoutCapCollector)} per collector, {inr(CONFIG.dailyPayoutCapGiver)} per giver.</div>
            {held.length === 0 && <Empty title="Nothing held" body="Payouts over a daily cap wait here." />}
            {held.map((p) => (
              <div key={p.id} className="flex justify-between text-sm py-1.5 border-b border-bone/10 last:border-0">
                <span>{name(p.collectorId)} · {name(p.giverId)}</span>
                <span className="font-mono text-coral">{inr(p.collectorPay + p.giverReward)}</span>
              </div>
            ))}
          </Card>

          <SectionTitle>All listings</SectionTitle>
          <Card className="p-4 overflow-x-auto">
            <table className="w-full text-sm min-w-[480px]">
              <thead><tr className="text-left text-bone-dim text-xs"><th className="pb-2 font-normal">Listing</th><th className="font-normal">Giver</th><th className="font-normal">Qty</th><th className="font-normal">Status</th></tr></thead>
              <tbody>
                {state.listings.slice(0, 10).map((l) => (
                  <tr key={l.id} className="border-t border-bone/10">
                    <td className="py-2 pr-2 truncate max-w-[200px]">{l.description}</td>
                    <td className="pr-2 text-bone-muted">{name(l.giverId)}</td>
                    <td className="pr-2 font-mono">{l.quantity}</td>
                    <td><StatusBadge status={l.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>

        <div className="space-y-4">
          <SectionTitle>Live events</SectionTitle>
          <Card className="p-4"><EventFeed events={state.events} limit={14} /></Card>
          <TrustBars title="Collector trust" rows={state.collectors} />
          <TrustBars title="Giver trust" rows={state.givers} />
          <Card className="p-4">
            <div className="label">Demo controls</div>
            {!confirmReset ? (
              <Magnetic variant="ghost" className="w-full" onClick={() => setConfirmReset(true)}>Reset demo data</Magnetic>
            ) : (
              <div className="space-y-2">
                <div className="text-xs text-coral">This wipes every listing, task and payout made in this browser.</div>
                <div className="grid grid-cols-2 gap-2">
                  <Magnetic variant="ghost" onClick={() => setConfirmReset(false)}>Keep</Magnetic>
                  <Magnetic variant="danger" onClick={() => { actions.resetDemo(); setConfirmReset(false); }}>Reset</Magnetic>
                </div>
              </div>
            )}
          </Card>
        </div>
      </section>
    </div>
  );
}

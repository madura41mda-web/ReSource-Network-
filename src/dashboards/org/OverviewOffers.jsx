import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Phone, X } from 'lucide-react';
import { CATEGORIES } from '../../store/engine';
import { useStore } from '../../store/store';
import { Card, Countdown, Counter, Empty, EventFeed, SectionTitle, Stat, StatusBadge, StatusTimeline, Tag, clock } from '../../ui';
import { Chip, ProgressBar } from './parts';
import { etaFor } from './data';

const DECLINE_REASONS = ['Over capacity', 'Wrong diet', 'Too far', 'Wrong time', 'Allergen risk', 'Storage full'];

export function OfferCard({ offer, d }) {
  const { now, actions } = useStore();
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState('');
  const l = d.listingOf(offer.listingId);
  if (!l) return null;
  const g = d.giverOf(l.giverId);
  const matchesDemand = d.demands.some((x) => x.active && x.category === l.category);
  return (
    <motion.div layout initial={{ opacity: 0, y: 16, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, x: -60 }}>
      <Card tilt className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="font-display text-xl">{l.quantity} {l.unit} · {l.description}</div>
            <div className="text-sm text-bone-muted">{g?.name} · {g?.area}</div>
          </div>
          <div className="text-right">
            <div className="label">Respond in</div>
            <Countdown to={offer.expiresAt} now={now} className="text-2xl" />
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5 mt-3">
          <Tag tone="sky">{CATEGORIES[l.category]?.label}</Tag>
          <Tag tone={l.diet === 'veg' ? 'pop' : 'coral'}>{l.diet === 'veg' ? 'Veg' : 'Non-veg'}</Tag>
          {(l.allergens || []).map((a) => <Tag key={a} tone="coral">{a}</Tag>)}
          <Tag>{offer.km} km away</Tag>
          <Tag>Safe until {clock(l.safeUntil)}</Tag>
          {matchesDemand && <Tag tone="pop">Matches standing demand</Tag>}
          {offer.autoAccepted && <Tag tone="pop">Auto-accepted</Tag>}
        </div>
        {l.notes && <div className="text-xs text-bone-dim mt-2">Note: {l.notes}</div>}
        <div className="flex flex-wrap gap-2 mt-4">
          <button type="button" onClick={() => actions.orgRespond(offer.id, true)} className="btn-pop px-5 py-2.5 text-sm inline-flex items-center gap-2"><Check size={16} /> Accept</button>
          <button type="button" onClick={() => setDeclining((v) => !v)} className="btn-ghost px-5 py-2.5 text-sm inline-flex items-center gap-2"><X size={16} /> Decline</button>
        </div>
        <AnimatePresence>
          {declining && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <div className="pt-4">
                <div className="label">Why? (improves future matching)</div>
                <div className="flex flex-wrap gap-2">
                  {DECLINE_REASONS.map((r) => <Chip key={r} active={reason === r} tone="coral" onClick={() => setReason(r)}>{r}</Chip>)}
                </div>
                <button type="button" disabled={!reason} onClick={() => actions.orgRespond(offer.id, false, reason)}
                  className="mt-3 bg-coral text-ink font-bold rounded-full px-5 py-2 text-sm disabled:opacity-40">Confirm decline</button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </Card>
    </motion.div>
  );
}

export function Offers({ d }) {
  return (
    <div>
      <SectionTitle>Incoming offers</SectionTitle>
      <div className="grid lg:grid-cols-2 gap-4">
        <AnimatePresence mode="popLayout">
          {d.offers.map((o) => <OfferCard key={o.id} offer={o} d={d} />)}
        </AnimatePresence>
      </div>
      {!d.offers.length && <Empty title="No pending offers" body="New offers appear here live the moment a giver posts matching surplus." />}
      {d.pastOffers.length > 0 && (
        <div className="mt-8">
          <div className="label">Recent offers</div>
          <div className="space-y-1.5">
            {d.pastOffers.map((o) => {
              const l = d.listingOf(o.listingId);
              return (
                <div key={o.id} className="flex items-center gap-3 text-sm text-bone-muted">
                  <Tag tone={o.status === 'accepted' ? 'pop' : 'coral'}>{o.status}</Tag>
                  <span>{l ? `${l.quantity} ${l.unit} ${l.description}` : o.listingId}</span>
                  {o.reason && <span className="text-bone-dim">· {o.reason}</span>}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export function Overview({ d, go }) {
  const { state, now } = useStore();
  const s = d.stats;
  const needTotal = d.demands.filter((x) => x.active).reduce((a, x) => a + x.quantity, 0);
  const got = d.demands.filter((x) => x.active).reduce((a, x) => a + Math.min(x.quantity, x.fulfilledToday || 0), 0);
  const pct = needTotal ? (got / needTotal) * 100 : 0;
  const resp = d.responseSec;
  return (
    <div className="space-y-8">
      {d.offers.length > 0 && (
        <div>
          <SectionTitle>Incoming offers</SectionTitle>
          <div className="grid lg:grid-cols-2 gap-4">
            <AnimatePresence mode="popLayout">{d.offers.map((o) => <OfferCard key={o.id} offer={o} d={d} />)}</AnimatePresence>
          </div>
        </div>
      )}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat label="Items received this week" value={s.mealsWeek} hint={`${s.meals} all time`} />
        <Stat label="People served (aggregate)" value={s.peopleWeek} accent="sky" hint="this week" />
        <Stat label="Avg response" value={resp ?? 0} suffix={resp === null ? '' : ' s'} accent="coral" hint={resp === null ? 'no data yet' : 'offer to accept'} />
        <Stat label="Deliveries verified" value={s.deliveries} accent="bone" hint={`${d.org.receivedToday || 0} items today`} />
      </div>

      <Card className="p-6">
        <div className="flex items-end justify-between mb-3">
          <div>
            <div className="label">Today's need vs received</div>
            <div className="font-display text-3xl"><Counter value={got} /> <span className="text-bone-dim text-xl">/ {needTotal}</span></div>
          </div>
          <div className="font-display text-4xl text-pop"><Counter value={Math.round(pct)} suffix="%" /></div>
        </div>
        <ProgressBar pct={pct} />
        <div className="grid sm:grid-cols-3 gap-3 mt-4">
          {d.demands.filter((x) => x.active).map((x) => (
            <div key={x.id} className="text-xs text-bone-muted">
              <div className="flex justify-between mb-1"><span>{x.label || CATEGORIES[x.category]?.label} {x.windowStart}-{x.windowEnd}</span><span>{Math.min(x.quantity, x.fulfilledToday || 0)}/{x.quantity}</span></div>
              <ProgressBar pct={((x.fulfilledToday || 0) / x.quantity) * 100} tone="coral" />
            </div>
          ))}
        </div>
      </Card>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <SectionTitle right={d.offers.length > 0 && <button type="button" onClick={() => go('offers')} className="text-pop text-sm">Review {d.offers.length} pending offer{d.offers.length > 1 ? 's' : ''} →</button>}>Incoming now</SectionTitle>
          <AnimatePresence>
            {d.openTasks.map((t) => {
              const l = d.listingOf(t.listingId);
              const c = d.collectorOf(t.collectorId);
              const g = d.giverOf(t.giverId);
              return (
                <motion.div key={t.id} layout initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <Card className="p-5">
                    <div className="flex justify-between gap-3 pb-4 mb-4 border-b border-bone/10">
                      <div className="min-w-0">
                        <div className="font-display text-lg">{t.quantity} {l?.unit} from {g?.name}</div>
                        <div className="text-sm text-bone-muted">{c?.name} · {c?.vehicle} {c?.plate}</div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="label">ETA</div>
                        <div className="font-display text-2xl text-pop">{t.arrivedDropAt ? 'Arrived' : `${etaFor(t, now)} min`}</div>
                      </div>
                    </div>
                    <div className="rounded-2xl bg-ink-800/60 border border-bone/10 px-4 py-4"><StatusTimeline status={l?.status || 'ACCEPTED'} /></div>
                    <a href={`tel:${c?.phone?.replace(/\s/g, '')}`} className="inline-flex items-center gap-2 text-sm text-sky mt-4"><Phone size={14} /> Call {c?.name}</a>
                  </Card>
                </motion.div>
              );
            })}
          </AnimatePresence>
          {!d.openTasks.length && <Empty title="Nothing on the way" body="Accepted offers show up here with a live ETA." />}
        </div>
        <div>
          <SectionTitle>Live events</SectionTitle>
          <Card className="p-5"><EventFeed events={state.events} filter={(e) => !e.to || e.to === d.org.id || d.myListingIds.has(e.listingId)} limit={9} /></Card>
        </div>
      </div>
    </div>
  );
}

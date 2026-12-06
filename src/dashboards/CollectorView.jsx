import React, { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useStore, statsFor } from '../store/store.jsx';
import { useAuth, useSessionActor } from '../auth/AuthContext';
import { CONFIG, computeCommission, etaMinutes, quantityMismatch } from '../store/engine.js';
import {
  Card, Magnetic, Counter, StatusBadge, Tag, Countdown, OtpDisplay, PhotoInput, Empty, cx, inr, clock, ago,
} from '../ui/index.jsx';

const byId = (arr, id) => arr.find((x) => x.id === id);
const mapsLink = (o, d) => `https://www.google.com/maps/dir/?api=1&origin=${o.lat},${o.lng}&destination=${d.lat},${d.lng}`;
const clamp01 = (n) => Math.max(0, Math.min(1, Number.isFinite(n) ? n : 0));
const STEPS = ['Accepted', 'Pickup', 'Transit', 'Delivery'];

// ---------- animated SVG route mini-map ----------
function RouteMap({ me, giver, org, from, to, progress, stage, eta }) {
  const pts = [me, giver, org].filter(Boolean);
  const lats = pts.map((p) => p.lat);
  const lngs = pts.map((p) => p.lng);
  const minLat = Math.min(...lats), maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs), maxLng = Math.max(...lngs);
  const W = 320, H = 170, P = 30;
  const sx = (lng) => P + ((lng - minLng) / (maxLng - minLng || 1)) * (W - 2 * P);
  const sy = (lat) => H - P - ((lat - minLat) / (maxLat - minLat || 1)) * (H - 2 * P);
  const mx = sx(from.lng) + (sx(to.lng) - sx(from.lng)) * progress;
  const my = sy(from.lat) + (sy(to.lat) - sy(from.lat)) * progress;
  const toDrop = stage === 'toDrop' || stage === 'atDrop';
  const gx = sx(giver.lng), gy = sy(giver.lat), ox = sx(org.lng), oy = sy(org.lat);
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full rounded-2xl bg-ink-700 border border-bone/10">
        <line x1={sx(me.lng)} y1={sy(me.lat)} x2={gx} y2={gy} stroke="rgba(200,255,46,.55)" strokeWidth="1.5" opacity={toDrop ? 0.25 : 1} />
        <line x1={gx} y1={gy} x2={ox} y2={oy} stroke="rgba(79,224,240,.7)" strokeWidth="1.5" opacity={toDrop ? 1 : 0.35} />
        <circle cx={gx} cy={gy} r="7" fill="#C8FF2E" />
        <text x={gx} y={gy + 3} textAnchor="middle" fontSize="8" fontWeight="700" fill="#08090A">P</text>
        <text x={gx} y={gy - 12} textAnchor="middle" fontSize="9" fill="rgba(242,240,234,.7)">Pickup</text>
        <circle cx={ox} cy={oy} r="7" fill="#4FE0F0" />
        <text x={ox} y={oy + 3} textAnchor="middle" fontSize="8" fontWeight="700" fill="#08090A">D</text>
        <text x={ox} y={oy - 12} textAnchor="middle" fontSize="9" fill="rgba(242,240,234,.7)">Drop</text>
        <motion.g animate={{ x: mx, y: my }} transition={{ duration: 1, ease: 'linear' }} initial={false}>
          <circle r="5" fill="#FF5B3A" stroke="#F2F0EA" strokeWidth="1.5" />
        </motion.g>
      </svg>
      {eta != null && (
        <div className="absolute top-2 right-2 rounded-full bg-ink/80 border border-bone/15 px-2.5 py-1 text-[11px] text-pop">ETA {eta} min</div>
      )}
    </div>
  );
}

// ---------- 4-digit OTP entry ----------
function OtpBoxes({ digits, setDigits }) {
  const refs = useRef([]);
  const onInput = (i, e) => {
    const v = e.target.value.replace(/\D/g, '');
    const n = [...digits];
    if (!v) { n[i] = ''; setDigits(n); return; }
    if (v.length <= 2) { n[i] = v.slice(-1); setDigits(n); refs.current[Math.min(3, i + 1)]?.focus(); return; }
    v.split('').slice(0, 4 - i).forEach((ch, k) => { n[i + k] = ch; });
    setDigits(n);
    refs.current[Math.min(3, i + v.length)]?.focus();
  };
  const onKey = (i, e) => { if (e.key === 'Backspace' && !digits[i] && i > 0) refs.current[i - 1]?.focus(); };
  return (
    <div className="flex justify-center gap-2">
      {digits.map((d, i) => (
        <input key={i} ref={(el) => { refs.current[i] = el; }} value={d} inputMode="numeric" autoComplete="one-time-code" aria-label={`OTP digit ${i + 1}`}
          onChange={(e) => onInput(i, e)} onKeyDown={(e) => onKey(i, e)} onFocus={(e) => e.target.select()}
          className="w-14 h-16 rounded-xl bg-ink-800 border border-bone/15 text-center font-display text-3xl text-pop outline-none focus:border-pop focus:shadow-[0_0_0_3px_rgba(200,255,46,.15)]" />
      ))}
    </div>
  );
}

function PickupForm({ task, actions }) {
  const [digits, setDigits] = useState(['', '', '', '']);
  const [photo, setPhoto] = useState(null);
  const [qty, setQty] = useState(task.quantity);
  const [error, setError] = useState('');
  const [shake, setShake] = useState(0);
  const mm = quantityMismatch(task.quantity, Number(qty));
  const submit = () => {
    const otp = digits.join('');
    if (otp.length < 4) { setError('Enter all 4 digits of the giver OTP.'); setShake((s) => s + 1); return; }
    const r = actions.verifyPickup(task.id, otp, photo, qty);
    if (!r.ok) { setError(r.error); setShake((s) => s + 1); } else { setError(''); actions.say(r.dispute ? 'Pickup logged, quantity mismatch flagged.' : 'Pickup verified. Head to the drop point.'); }
  };
  return (
    <div className="space-y-4">
      <div className="text-sm text-bone-muted text-center">Ask the giver for the 4-digit code on their board.</div>
      <motion.div key={shake} animate={shake ? { x: [0, -8, 8, -6, 6, 0] } : {}} transition={{ duration: 0.4 }}>
        <OtpBoxes digits={digits} setDigits={(d) => { setError(''); setDigits(d); }} />
      </motion.div>
      <PhotoInput value={photo} onChange={(p) => { setError(''); setPhoto(p); }} label="Pickup photo (required)" />
      <div>
        <span className="label">Quantity picked up ({task.quantity} listed)</span>
        <input className="input" type="number" min="1" value={qty} onChange={(e) => setQty(e.target.value)} />
        {mm > CONFIG.mismatchThreshold && <div className="text-xs text-coral mt-1">Differs by {Math.round(mm * 100)}%. This will be flagged as a dispute.</div>}
      </div>
      <AnimatePresence>
        {error && <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="text-sm text-coral bg-coral/10 rounded-xl px-3 py-2">{error}</motion.div>}
      </AnimatePresence>
      <Magnetic className="w-full" onClick={submit}>Confirm pickup</Magnetic>
    </div>
  );
}

function Stepper({ idx }) {
  return (
    <div className="flex items-center">
      {STEPS.map((s, i) => (
        <React.Fragment key={s}>
          <div className="flex flex-col items-center gap-1">
            <motion.div animate={{ scale: i === idx ? [1, 1.3, 1] : 1 }} transition={{ repeat: i === idx ? Infinity : 0, duration: 1.6 }}
              className={cx('w-3 h-3 rounded-full', i <= idx ? 'bg-pop shadow-[0_0_12px_rgba(200,255,46,.7)]' : 'bg-bone/15')} />
            <span className={cx('text-[10px]', i <= idx ? 'text-bone' : 'text-bone-dim')}>{s}</span>
          </div>
          {i < STEPS.length - 1 && <div className={cx('flex-1 h-px mx-1 mb-4', i < idx ? 'bg-pop' : 'bg-bone/10')} />}
        </React.Fragment>
      ))}
    </div>
  );
}

// ---------- active task ----------
function ActiveTask({ task, collector, state, now, actions }) {
  const listing = byId(state.listings, task.listingId);
  const org = byId(state.orgs, task.orgId);
  const giver = byId(state.givers, task.giverId);
  if (!listing || !org || !giver) return null;
  const gpos = { lat: listing.pickup.lat, lng: listing.pickup.lng };
  const opos = { lat: org.lat, lng: org.lng };
  const me = { lat: collector.lat, lng: collector.lng };
  const stage = !task.arrivedPickupAt ? 'toPickup' : !task.pickedAt ? 'atPickup' : !task.arrivedDropAt ? 'toDrop' : 'atDrop';
  const stepIdx = { toPickup: 0, atPickup: 1, toDrop: 2, atDrop: 3 }[stage];
  let trip = { from: gpos, to: gpos, p: 0 };
  if (stage === 'toPickup') trip = { from: me, to: gpos, p: (now - task.acceptedAt) / Math.min((task.etaMin || 5) * 60000, 45000) };
  if (stage === 'toDrop') trip = { from: gpos, to: opos, p: (now - task.pickedAt) / Math.min(etaMinutes(task.kmToOrg) * 60000, 45000) };
  if (stage === 'atDrop') trip = { from: opos, to: opos, p: 0 };
  const dest = stage === 'toPickup' || stage === 'atPickup' ? { ...gpos } : { ...opos };
  const origin = stage === 'toPickup' ? me : stage === 'atPickup' ? gpos : gpos;
  const minutesLeft = Math.max(0, (listing.safeUntil - task.acceptedAt) / 60000);
  const c = computeCommission({ minutesLeft, km: task.km, verifiedMeals: task.quantity, isFood: true });
  const base = 25 + 8 * task.km;
  const contact = stage === 'toPickup' || stage === 'atPickup' ? { who: giver.name, phone: giver.phone, addr: listing.pickup.address } : { who: org.name, phone: org.phone, addr: org.address };

  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
      <Card className="p-4 space-y-4">
        <div className="flex items-start justify-between gap-2 pb-3 border-b border-bone/10">
          <div>
            <div className="font-display text-lg leading-tight">{listing.description}</div>
            <div className="text-xs text-bone-dim">{task.quantity} {listing.unit} · safe until {clock(listing.safeUntil)}</div>
          </div>
          <StatusBadge status={listing.status} />
        </div>
        <Stepper idx={stepIdx} />
      </Card>

      <RouteMap me={me} giver={gpos} org={opos} from={trip.from} to={trip.to} progress={clamp01(trip.p)} stage={stage} eta={stage === 'toDrop' ? etaMinutes(task.kmToOrg) : stage === 'toPickup' ? task.etaMin : null} />

      <Card className="p-4 space-y-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-pop text-ink grid place-items-center font-bold text-sm">{stage === 'toPickup' || stage === 'atPickup' ? 'P' : 'D'}</div>
          <div className="min-w-0 flex-1">
            <div className="text-[11px] uppercase tracking-wider text-bone-dim">{stage === 'toPickup' || stage === 'atPickup' ? 'Pickup' : 'Drop'}</div>
            <div className="text-sm font-semibold truncate">{contact.who}</div>
            <div className="text-xs text-bone-muted">{contact.addr}</div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <a href={mapsLink(origin, dest)} target="_blank" rel="noreferrer" className="btn-ghost text-center text-sm py-2">Open in Maps</a>
          <a href={`tel:${contact.phone.replace(/\s/g, '')}`} className="btn-ghost text-center text-sm py-2">Call</a>
        </div>
        {listing.notes && <div className="text-xs text-sky bg-sky/10 rounded-lg px-3 py-2">Giver note: {listing.notes}</div>}
        <div className="text-xs text-bone-dim">ETA about {stage === 'toDrop' ? etaMinutes(task.kmToOrg) : task.etaMin} min (simulated) · {task.km} km total</div>
      </Card>

      <Card className="p-4">
        <div className="label">Pay breakdown</div>
        <div className="space-y-1.5 text-sm">
          <Row k={`Base ₹25 + ₹8 × ${task.km} km`} v={inr(Math.round(base))} />
          <Row k={`Urgency × ${c.urgency}`} v={inr(Math.round(base * c.urgency))} />
          <Row k="Cap ₹300" v={inr(c.collectorPay)} strong />
        </div>
        <div className="text-[11px] text-bone-dim mt-2">Released only after the receiver verifies delivery.</div>
      </Card>

      <Card className="p-4">
        {stage === 'toPickup' && (
          <div className="space-y-3 text-center">
            <div className="text-sm text-bone-muted">Head to {giver.name}. Tap when you reach the door.</div>
            <Magnetic className="w-full" onClick={() => { actions.arriveAtPickup(task.id); actions.say('The giver can now see the OTP.'); }}>I've arrived at pickup</Magnetic>
          </div>
        )}
        {stage === 'atPickup' && <PickupForm key={task.id} task={task} actions={actions} />}
        {stage === 'toDrop' && (
          <div className="space-y-3 text-center">
            <div className="text-sm text-bone-muted">Pickup verified. Deliver to {org.name}.</div>
            <Magnetic className="w-full" onClick={() => { actions.arriveAtDrop(task.id); actions.say('OTP generated for the receiver.'); }}>I've arrived at drop</Magnetic>
          </div>
        )}
        {stage === 'atDrop' && (
          <div className="space-y-4">
            <OtpDisplay code={task.otp2Shown} label="Show this code to the receiver" />
            <div className="flex items-center justify-center gap-2 text-xs text-bone-dim">
              <span className="w-2 h-2 rounded-full bg-pop pulse-dot" />Waiting for {org.name} to confirm
            </div>
          </div>
        )}
      </Card>
    </motion.div>
  );
}

function Row({ k, v, strong }) {
  return <div className={cx('flex justify-between', strong ? 'text-pop font-semibold border-t border-bone/10 pt-1.5' : 'text-bone-muted')}><span>{k}</span><span className="font-mono">{v}</span></div>;
}

// ---------- offer ----------
function OfferCard({ offer, state, now, actions }) {
  const listing = byId(state.listings, offer.listingId);
  const org = byId(state.orgs, offer.orgId);
  const giver = listing && byId(state.givers, listing.giverId);
  if (!listing || !org || !giver) return null;
  const total = Math.round((offer.kmToGiver + offer.kmToOrg) * 10) / 10;
  const frac = clamp01((offer.expiresAt - now) / (CONFIG.offerSeconds * 1000));
  return (
    <motion.div layout initial={{ opacity: 0, scale: 0.92, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, x: -60 }} transition={{ type: 'spring', stiffness: 260, damping: 22 }}>
      <Card className="p-4 space-y-3 border-pop/40">
        <div className="flex items-center justify-between">
          <Tag tone="pop">New offer</Tag>
          <div className="text-sm">Expires <Countdown to={offer.expiresAt} now={now} /></div>
        </div>
        <div className="h-1 rounded-full bg-bone/10 overflow-hidden"><motion.div className="h-full bg-pop" animate={{ width: `${frac * 100}%` }} transition={{ ease: 'linear', duration: 1 }} /></div>
        <div className="font-display text-xl">{listing.description}</div>
        <div className="text-xs text-bone-dim">{listing.quantity} {listing.unit} · {listing.diet === 'veg' ? 'Veg' : 'Non-veg'}</div>
        <div className="space-y-2 text-sm">
          <div className="flex gap-2"><span className="w-5 h-5 rounded-full bg-pop text-ink grid place-items-center text-[10px] font-bold shrink-0">P</span><span>{giver.name}<span className="block text-xs text-bone-dim">{listing.pickup.address} · {offer.kmToGiver} km away</span></span></div>
          <div className="flex gap-2"><span className="w-5 h-5 rounded-full bg-sky text-ink grid place-items-center text-[10px] font-bold shrink-0">D</span><span>{org.name}<span className="block text-xs text-bone-dim">{org.address} · {offer.kmToOrg} km from pickup</span></span></div>
        </div>
        <div className="flex items-end justify-between">
          <div><div className="label">You earn</div><div className="font-display text-3xl text-pop">{inr(offer.collectorPay)}</div></div>
          <div className="text-xs text-bone-dim text-right">{total} km total</div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Magnetic variant="ghost" onClick={() => actions.collectorRespond(offer.id, false)}>Decline</Magnetic>
          <Magnetic onClick={() => { actions.collectorRespond(offer.id, true); actions.say('Offer accepted. Head to pickup.'); }}>Accept</Magnetic>
        </div>
      </Card>
    </motion.div>
  );
}

function Radar({ online }) {
  return (
    <div className="relative h-40 grid place-items-center">
      {online && [0, 1, 2].map((i) => (
        <motion.div key={i} className="absolute w-24 h-24 rounded-full border border-pop/50" animate={{ scale: [0.6, 2], opacity: [0.7, 0] }} transition={{ repeat: Infinity, duration: 3, delay: i, ease: 'easeOut' }} />
      ))}
      <div className={cx('w-5 h-5 rounded-full', online ? 'bg-pop' : 'bg-bone/20')} />
    </div>
  );
}

function Burst() {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {Array.from({ length: 16 }).map((_, i) => {
        const a = (i / 16) * Math.PI * 2;
        return <motion.span key={i} className="absolute left-1/2 top-1/3 w-2 h-2 rounded-full" style={{ background: ['#C8FF2E', '#FF5B3A', '#4FE0F0'][i % 3] }}
          initial={{ x: 0, y: 0, opacity: 1 }} animate={{ x: Math.cos(a) * 130, y: Math.sin(a) * 130, opacity: 0 }} transition={{ duration: 1.1, ease: 'easeOut' }} />;
      })}
    </div>
  );
}

function DoneCard({ task, state, onDismiss }) {
  const listing = byId(state.listings, task.listingId);
  const payout = state.payouts.find((p) => p.taskId === task.id);
  const status = listing?.status;
  return (
    <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="relative">
      <Card className="p-6 text-center space-y-3">
        {status === 'PAID' && <Burst />}
        <div className="text-5xl">{status === 'DISPUTED' ? '⚠' : '✓'}</div>
        <div className="font-display text-2xl">{status === 'DISPUTED' ? 'Delivery under review' : 'Delivery complete'}</div>
        <div className="text-sm text-bone-muted">{listing?.description} · {task.deliveredQty} {listing?.unit} received</div>
        {payout && payout.status === 'PAID' && <div><div className="label">Credited (simulated)</div><div className="font-display text-5xl text-pop"><Counter value={payout.collectorPay} prefix="₹" /></div></div>}
        {payout && payout.status === 'HELD_CAP' && <div className="text-sm text-coral">Daily payout cap reached. Held for admin review.</div>}
        {!payout && status === 'DISPUTED' && <div className="text-sm text-coral">Payment is paused until an admin resolves the dispute.</div>}
        <Magnetic className="w-full" onClick={onDismiss}>Back to tasks</Magnetic>
      </Card>
    </motion.div>
  );
}

// ---------- tabs ----------
function TasksTab({ collector, state, now, actions, dismissed, dismiss }) {
  const active = state.tasks.find((t) => t.collectorId === collector.id && !t.deliveredAt && !t.cancelled);
  const recent = state.tasks.find((t) => t.collectorId === collector.id && t.deliveredAt && !dismissed.includes(t.id) && now - t.deliveredAt < 180000);
  const offers = state.offers.filter((o) => o.kind === 'collector' && o.targetId === collector.id && o.status === 'pending');
  const alerts = state.notifications.filter((n) => n.userId === collector.id).slice(0, 4);
  return (
    <div className="space-y-4">
      {active ? <ActiveTask task={active} collector={collector} state={state} now={now} actions={actions} />
        : recent ? <DoneCard task={recent} state={state} onDismiss={() => dismiss(recent.id)} />
        : (
          <>
            <AnimatePresence mode="popLayout">
              {collector.online && offers.map((o) => <OfferCard key={o.id} offer={o} state={state} now={now} actions={actions} />)}
            </AnimatePresence>
            {!(collector.online && offers.length) && (
              <Card className="p-5 text-center">
                <Radar online={collector.online} />
                <div className="font-display text-lg">{collector.online ? 'Listening for offers' : "You're offline"}</div>
                <div className="text-sm text-bone-dim">{collector.online ? 'Nearby pickups appear here with a countdown.' : 'Use the switch above to receive pickup offers.'}</div>
              </Card>
            )}
          </>
        )}
      {alerts.length > 0 && (
        <Card className="p-4">
          <div className="flex justify-between items-center mb-2"><div className="label !mb-0">Alerts</div>
            <button className="text-xs text-pop" onClick={() => actions.markRead(collector.id)}>Mark read</button></div>
          <div className="space-y-2">
            {alerts.map((n) => (
              <div key={n.id} className="flex gap-2 text-sm">
                <span className={cx('w-1.5 h-1.5 rounded-full mt-1.5 shrink-0', n.read ? 'bg-bone/20' : 'bg-pop')} />
                <span className="min-w-0"><span className="block">{n.title}</span><span className="block text-xs text-bone-dim">{n.body} · {ago(n.at)}</span></span>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}

function EarningsTab({ collector, state }) {
  const stats = statsFor(state, { collectorId: collector.id });
  const mine = state.payouts.filter((p) => p.collectorId === collector.id).sort((a, b) => b.at - a.at);
  const start = new Date(); start.setHours(0, 0, 0, 0);
  const today = mine.filter((p) => p.status === 'PAID' && p.at >= +start).reduce((a, p) => a + p.collectorPay, 0);
  const frac = clamp01(today / CONFIG.dailyPayoutCapCollector);
  return (
    <div className="space-y-4">
      <Card className="p-5">
        <div className="label">Running total (simulated)</div>
        <div className="font-display text-5xl text-pop"><Counter value={stats.earnings} prefix="₹" /></div>
        <div className="text-xs text-bone-dim mt-1">{stats.deliveries} verified deliveries</div>
      </Card>
      <Card className="p-5">
        <div className="flex justify-between text-sm mb-2"><span className="label !mb-0">Daily payout cap</span><span className="font-mono">{inr(today)} / {inr(CONFIG.dailyPayoutCapCollector)}</span></div>
        <div className="h-2.5 rounded-full bg-bone/10 overflow-hidden"><motion.div className={cx('h-full rounded-full', frac > 0.85 ? 'bg-coral' : 'bg-pop')} initial={{ width: 0 }} animate={{ width: `${frac * 100}%` }} transition={{ duration: 0.9 }} /></div>
      </Card>
      <Card className="p-4">
        <div className="label">Per-task pay</div>
        {mine.length === 0 && <Empty title="No payouts yet" body="Complete a verified delivery to earn." />}
        <div className="divide-y divide-bone/10">
          {mine.map((p, i) => {
            const t = byId(state.tasks, p.taskId);
            const l = t && byId(state.listings, t.listingId);
            return (
              <motion.div key={p.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }} className="py-2.5 flex items-center justify-between gap-3">
                <div className="min-w-0"><div className="text-sm truncate">{l?.description || p.taskId}</div><div className="text-xs text-bone-dim">{ago(p.at)} · urgency × {p.urgency ?? 1.4}</div></div>
                <div className="text-right"><div className={cx('font-mono', p.status === 'PAID' ? 'text-pop' : 'text-coral')}>{inr(p.collectorPay)}</div><div className="text-[10px] text-bone-dim">{p.status === 'PAID' ? 'Paid' : 'Held'}</div></div>
              </motion.div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

function ProfileTab({ collector, state }) {
  const ratings = state.ratings.filter((r) => r.toId === collector.id);
  const history = state.tasks.filter((t) => t.collectorId === collector.id && t.deliveredAt).sort((a, b) => b.deliveredAt - a.deliveredAt);
  return (
    <div className="space-y-4">
      <Card className="p-5 space-y-3">
        <div className="flex items-center gap-3">
          <div className="w-14 h-14 rounded-full bg-pop text-ink grid place-items-center font-display text-2xl font-bold">{collector.name[0]}</div>
          <div>
            <div className="font-display text-xl">{collector.name}</div>
            <div className="text-xs text-bone-dim">{collector.vehicle} · {collector.plate}</div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {collector.verified ? <Tag tone="pop">✓ ID verified</Tag> : <Tag tone="coral">ID pending</Tag>}
          <Tag tone="sky">{collector.completed} pickups</Tag>
        </div>
        <div>
          <div className="flex justify-between text-xs mb-1"><span className="label !mb-0">Trust score</span><span className="font-mono">{collector.trust}/100</span></div>
          <div className="h-2 rounded-full bg-bone/10 overflow-hidden"><motion.div className="h-full bg-pop" initial={{ width: 0 }} animate={{ width: `${collector.trust}%` }} transition={{ duration: 0.9 }} /></div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-pop text-lg tracking-widest">{'★'.repeat(Math.round(collector.rating))}<span className="text-bone/20">{'★'.repeat(5 - Math.round(collector.rating))}</span></span>
          <span className="font-mono text-sm">{collector.rating ? collector.rating.toFixed(1) : 'New'}</span>
        </div>
      </Card>
      <Card className="p-4">
        <div className="label">Ratings received</div>
        {ratings.length === 0 && <div className="text-sm text-bone-dim">No ratings yet.</div>}
        {ratings.map((r) => <div key={r.id} className="py-1.5 text-sm"><span className="text-pop">{'★'.repeat(r.score)}</span> <span className="text-bone-muted">{r.note}</span></div>)}
      </Card>
      <Card className="p-4">
        <div className="label">History</div>
        {history.length === 0 && <div className="text-sm text-bone-dim">No deliveries yet.</div>}
        <div className="divide-y divide-bone/10">
          {history.map((t) => {
            const l = byId(state.listings, t.listingId);
            const o = byId(state.orgs, t.orgId);
            return (
              <div key={t.id} className="py-2 flex justify-between gap-2 text-sm">
                <div className="min-w-0"><div className="truncate">{l?.description}</div><div className="text-xs text-bone-dim">{o?.name} · {t.deliveredQty} {l?.unit} · {t.km} km</div></div>
                <div className="text-xs text-bone-dim text-right shrink-0">{ago(t.deliveredAt)}{l && <div className="mt-0.5"><StatusBadge status={l.status} /></div>}</div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

// Task panel for one collector, used inside the organisation's Collectors tab
// (organisation-managed collectors have no login of their own).
export function CollectorTasks({ collectorId }) {
  const { state, now, actions } = useStore();
  const [dismissed, setDismissed] = useState([]);
  const collector = byId(state.collectors, collectorId);
  if (!collector) return null;
  return <TasksTab collector={collector} state={state} now={now} actions={actions} dismissed={dismissed} dismiss={(id) => setDismissed((d) => [...d, id])} />;
}

// ---------- shell ----------
const TABS = [{ id: 'tasks', label: 'Tasks' }, { id: 'earn', label: 'Earnings' }, { id: 'me', label: 'Profile' }];

export default function CollectorView({ actorId = 'c1' }) {
  const { state, now, actions } = useStore();
  const sessionId = useSessionActor('collector');
  const { signOut } = useAuth();
  const [actorSel, setActor] = useState(actorId);
  const actor = sessionId || actorSel;
  const [tab, setTab] = useState('tasks');
  const [dismissed, setDismissed] = useState([]);
  const collector = byId(state.collectors, actor) || (sessionId ? null : state.collectors[0]);
  if (!collector) {
    return <div className="grid place-items-center py-40 text-bone-muted font-mono text-sm">Loading your collector profile…</div>;
  }
  if (sessionId && !collector.verified) {
    const org = byId(state.orgs, collector.orgId);
    return (
      <div className="max-w-md mx-auto px-4 pt-28 pb-16">
        <Card className="p-6 space-y-3 text-center">
          <div className="label">Collector access</div>
          <h1 className="font-display text-3xl">{org ? 'Waiting for approval' : 'Request declined'}</h1>
          <p className="text-sm text-bone-muted">{org
            ? `${org.name} needs to confirm you before you can take pickups. This page updates by itself once they approve.`
            : 'The organisation did not confirm you. Contact them, or sign up again and pick another organisation.'}</p>
          <button type="button" onClick={signOut} className="btn-ghost px-4 py-2 rounded-full text-sm">Sign out</button>
        </Card>
      </div>
    );
  }
  return (
    <div className="min-h-screen py-6 px-3 flex flex-col items-center gap-5 max-sm:py-0 max-sm:px-0">
      {sessionId ? (
        <div className="flex items-center gap-3 max-sm:hidden">
          <span className="text-sm font-semibold">{collector.name}</span>
          <button type="button" onClick={signOut} className="btn-ghost px-4 py-1.5 rounded-full text-sm">Sign out</button>
        </div>
      ) : (
      <div className="flex flex-wrap items-center justify-center gap-2 max-sm:hidden">
        <span className="text-xs text-bone-dim mr-1">Demo as</span>
        {state.collectors.map((c) => (
          <button key={c.id} onClick={() => { setActor(c.id); setTab('tasks'); }}
            className={cx('px-3 py-1.5 rounded-full text-xs border transition-colors', c.id === collector.id ? 'bg-pop text-ink border-pop font-semibold' : 'border-bone/15 text-bone-muted hover:border-pop/50')}>
            {c.name}{!c.verified && ' · ID pending'}
          </button>
        ))}
      </div>
      )}

      <div className="w-full max-w-[400px] rounded-[38px] border-2 border-bone/15 bg-ink-800 overflow-hidden shadow-[0_0_90px_-25px_rgba(200,255,46,.3)] max-sm:rounded-none max-sm:border-0 max-sm:max-w-none flex flex-col min-h-[760px] max-sm:min-h-screen relative">
        <div className="mx-auto mt-2 h-1.5 w-20 rounded-full bg-bone/15 max-sm:hidden" />
        <div className="px-5 pt-4 pb-3 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11px] uppercase tracking-widest text-bone-dim">ReSource Collector</div>
            <div className="font-display text-xl truncate">Hi, {collector.name.split(' ')[0]}</div>
            <div className="mt-1">{collector.verified ? <Tag tone="pop">✓ ID verified</Tag> : <Tag tone="coral">ID pending</Tag>}</div>
          </div>
          <button aria-pressed={collector.online} aria-label="Toggle availability" onClick={() => actions.setCollectorOnline(collector.id, !collector.online)}
            className={cx('flex items-center gap-2 pl-3 pr-1.5 py-1.5 rounded-full border text-xs font-semibold transition-colors', collector.online ? 'border-pop text-pop' : 'border-bone/20 text-bone-muted')}>
            {collector.online ? 'Online' : 'Offline'}
            <span className={cx('w-10 h-6 rounded-full p-0.5 flex', collector.online ? 'bg-pop justify-end' : 'bg-bone/15 justify-start')}>
              <motion.span layout transition={{ type: 'spring', stiffness: 500, damping: 30 }} className={cx('w-5 h-5 rounded-full', collector.online ? 'bg-ink' : 'bg-bone')} />
            </span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-4 pb-24">
          <AnimatePresence mode="wait">
            <motion.div key={`${collector.id}-${tab}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }}>
              {tab === 'tasks' && <TasksTab collector={collector} state={state} now={now} actions={actions} dismissed={dismissed} dismiss={(id) => setDismissed((d) => [...d, id])} />}
              {tab === 'earn' && <EarningsTab collector={collector} state={state} />}
              {tab === 'me' && <ProfileTab collector={collector} state={state} />}
            </motion.div>
          </AnimatePresence>
        </div>

        <nav className="absolute bottom-0 inset-x-0 glass px-3 py-2 flex gap-1">
          {TABS.map((t) => (
            <button key={t.id} onClick={() => setTab(t.id)} className={cx('relative flex-1 py-2.5 text-sm rounded-full', tab === t.id ? 'text-ink font-semibold' : 'text-bone-muted')}>
              {tab === t.id && <motion.span layoutId="collector-tab" className="absolute inset-0 rounded-full bg-pop" transition={{ type: 'spring', stiffness: 400, damping: 32 }} />}
              <span className="relative">{t.label}</span>
            </button>
          ))}
        </nav>
      </div>
    </div>
  );
}

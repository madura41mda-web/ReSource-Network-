import React, { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, useScroll, useTransform, useSpring } from 'motion/react';
import { useStore, statsFor } from '../store/store';
import { computeCommission } from '../store/engine';
import { Card, Counter, Magnetic, Stat, inr, cx } from '../ui';

const FLOW = [
  { n: '01', t: 'Post', d: 'A kitchen posts 40 dinners in under 30 seconds with a safe-until time, diet, allergens and a packing checklist.', c: 'bg-pop text-ink' },
  { n: '02', t: 'Match', d: 'The engine filters by category, diet and capacity, ranks shelters by standing demand first, then picks the nearest collector who can beat the clock.', c: 'bg-sky text-ink' },
  { n: '03', t: 'Pickup OTP', d: 'The giver sees a 4-digit code. The collector types it in, snaps a photo and logs the quantity. No code, no pickup.', c: 'bg-coral text-ink' },
  { n: '04', t: 'Deliver OTP', d: 'At the shelter the collector shows a second code. The shelter types it, confirms quantity and how many people ate.', c: 'bg-pop text-ink' },
  { n: '05', t: 'Paid', d: 'Only after delivery and verification: collector paid, giver rewarded, an impact record written. Never on posting.', c: 'bg-bone text-ink' },
];

const ROLES = [
  { to: '/giver', t: 'Giver', d: 'Restaurants, caterers, textile units. Post surplus, watch the live board, read the OTP aloud.', c: 'text-pop' },
  { to: '/org', t: 'Organisation', d: 'Shelters and orphanages. Set standing demand, accept offers, receive with OTP #2.', c: 'text-sky' },
  { to: '/collector', t: 'Collector', d: 'Mobile view. Go online, accept an offer, pick up, deliver, get paid per verified run.', c: 'text-coral' },
];

function Reveal({ children, className = '', delay = 0 }) {
  return (
    <motion.div initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }} className={className}>{children}</motion.div>
  );
}

function Hero({ stats }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], [0, 160]);
  const op = useTransform(scrollYProgress, [0, 0.8], [1, 0]);
  const words = ['Surplus', 'in.', 'Meals', 'out.'];
  return (
    <section ref={ref} className="relative min-h-[88vh] flex items-center px-6">
      <motion.div style={{ y, opacity: op }} className="mx-auto max-w-7xl w-full">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-pop/40 bg-pop/10 text-pop text-xs font-mono mb-8">
          <span className="w-2 h-2 rounded-full bg-pop pulse-dot" /> LIVE · {stats.deliveries} verified deliveries
        </motion.div>
        <h1 className="hero-title">
          {words.map((w, i) => (
            <span key={i} className="inline-block overflow-hidden align-bottom mr-[0.18em] pb-[0.08em]">
              <motion.span className={cx('inline-block', i > 1 ? 'text-pop' : '', i === 1 || i === 3 ? 'outline-text' : '')}
                initial={{ y: '110%', rotate: 6 }} animate={{ y: 0, rotate: 0 }} transition={{ delay: 0.15 + i * 0.12, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                whileHover={{ y: -8, rotate: -2 }}>
                {w}
              </motion.span>
            </span>
          ))}
        </h1>
        <motion.p initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9 }} className="mt-8 max-w-xl text-lg text-bone-muted">
          A commission-based network that moves usable food from businesses to verified shelters. Two OTPs and a photo prove every handoff. Collectors get paid only for verified delivery.
        </motion.p>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.05 }} className="mt-9 flex flex-wrap gap-3">
          <Link to="/demo"><Magnetic className="text-base px-7 py-3.5">Run the live demo →</Magnetic></Link>
          <Link to="/login/giver"><Magnetic variant="ghost" className="text-base px-7 py-3.5">Give surplus</Magnetic></Link>
            <Link to="/login/org"><Magnetic variant="ghost" className="text-base px-7 py-3.5">Receive</Magnetic></Link>
        </motion.div>
        <div className="mt-14 grid grid-cols-2 md:grid-cols-4 gap-3 max-w-4xl">
          <Stat label="Meals recovered" value={stats.meals} />
          <Stat label="People reached" value={stats.people} accent="sky" />
          <Stat label="Weight (kg)" value={stats.weightKg} accent="bone" />
          <Stat label="Organisations" value={stats.orgsServed} accent="coral" />
        </div>
      </motion.div>
      <motion.div animate={{ y: [0, 10, 0] }} transition={{ repeat: Infinity, duration: 2 }} className="absolute bottom-6 left-1/2 text-xs font-mono text-bone-dim">scroll ↓</motion.div>
    </section>
  );
}

function Ticker({ events }) {
  const items = events.length ? events.slice(0, 12) : [{ id: 'x', type: 'waiting for the first listing', at: Date.now() }];
  const row = [...items, ...items];
  return (
    <div className="border-y border-bone/10 bg-ink-800/70 overflow-hidden py-3">
      <div className="marquee">
        {row.map((e, i) => (
          <span key={`${e.id}-${i}`} className="flex items-center gap-3 font-mono text-sm whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-pop" /><span className="text-pop">{e.type}</span>
            <span className="text-bone-dim">{new Date(e.at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

function FlowSection() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const smooth = useSpring(scrollYProgress, { stiffness: 90, damping: 24 });
  const x = useTransform(smooth, [0, 1], ['0%', `-${(FLOW.length - 1) * 20}%`]);
  const bar = useTransform(smooth, [0, 1], ['0%', '100%']);
  const [idx, setIdx] = useState(0);
  React.useEffect(() => smooth.on('change', (v) => setIdx(Math.min(FLOW.length - 1, Math.round(v * (FLOW.length - 1))))), [smooth]);
  return (
    <section ref={ref} className="relative" style={{ height: `${FLOW.length * 70}vh` }}>
      <div className="sticky top-0 h-screen flex flex-col justify-center overflow-hidden">
        <div className="px-6 mx-auto max-w-7xl w-full mb-8">
          <div className="label">How it works</div>
          <h2 className="font-display text-5xl md:text-7xl">Five steps. <span className="text-pop">Zero trust needed.</span></h2>
        </div>
        <motion.div style={{ x }} className="flex gap-6 pl-6 md:pl-[max(1.5rem,calc((100vw-80rem)/2+1.5rem))] w-[500%]">
          {FLOW.map((f, i) => (
            <motion.div key={f.n} animate={{ scale: i === idx ? 1 : 0.92, opacity: i === idx ? 1 : 0.45 }} transition={{ duration: 0.4 }}
              className="card p-8 w-[20%] min-w-[300px] max-w-[460px] min-h-[300px] flex flex-col justify-between shrink-0">
              <div className="flex items-center justify-between">
                <span className={cx('w-14 h-14 rounded-2xl grid place-items-center font-display text-2xl font-bold', f.c)}>{f.n}</span>
                <span className="font-mono text-xs text-bone-dim">STEP {i + 1}/5</span>
              </div>
              <div>
                <div className="font-display text-4xl mb-3">{f.t}</div>
                <p className="text-bone-muted text-sm leading-relaxed">{f.d}</p>
              </div>
            </motion.div>
          ))}
        </motion.div>
        <div className="px-6 mx-auto max-w-7xl w-full mt-8"><div className="h-1 rounded-full bg-bone/10 overflow-hidden"><motion.div style={{ width: bar }} className="h-full bg-pop" /></div></div>
      </div>
    </section>
  );
}

function Roles() {
  return (
    <section className="px-6 mx-auto max-w-7xl py-24">
      <Reveal><div className="label">Three workspaces, one live state</div><h2 className="font-display text-5xl md:text-6xl mb-10">Pick your <span className="text-pop">seat</span></h2></Reveal>
      <div className="grid md:grid-cols-3 gap-5">
        {ROLES.map((r, i) => (
          <Reveal key={r.to} delay={i * 0.1}>
            <Link to={r.to} className="block">
              <Card tilt className="p-7 h-full min-h-[260px] group">
                <div className={cx('font-display text-4xl mb-3', r.c)}>{r.t}</div>
                <p className="text-bone-muted text-sm">{r.d}</p>
                <div className="mt-8 font-mono text-xs text-bone-dim group-hover:text-pop transition-colors">Open workspace →</div>
              </Card>
            </Link>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function Slider({ label, value, min, max, step = 1, onChange, unit }) {
  return (
    <div>
      <div className="flex justify-between text-sm mb-2"><span className="text-bone-muted">{label}</span><span className="font-mono text-pop">{value}{unit}</span></div>
      <input type="range" className="slider" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </div>
  );
}

function Calculator() {
  const [minutes, setMinutes] = useState(120);
  const [km, setKm] = useState(8);
  const [meals, setMeals] = useState(40);
  const c = useMemo(() => computeCommission({ minutesLeft: minutes, km, verifiedMeals: meals }), [minutes, km, meals]);
  const rows = [
    ['Collector pay', c.collectorPay, 'text-coral'],
    ['Giver reward', c.giverReward, 'text-pop'],
    ['Platform fee (10%)', c.platformFee, 'text-bone'],
  ];
  return (
    <section className="px-6 mx-auto max-w-7xl py-24">
      <Reveal>
        <div className="label">Commission engine</div>
        <h2 className="font-display text-5xl md:text-6xl mb-3">Paid for <span className="text-pop">speed</span>, not volume</h2>
        <p className="text-bone-muted max-w-2xl mb-10">Pay rises as the safe-until clock runs down. Rewards use verified meals, never the number listed. Values are illustrative and need a pilot to tune.</p>
      </Reveal>
      <Card className="p-6 md:p-10 grid md:grid-cols-2 gap-10">
        <div className="space-y-7">
          <Slider label="Minutes left until safe-until" value={minutes} min={20} max={240} step={5} unit=" min" onChange={setMinutes} />
          <Slider label="Trip distance" value={km} min={1} max={30} unit=" km" onChange={setKm} />
          <Slider label="Verified meals" value={meals} min={5} max={200} step={5} onChange={setMeals} />
          <div className="font-mono text-xs text-bone-dim leading-relaxed">
            urgency = 1 + (1 − min/240) = <span className="text-pop">{c.urgency}</span><br />
            pay = min(300, round((25 + 8×km) × urgency))<br />
            reward = 1.5 × verified meals
          </div>
        </div>
        <div>
          {rows.map(([l, v, col]) => (
            <div key={l} className="flex items-baseline justify-between py-3 border-b border-bone/10">
              <span className="text-bone-muted">{l}</span>
              <Counter value={v} prefix="₹" decimals={v % 1 ? 2 : 0} className={cx('font-display text-3xl', col)} />
            </div>
          ))}
          <div className="flex items-baseline justify-between pt-5">
            <span className="label !mb-0">Sponsor pays</span>
            <Counter value={c.sponsorCost} prefix="₹" decimals={2} className="font-display text-5xl text-pop" />
          </div>
          <div className="text-right font-mono text-xs text-bone-dim mt-1">{inr(c.costPerMeal)} per meal</div>
        </div>
      </Card>
    </section>
  );
}

const SAFETY = [
  ['Safe-until on every listing', 'The engine never offers food it cannot deliver before this time.'],
  ['Same-day cooked only', 'Cooked time is mandatory and must be today.'],
  ['Packaging checklist', 'Sealed, labelled, covered. Posting is blocked until ticked.'],
  ['Diet and allergens', 'Veg or non-veg and allergens are required. Receivers can exclude them.'],
  ['Verified receivers only', 'Unverified organisations never get offers.'],
  ['Auto donation record', 'Donor, recipient, collector, date, item and quantity for every delivery.'],
];

function Safety() {
  return (
    <section className="px-6 mx-auto max-w-7xl py-24">
      <Reveal><div className="label">Food safety</div><h2 className="font-display text-5xl md:text-6xl mb-10">Built in, <span className="text-coral">not bolted on</span></h2></Reveal>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {SAFETY.map(([t, d], i) => (
          <Reveal key={t} delay={(i % 3) * 0.08}>
            <Card className="p-6 h-full"><div className="font-mono text-coral text-xs mb-3">0{i + 1}</div><div className="font-display text-xl mb-2">{t}</div><p className="text-sm text-bone-muted">{d}</p></Card>
          </Reveal>
        ))}
      </div>
      <p className="text-xs text-bone-dim mt-6">Check the current FSSAI surplus food recovery and distribution rules for exact registration and record keeping. This is not legal advice.</p>
    </section>
  );
}

function Impact({ stats }) {
  const items = [
    ['Meals recovered', stats.meals, '', 'pop'],
    ['Est. weight (kg)', stats.weightKg, '', 'bone'],
    ['People reached', stats.people, '', 'sky'],
    ['Collectors paid', stats.collectorsPaid, '', 'coral'],
    ['Cost per meal', stats.costPerMeal, '₹', 'pop'],
    ['Avg time to pickup (min)', stats.avgPickupMin, '', 'bone'],
  ];
  return (
    <section className="px-6 mx-auto max-w-7xl py-24">
      <Reveal><div className="label">Impact so far</div><h2 className="font-display text-5xl md:text-6xl mb-10">Every number is a <span className="text-pop">verified delivery</span></h2></Reveal>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
        {items.map(([l, v, p, a]) => <Stat key={l} label={l} value={v} prefix={p} decimals={p ? 2 : 0} accent={a} />)}
      </div>
    </section>
  );
}

function CTA() {
  return (
    <section className="px-6 mx-auto max-w-7xl py-24 text-center">
      <Reveal>
        <h2 className="hero-title !text-[clamp(2.6rem,8vw,7rem)]">Watch one dinner <span className="text-pop">travel.</span></h2>
        <div className="mt-10 flex justify-center gap-3 flex-wrap">
          <Link to="/demo"><Magnetic className="text-base px-8 py-4">Open the control room →</Magnetic></Link>
          <Link to="/sponsor"><Magnetic variant="ghost" className="text-base px-8 py-4">See sponsor view</Magnetic></Link>
        </div>
      </Reveal>
    </section>
  );
}

export default function HomePage() {
  const { state } = useStore();
  const stats = useMemo(() => statsFor(state), [state]);
  return (
    <div>
      <Hero stats={stats} />
      <Ticker events={state.events} />
      <FlowSection />
      <Roles />
      <Calculator />
      <Safety />
      <Impact stats={stats} />
      <CTA />
    </div>
  );
}

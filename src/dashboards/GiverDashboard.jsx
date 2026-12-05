import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { statsFor, useStore } from '../store/store';
import { Card, Countdown, Empty, EventFeed, Magnetic, SectionTitle, Stat, StatusBadge, StatusTimeline, ago, cx } from '../ui';
import { useAuth, useSessionActor } from '../auth/AuthContext';
import PostForm from './giver/PostForm';
import LiveBoard from './giver/LiveBoard';
import { History, Impact, Onboarding, Rewards, Settings } from './giver/Reports';
import { ACTIVE, toLocalInput } from './giver/helpers';

const TABS = [
  ['overview', 'Overview'],
  ['post', 'Post'],
  ['live', 'Live board'],
  ['rewards', 'Rewards'],
  ['impact', 'Impact'],
  ['history', 'History'],
  ['settings', 'Settings'],
];
const GIVER_IDS = ['g1', 'g2', 'g3', 'g4'];

function Bell({ notes, onOpen }) {
  const [open, setOpen] = useState(false);
  const unread = notes.filter((n) => !n.read).length;
  return (
    <div className="relative">
      <button
        aria-label="Notifications"
        onClick={() => { setOpen((o) => !o); if (!open) onOpen(); }}
        className="relative w-10 h-10 rounded-full border border-bone/15 grid place-items-center hover:border-pop transition-colors"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></svg>
        {unread > 0 && <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-coral text-ink text-[11px] font-bold grid place-items-center">{unread}</span>}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -8, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8 }} className="absolute right-0 mt-2 w-80 max-w-[85vw] z-40 glass rounded-2xl p-3 max-h-96 overflow-auto">
            <div className="label px-1">Notifications</div>
            {!notes.length && <div className="text-sm text-bone-dim p-2">Nothing yet.</div>}
            {notes.slice(0, 20).map((n) => (
              <div key={n.id} className="px-2 py-2 rounded-xl hover:bg-bone/5">
                <div className="flex items-center gap-2 text-sm font-semibold">{!n.read && <span className="w-1.5 h-1.5 rounded-full bg-pop" />}{n.title}</div>
                <div className="text-xs text-bone-muted">{n.body}</div>
                <div className="text-[10px] text-bone-dim mt-0.5">{ago(n.at)}</div>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function Overview({ state, now, giver, onPost, goLive }) {
  const s = statsFor(state, { giverId: giver.id });
  const active = state.listings.filter((l) => l.giverId === giver.id && ACTIVE.includes(l.status) && !['VERIFIED'].includes(l.status));
  return (
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="card p-6 sm:p-8 flex flex-wrap items-center gap-6 justify-between bg-gradient-to-br from-pop/10 to-transparent">
        <div>
          <div className="label">Welcome back</div>
          <div className="font-display text-3xl sm:text-4xl">{giver.name}</div>
          <div className="text-sm text-bone-muted mt-1">Trust score {giver.trust}/100 · {giver.area}</div>
        </div>
        <Magnetic onClick={onPost} className="text-base px-8 py-4">Post surplus</Magnetic>
      </motion.div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Stat label="Meals recovered (7d)" value={s.mealsWeek} />
        <Stat label="Rewards earned" value={s.rewards} prefix="₹" decimals={2} accent="sky" />
        <Stat label="Pickup success rate" value={s.successRate} suffix="%" accent="bone" />
        <Stat label="Avg time to pickup" value={s.avgPickupMin} suffix=" min" accent="coral" />
      </div>

      <div className="grid lg:grid-cols-[1fr_300px] gap-5">
        <div>
          <SectionTitle right={active.length ? <button onClick={goLive} className="text-xs text-pop hover:underline">Open live board</button> : null}>Live strip</SectionTitle>
          {!active.length && <Card className="p-6"><Empty title="No active listings" body="Post surplus and watch it move from posted to paid." /></Card>}
          <div className="space-y-3">
            <AnimatePresence initial={false}>
              {active.map((l) => {
                const offer = state.offers.find((o) => o.listingId === l.id && o.status === 'pending');
                return (
                  <Card key={l.id} layout initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="p-4">
                    <div className="flex items-center justify-between gap-3 mb-3">
                      <div className="min-w-0"><div className="font-semibold truncate">{l.description}</div><div className="text-xs text-bone-dim">{l.quantity} {l.unit}</div></div>
                      <div className="flex items-center gap-3 shrink-0">
                        {offer && <Countdown to={offer.expiresAt} now={now} className="text-xs" />}
                        <StatusBadge status={l.status} />
                      </div>
                    </div>
                    <StatusTimeline status={l.status} />
                  </Card>
                );
              })}
            </AnimatePresence>
          </div>
        </div>
        <div>
          <SectionTitle>Live events</SectionTitle>
          <Card className="p-4">
            <EventFeed events={state.events} filter={(e) => !e.listingId || state.listings.find((l) => l.id === e.listingId)?.giverId === giver.id} />
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function GiverDashboard({ actorId = 'g1' }) {
  const { state, now, actions } = useStore();
  const sessionId = useSessionActor('giver');
  const { signOut } = useAuth();
  const [actor, setActor] = useState(actorId);
  const [tab, setTab] = useState('overview');
  const [prefill, setPrefill] = useState(null);
  const giver = state.givers.find((g) => g.id === (sessionId || actor)) || state.givers[0];
  const notes = useMemo(() => state.notifications.filter((n) => n.userId === giver.id), [state.notifications, giver.id]);
  const activeCount = state.listings.filter((l) => l.giverId === giver.id && ['POSTED', 'MATCHED', 'ACCEPTED', 'ESCALATED', 'PICKED_UP'].includes(l.status)).length;

  const repost = (l) => {
    setPrefill({
      category: l.category, description: l.description, quantity: l.quantity, diet: l.diet, allergens: l.allergens || [],
      mealType: l.mealType || null, notes: l.notes || '', address: l.pickup.address,
      cookedAt: toLocalInput(Date.now() - 20 * 60000), safeUntil: toLocalInput(Date.now() + 160 * 60000), safeTouched: false,
    });
    setTab('post');
    actions.say('Loaded from history. Check the times and post.');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex items-center gap-2">
          <span className="font-display text-xl">Giver</span>
          {sessionId ? <span className="text-sm font-semibold">{giver.name}</span> : (
          <select aria-label="Switch giver" value={giver.id} onChange={(e) => { setActor(e.target.value); setTab('overview'); setPrefill(null); }} className="input !w-auto !py-1.5 text-sm">
            {GIVER_IDS.map((id) => {
              const g = state.givers.find((x) => x.id === id);
              return g ? <option key={id} value={id}>{g.name}{g.verified ? '' : ' (pending)'}</option> : null;
            })}
          </select>)}
          {giver.verified ? <span className="text-[11px] px-2.5 py-1 rounded-full bg-pop/15 text-pop font-semibold">Verified giver</span> : <span className="text-[11px] px-2.5 py-1 rounded-full bg-coral/20 text-coral font-semibold">Pending</span>}
        </div>
        <div className="flex items-center gap-2">
        {sessionId && <button type="button" onClick={signOut} className="btn-ghost px-4 py-2 rounded-full text-sm">Sign out</button>}
        <Bell notes={notes} onOpen={() => setTimeout(() => actions.markRead(giver.id), 1500)} />
        </div>
      </div>

      {!giver.verified ? (
        <div>
          <div role="status" className="card p-4 mb-4 text-sm border-coral/40 text-coral">Pending verification. An admin must approve your account before you can post surplus.</div>
          <Onboarding key={giver.id} giver={giver} />
          <div className="text-center mt-4">
            <Magnetic variant="ghost" onClick={() => actions.approve('giver', giver.id)}>Demo: approve as admin</Magnetic>
          </div>
        </div>
      ) : (
        <>
          <div className="flex gap-1 overflow-x-auto pb-2 mb-5 border-b border-bone/8" role="tablist">
            {TABS.map(([k, label]) => (
              <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cx('relative px-4 py-2.5 text-sm whitespace-nowrap transition-colors', tab === k ? 'text-pop' : 'text-bone-muted hover:text-bone')}>
                {label}
                {k === 'live' && activeCount > 0 && <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded-full bg-pop text-ink font-bold">{activeCount}</span>}
                {tab === k && <motion.span layoutId="giver-tab" className="absolute inset-x-2 -bottom-[9px] h-0.5 bg-pop rounded-full" />}
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait">
            <motion.div key={`${giver.id}-${tab}`} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}>
              {tab === 'overview' && <Overview state={state} now={now} giver={giver} onPost={() => setTab('post')} goLive={() => setTab('live')} />}
              {tab === 'post' && <PostForm giver={giver} actions={actions} prefill={prefill} clearPrefill={() => setPrefill(null)} onPosted={() => setTab('live')} />}
              {tab === 'live' && <LiveBoard state={state} now={now} giver={giver} actions={actions} onPost={() => setTab('post')} />}
              {tab === 'rewards' && <Rewards state={state} giver={giver} />}
              {tab === 'impact' && <Impact state={state} giver={giver} />}
              {tab === 'history' && <History state={state} giver={giver} onRepost={repost} />}
              {tab === 'settings' && <Settings giver={giver} actions={actions} />}
            </motion.div>
          </AnimatePresence>
        </>
      )}
    </div>
  );
}

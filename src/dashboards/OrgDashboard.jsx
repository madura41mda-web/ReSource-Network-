import React, { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Bell, ShieldAlert } from 'lucide-react';
import { useAuth, useSessionActor } from '../auth/AuthContext';
import { useStore } from '../store/store';
import { Card, Empty, Magnetic, ago, cx } from '../ui';
import { buildOrgData } from './org/data';
import Onboarding from './org/Onboarding';
import Demand from './org/Demand';
import Receive from './org/Receive';
import { Offers, Overview } from './org/OverviewOffers';
import CollectorView from './CollectorView';
import { Capacity, Feedback, History, Reach } from './org/Tabs';

const TABS = [
  ['overview', 'Overview'], ['demand', 'Demand'], ['offers', 'Offers'], ['receive', 'Receive'],
  ['capacity', 'Capacity'], ['reach', 'Reach'], ['history', 'History'], ['feedback', 'Feedback'], ['collectors', 'Collectors'],
];

function Bell_({ userId }) {
  const { state, actions } = useStore();
  const [open, setOpen] = useState(false);
  const list = state.notifications.filter((n) => n.userId === userId).slice(0, 12);
  const unread = list.filter((n) => !n.read).length;
  return (
    <div className="relative">
      <button type="button" aria-label="Notifications" onClick={() => { setOpen((o) => !o); if (!open) actions.markRead(userId); }}
        className="relative w-11 h-11 rounded-full btn-ghost grid place-items-center">
        <motion.span animate={unread ? { rotate: [0, -14, 14, -8, 0] } : {}} transition={{ repeat: unread ? Infinity : 0, repeatDelay: 3, duration: 0.7 }}><Bell size={18} /></motion.span>
        {unread > 0 && <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-coral text-ink text-[11px] font-bold grid place-items-center">{unread}</span>}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -8, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8 }}
            className="absolute right-0 mt-2 w-80 max-w-[85vw] glass rounded-2xl p-3 z-50 max-h-96 overflow-auto">
            {list.map((n) => (
              <div key={n.id} className="p-2.5 rounded-xl hover:bg-bone/5">
                <div className="text-sm font-medium">{n.title}</div>
                <div className="text-xs text-bone-muted">{n.body}</div>
                <div className="text-[10px] text-bone-dim mt-0.5">{ago(n.at)}</div>
              </div>
            ))}
            {!list.length && <div className="text-sm text-bone-dim p-3">No notifications.</div>}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function OrgDashboard({ actorId = 'o1' }) {
  const { state, actions } = useStore();
  const sessionId = useSessionActor('org');
  const { signOut } = useAuth();
  const [actorSel, setActor] = useState(actorId);
  const actor = sessionId || actorSel;
  const [tab, setTab] = useState('overview');
  const d = useMemo(() => buildOrgData(state, actor), [state, actor]);
  const org = d.org;

  const badge = { offers: d.offers.length, receive: d.receivable.length };

  return (
    <div className="min-h-screen bg-ink text-bone px-4 md:px-8 py-6 max-w-7xl mx-auto">
      <header className="flex flex-wrap items-center gap-4 justify-between mb-6">
        <div>
          <div className="label">Organisation dashboard</div>
          <h1 className="font-display text-3xl md:text-4xl">{org ? org.name : 'Organisation'}</h1>
          {org && <div className="text-sm text-bone-muted flex items-center gap-2">{org.type} · {org.area}
            {org.verified
              ? <span className="px-2 py-0.5 rounded-full bg-pop/15 text-pop text-[11px] font-semibold">Verified receiver</span>
              : <span className="px-2 py-0.5 rounded-full bg-coral/15 text-coral text-[11px] font-semibold">Pending approval</span>}</div>}
        </div>
        <div className="flex items-center gap-3">
          {sessionId ? <button type="button" onClick={signOut} className="btn-ghost px-4 py-2 rounded-full text-sm">Sign out</button> : (
          <select aria-label="Switch organisation" className="input !w-auto" value={actor} onChange={(e) => { setActor(e.target.value); setTab('overview'); }}>
            {state.orgs.map((o) => <option key={o.id} value={o.id}>{o.name}{o.verified ? '' : ' (pending)'}</option>)}
          </select>)}
          <Bell_ userId={actor} />
        </div>
      </header>

      {!org ? <Empty title="Organisation not found" body="Pick one from the switcher." /> : !org.verified ? (
        <div className="space-y-6">
          <Card className="p-6 flex gap-4 items-start">
            <ShieldAlert className="text-coral shrink-0" />
            <div>
              <div className="font-display text-xl">Your account is locked until an admin approves it</div>
              <p className="text-sm text-bone-muted mt-1">Offers, demand and receiving are disabled for unverified organisations. Complete your profile and submit it for review.</p>
              {org.submitted && <div className="text-pop text-sm mt-2">Submitted. Waiting for admin approval.</div>}
            </div>
          </Card>
          <Onboarding org={org} submitLabel={org.submitted ? 'Update submission' : 'Submit for approval'}
            onSave={(patch) => { actions.updateOrgCapacity(org.id, patch); actions.say('Profile submitted for admin approval.'); }} />
        </div>
      ) : (
        <>
          <nav className="flex gap-1 overflow-x-auto pb-2 mb-6 border-b border-bone/10" aria-label="Sections">
            {TABS.map(([k, label]) => (
              <button key={k} type="button" onClick={() => setTab(k)} className={cx('relative px-4 py-2.5 text-sm whitespace-nowrap rounded-t-lg', tab === k ? 'text-pop' : 'text-bone-muted hover:text-bone')}>
                {label}
                {badge[k] > 0 && <span className="ml-1.5 inline-grid place-items-center min-w-5 h-5 px-1 rounded-full bg-coral text-ink text-[11px] font-bold">{badge[k]}</span>}
                {tab === k && <motion.span layoutId="orgtab" className="absolute left-2 right-2 -bottom-[3px] h-[2px] bg-pop rounded-full" />}
              </button>
            ))}
          </nav>
          <AnimatePresence mode="wait">
            <motion.div key={`${actor}-${tab}`} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }}>
              {tab === 'overview' && <Overview d={d} go={setTab} />}
              {tab === 'demand' && <Demand d={d} />}
              {tab === 'offers' && <Offers d={d} />}
              {tab === 'receive' && <Receive d={d} />}
              {tab === 'capacity' && <Capacity d={d} />}
              {tab === 'reach' && <Reach d={d} />}
              {tab === 'history' && <History d={d} />}
              {tab === 'feedback' && <Feedback d={d} />}
              {tab === 'collectors' && <CollectorView />}
            </motion.div>
          </AnimatePresence>
        </>
      )}
    </div>
  );
}

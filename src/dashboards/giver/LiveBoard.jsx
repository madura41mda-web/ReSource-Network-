import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Card, Countdown, Empty, Magnetic, OtpDisplay, SectionTitle, StatusBadge, StatusTimeline, Tag, clock, cx } from '../../ui';
import { ACTIVE, CANCELLABLE } from './helpers';

const FLAG_TEXT = {
  NO_RECEIVER: 'No receiving organisation could take this. Try again or cancel.',
  NO_COLLECTOR: 'No collector found. Try again or cancel.',
};

function Handoff({ task, listing, giver, actions }) {
  const [qty, setQty] = useState(task.quantity);
  const [issue, setIssue] = useState('');
  const [open, setOpen] = useState(false);
  const locked = !!task.pickedAt;
  return (
    <div className="mt-4 rounded-2xl border border-pop/25 bg-pop/5 p-4">
      <div className="label">Handoff confirmation</div>
      <div className="text-sm text-bone-muted mb-3">
        Expected quantity: <b className="text-bone">{task.quantity} {listing.unit}</b>
      </div>
      {!locked && (
        <div className="flex flex-wrap items-end gap-2">
          <div className="w-28">
            <span className="label">Correct to</span>
            <input className="input" type="number" min="1" value={qty} onChange={(e) => setQty(e.target.value)} />
          </div>
          <Magnetic
            variant="ghost"
            onClick={() => {
              if (!(Number(qty) > 0)) return actions.say('Enter a quantity above zero.', 'warn');
              actions.giverCorrectQuantity(task.id, Number(qty));
              actions.say('Quantity updated.');
            }}
          >
            Update quantity
          </Magnetic>
          <Magnetic variant="ghost" onClick={() => setOpen((o) => !o)}>Flag an issue</Magnetic>
        </div>
      )}
      <AnimatePresence>
        {open && !locked && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="flex gap-2 mt-3">
              <input className="input" value={issue} onChange={(e) => setIssue(e.target.value)} placeholder="What is wrong? e.g. container damaged" />
              <Magnetic
                variant="danger"
                onClick={() => {
                  if (issue.trim().length < 3) return actions.say('Describe the issue.', 'warn');
                  actions.raiseDispute(task.id, giver.id, issue.trim());
                  setOpen(false);
                  setIssue('');
                }}
              >
                Raise
              </Magnetic>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function ListingCard({ listing, state, now, giver, actions }) {
  const task = state.tasks.find((t) => t.id === listing.taskId && !t.cancelled);
  const collector = task && state.collectors.find((c) => c.id === task.collectorId);
  const org = listing.orgId && state.orgs.find((o) => o.id === listing.orgId);
  const offer = state.offers.find((o) => o.listingId === listing.id && o.status === 'pending');
  const flagged = listing.flag || listing.status === 'ESCALATED';
  const arrived = task && task.arrivedPickupAt && !task.pickedAt;
  const eta = task && !task.arrivedPickupAt ? Math.max(1, Math.round(task.etaMin - (now - task.acceptedAt) / 60000)) : null;
  const canCancel = CANCELLABLE.includes(listing.status);
  const canSimulate = task && !task.arrivedPickupAt && !task.pickedAt && listing.status === 'ACCEPTED';
  const minsLeft = Math.round((listing.safeUntil - now) / 60000);

  return (
    <Card layout initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }} className="p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-bone/10">
        <div className="min-w-0">
          <div className="font-display text-xl leading-tight">{listing.description}</div>
          <div className="text-xs text-bone-dim mt-1">
            {listing.quantity} {listing.unit} · {listing.diet === 'veg' ? 'Veg' : 'Non-veg'} · posted {clock(listing.postedAt)}
            {minsLeft > 0 && ` · safe for ${minsLeft} min`}
          </div>
        </div>
        <StatusBadge status={listing.status} />
      </div>

      <div className="mt-4 rounded-2xl bg-ink-800/60 border border-bone/10 px-4 py-4"><StatusTimeline status={listing.status} /></div>

      {flagged && (
        <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} className="mt-4 rounded-2xl border border-coral/50 bg-coral/10 p-4">
          <div className="text-coral font-semibold text-sm">Needs attention</div>
          <div className="text-sm text-bone-muted mt-1">{FLAG_TEXT[listing.flag] || 'Nobody accepted in time. The next candidate is being tried.'}</div>
          <div className="flex gap-2 mt-3">
            <Magnetic onClick={() => actions.retryListing(listing.id)}>Try again</Magnetic>
            <Magnetic variant="danger" onClick={() => actions.cancelListing(listing.id)}>Cancel listing</Magnetic>
          </div>
        </motion.div>
      )}

      {offer && (
        <div className="mt-4 flex items-center gap-3 text-sm text-bone-muted">
          <span className="w-2.5 h-2.5 rounded-full bg-sky pulse-dot" />
          {offer.kind === 'org'
            ? (() => {
                const n = state.offers.filter((o) => o.listingId === listing.id && o.kind === 'org' && o.status === 'pending').length;
                return n > 1
                  ? `Posted - sent to ${n} organisations, waiting for one to accept`
                  : `Posted - waiting for ${state.orgs.find((o) => o.id === offer.targetId)?.name || 'a receiver'} to accept`;
              })()
            : 'Waiting for a collector to accept'}
          <Countdown to={offer.expiresAt} now={now} className="text-bone ml-auto" />
        </div>
      )}

      {org && listing.status !== 'POSTED' && (
        <div className="mt-3 text-sm text-bone-muted">Receiver: <b className="text-bone">{org.name}</b> <Tag tone="sky">{org.area}</Tag></div>
      )}

      {collector && task && (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl bg-bone/5 p-3">
          <div className="w-10 h-10 rounded-full bg-pop text-ink grid place-items-center font-bold">{collector.name[0]}</div>
          <div className="min-w-0">
            <div className="text-sm font-semibold">{collector.name}</div>
            <div className="text-xs text-bone-dim">{collector.vehicle} · {collector.plate} · {collector.rating}★</div>
          </div>
          <div className="ml-auto flex items-center gap-2">
            {eta != null && <Tag tone="pop">ETA {eta} min</Tag>}
            <a href={`tel:${collector.phone.replace(/\s/g, '')}`} className="btn-ghost px-4 py-2 text-xs">Call</a>
            <a href={`sms:${collector.phone.replace(/\s/g, '')}`} className="btn-ghost px-4 py-2 text-xs">Message</a>
          </div>
        </div>
      )}

      <AnimatePresence>
        {arrived && (
          <motion.div initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="mt-5 rounded-2xl border border-pop/30 bg-pop/5 p-4">
            <div className="text-center text-sm text-pop mb-3">Collector has arrived. Read this code to them.</div>
            <OtpDisplay code={task.otp1Shown} label="OTP #1 · pickup" />
          </motion.div>
        )}
      </AnimatePresence>

      {task && (listing.status === 'ACCEPTED' || arrived) && <Handoff key={task.id + task.quantity} task={task} listing={listing} giver={giver} actions={actions} />}

      <div className="mt-5 flex flex-wrap gap-2">
        {canSimulate && (
          <Magnetic variant="ghost" onClick={() => actions.arriveAtPickup(task.id)}>Simulate collector arrives (demo)</Magnetic>
        )}
        {canCancel && !flagged && (
          <Magnetic variant="ghost" className="hover:border-coral hover:text-coral" onClick={() => actions.cancelListing(listing.id)}>Cancel before pickup</Magnetic>
        )}
      </div>
    </Card>
  );
}

export default function LiveBoard({ state, now, giver, actions, onPost }) {
  const mine = state.listings.filter((l) => l.giverId === giver.id && ACTIVE.includes(l.status));
  return (
    <div>
      <SectionTitle right={<Magnetic onClick={onPost}>Post surplus</Magnetic>}>Live tracking board</SectionTitle>
      {!mine.length && <Card className="p-6"><Empty title="Nothing in flight" body="Post surplus and it shows up here live." /></Card>}
      <div className={cx('grid gap-4', mine.length > 1 && 'lg:grid-cols-2')}>
        <AnimatePresence mode="popLayout">
          {mine.map((l) => <ListingCard key={l.id} listing={l} state={state} now={now} giver={giver} actions={actions} />)}
        </AnimatePresence>
      </div>
    </div>
  );
}

import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Phone } from 'lucide-react';
import { quantityMismatch, CONFIG } from '../../store/engine';
import { useStore } from '../../store/store';
import { Card, Empty, Field, Magnetic, PhotoInput, SectionTitle, StatusBadge, Tag } from '../../ui';
import { Chip, Confetti, OtpInput } from './parts';
import { etaFor } from './data';

const NOTES = ['Packaging damaged', 'Arrived warm', 'All good', 'Short on count'];

function ResultPanel({ result, onClose }) {
  return (
    <Card className="p-6 relative">
      {!result.disputed && <Confetti />}
      <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="text-center py-8">
        <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', delay: 0.1 }}
          className={`mx-auto w-20 h-20 rounded-full grid place-items-center text-4xl ${result.disputed ? 'bg-coral text-ink' : 'bg-pop text-ink'}`}>{result.disputed ? '!' : '✓'}</motion.div>
        <div className="font-display text-2xl mt-4">{result.disputed ? 'Delivery flagged for review' : 'Delivery verified'}</div>
        <p className="text-sm text-bone-muted mt-1">{result.disputed ? 'The quantity or quality did not match. Payment is held and admin is notified.' : 'Donation record created. Collector paid and giver rewarded (simulated).'}</p>
        <div className="mt-5"><Magnetic variant="ghost" onClick={onClose}>Dismiss</Magnetic></div>
      </motion.div>
    </Card>
  );
}

function ReceiveCard({ task, d, onDone }) {
  const { now, actions } = useStore();
  const l = d.listingOf(task.listingId);
  const c = d.collectorOf(task.collectorId);
  const g = d.giverOf(task.giverId);
  const expected = task.pickedQty ?? task.quantity;
  const [otp, setOtp] = useState('');
  const [mode, setMode] = useState('match');
  const [qty, setQty] = useState(expected);
  const [people, setPeople] = useState('');
  const [photo, setPhoto] = useState(null);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  const effQty = mode === 'match' ? expected : Number(qty);
  const mm = quantityMismatch(expected, effQty);

  const submit = () => {
    setError('');
    if (otp.length < 4) return setError('Enter the 4-digit OTP shown on the collector screen.');
    if (!(effQty >= 0)) return setError('Enter the quantity received.');
    if (mode === 'flag' && !note.trim()) return setError('Add a quality note when flagging an issue.');
    const r = actions.verifyDelivery(task.id, otp, { qty: effQty, people: Number(people) || 0, photo, note });
    if (!r.ok) { setError(r.error); return; }
    onDone(r);
  };

  return (
    <Card className="p-6 relative">
      <AnimatePresence mode="wait">
        {(
          <motion.div key="form" exit={{ opacity: 0 }}>
            <div className="flex justify-between gap-3 flex-wrap mb-5">
              <div>
                <div className="font-display text-xl">{expected} {l?.unit} · {l?.description}</div>
                <div className="text-sm text-bone-muted">From {g?.name} · carried by {c?.name}</div>
              </div>
              <div className="text-right">
                {task.arrivedDropAt ? <Tag tone="pop">Collector at your door</Tag> : <Tag tone="sky">ETA {etaFor(task, now)} min</Tag>}
              </div>
            </div>

            {!task.arrivedDropAt && (
              <div className="rounded-xl border border-dashed border-bone/20 p-4 mb-5 flex items-center justify-between gap-3 flex-wrap">
                <span className="text-sm text-bone-muted">Waiting for the collector. For the demo you can trigger the arrival yourself.</span>
                <Magnetic variant="ghost" onClick={() => actions.arriveAtDrop(task.id)}>Simulate collector arrives</Magnetic>
              </div>
            )}

            <div className="grid md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <span className="label">OTP #2 (shown on collector's screen)</span>
                  <OtpInput value={otp} onChange={setOtp} />
                </div>
                <div>
                  <span className="label">Quantity check</span>
                  <div className="flex gap-2 flex-wrap">
                    <Chip active={mode === 'match'} onClick={() => { setMode('match'); setQty(expected); }}>Matches ({expected})</Chip>
                    <Chip active={mode === 'less'} onClick={() => { setMode('less'); setQty(Math.max(0, expected - 1)); }}>Less</Chip>
                    <Chip active={mode === 'flag'} tone="coral" onClick={() => setMode('flag')}>Flag issue</Chip>
                  </div>
                  {mode !== 'match' && <input type="number" min="0" className="input mt-3" value={qty} onChange={(e) => setQty(e.target.value)} aria-label="Received quantity" />}
                  {mm > CONFIG.mismatchThreshold && <div className="text-coral text-xs mt-2">Difference of {Math.round(mm * 100)}% is above {CONFIG.mismatchThreshold * 100}%. This will be disputed.</div>}
                </div>
                <Field label="People served from this delivery (number only)"><input type="number" min="0" className="input" value={people} onChange={(e) => setPeople(e.target.value)} placeholder="e.g. 40" /></Field>
              </div>
              <div className="space-y-4">
                <PhotoInput value={photo} onChange={setPhoto} label="Delivery photo (optional)" />
                <div>
                  <span className="label">Quality note</span>
                  <div className="flex flex-wrap gap-2 mb-2">{NOTES.map((n) => <Chip key={n} active={note === n} onClick={() => setNote(note === n ? '' : n)}>{n}</Chip>)}</div>
                  <input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note" />
                </div>
                {c?.phone && <a href={`tel:${c.phone.replace(/\s/g, '')}`} className="inline-flex items-center gap-2 text-sm text-sky"><Phone size={14} /> Call {c.name}</a>}
              </div>
            </div>
            {error && <motion.div initial={{ x: -8 }} animate={{ x: [0, -6, 6, -4, 0] }} className="text-coral text-sm mt-4">{error}</motion.div>}
            <div className="mt-5"><Magnetic onClick={submit} disabled={!task.arrivedDropAt}>Confirm delivery</Magnetic></div>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}

export default function Receive({ d }) {
  const { state } = useStore();
  const [done, setDone] = useState([]);
  const justDone = d.deliveredTasks.filter((t) => Date.now() - t.deliveredAt < 20000);
  return (
    <div>
      <SectionTitle>Receive a delivery</SectionTitle>
      <div className="space-y-5">
        {done.map((x) => <ResultPanel key={x.id} result={x.result} onClose={() => setDone((p) => p.filter((y) => y.id !== x.id))} />)}
        {d.receivable.map((t) => <ReceiveCard key={t.id} task={t} d={d} onDone={(result) => setDone((p) => [{ id: t.id, result }, ...p])} />)}
      </div>
      {!d.receivable.length && !done.length && <Empty title="No delivery to receive" body="Once a collector picks up your offer and sets off, it appears here." />}
      {d.openTasks.length > d.receivable.length && (
        <div className="text-sm text-bone-dim mt-6">{d.openTasks.length - d.receivable.length} accepted task(s) still waiting for pickup.</div>
      )}
      {justDone.length > 0 && <div className="mt-6 flex gap-2 items-center text-sm text-bone-muted">Just verified: {justDone.map((t) => <StatusBadge key={t.id} status={state.listings.find((l) => l.id === t.listingId)?.status || 'DELIVERED'} />)}</div>}
    </div>
  );
}

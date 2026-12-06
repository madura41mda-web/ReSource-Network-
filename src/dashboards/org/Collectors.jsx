import React, { useState } from 'react';
import { Card, Field, Magnetic, SectionTitle, Tag } from '../../ui';
import { useStore } from '../../store/store';
import { CollectorTasks } from '../CollectorView';

const EMPTY = { name: '', phone: '', vehicle: '', plate: '' };

export default function Collectors({ org }) {
  const { state, actions } = useStore();
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState('');
  const mine = state.collectors.filter((collector) => collector.orgId === org.id);
  const pending = mine.filter((collector) => !collector.verified);
  const collectors = mine.filter((collector) => collector.verified);
  const clean = { phone: (v) => v.replace(/\D/g, '').slice(0, 10), plate: (v) => v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10) };
  const update = (key) => (event) => { const v = clean[key] ? clean[key](event.target.value) : event.target.value; setForm((current) => ({ ...current, [key]: v })); };

  const submit = () => {
    if (!form.name.trim() || !form.phone.trim()) return setError('Add the person’s name and phone number.');
    if (!/^\d{10}$/.test(form.phone)) return setError('Phone number must be 10 digits.');
    if (form.plate && !/^[A-Z0-9]{10}$/.test(form.plate)) return setError('Plate number must be 10 letters and digits, e.g. KA01AB1234.');
    if (!confirmed) return setError('Confirm that this person has agreed to be added.');
    actions.addCollector({ ...form, name: form.name.trim(), phone: form.phone.trim(), orgId: org.id, lat: org.lat, lng: org.lng });
    setForm(EMPTY);
    setConfirmed(false);
    setError('');
    setAdding(false);
    actions.say('Collector added and confirmed.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <SectionTitle>Collectors</SectionTitle>
        {!adding && <Magnetic onClick={() => setAdding(true)}>Add collector</Magnetic>}
      </div>

      {pending.length > 0 && (
        <Card className="p-6 border-pop/40">
          <div className="label">Waiting for your approval</div>
          <p className="text-sm text-bone-muted mb-4">These people signed up as collectors for your organisation. Only approved collectors get your pickups.</p>
          <div className="space-y-3">
            {pending.map((c) => (
              <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-ink-800/60 border border-bone/10">
                <div>
                  <div className="font-display text-lg">{c.name}</div>
                  <div className="text-sm text-bone-muted">{c.vehicle || 'Vehicle not set'} · {c.plate || 'Plate not set'} · {c.phone}</div>
                </div>
                <div className="flex gap-2">
                  <Magnetic className="!py-1.5 !text-xs" onClick={() => { actions.reviewCollector(c.id, true); actions.say(`${c.name} approved.`); }}>Approve</Magnetic>
                  <Magnetic variant="ghost" className="!py-1.5 !text-xs" onClick={() => actions.reviewCollector(c.id, false)}>Decline</Magnetic>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card className="p-6">
        {adding ? (
          <div className="space-y-4">
            <div>
              <div className="label">Collector onboarding</div>
              <h2 className="font-display text-2xl">Are you adding this person as a collector?</h2>
              <p className="text-sm text-bone-muted mt-1">Add them only after they agree to share their details and take pickup offers for your organisation.</p>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <Field label="Full name"><input className="input" value={form.name} onChange={update('name')} autoComplete="name" /></Field>
              <Field label="Phone"><input className="input" value={form.phone} onChange={update('phone')} type="tel" inputMode="numeric" maxLength={10} placeholder="10-digit number" autoComplete="tel" /></Field>
              <Field label="Vehicle"><input className="input" value={form.vehicle} onChange={update('vehicle')} placeholder="Bike, auto, van…" /></Field>
              <Field label="Plate number"><input className="input" value={form.plate} onChange={update('plate')} maxLength={10} placeholder="KA01AB1234" /></Field>
            </div>
            <label className="flex items-start gap-2 text-sm text-bone-muted">
              <input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} className="mt-1" />
              <span>I confirm this person has agreed to be added as a collector.</span>
            </label>
            {error && <div className="text-sm text-coral" role="alert">{error}</div>}
            <div className="flex gap-2">
              <Magnetic onClick={submit}>Add and confirm person</Magnetic>
              <Magnetic variant="ghost" onClick={() => { setAdding(false); setError(''); }}>Cancel</Magnetic>
            </div>
          </div>
        ) : (
          <div>
            <div className="label">Organisation-managed people</div>
          </div>
        )}
      </Card>

      <div className="grid md:grid-cols-2 gap-4">
        {collectors.map((collector) => (
          <Card key={collector.id} className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="font-display text-xl">{collector.name}</div>
                <div className="text-sm text-bone-muted">{collector.vehicle || 'Vehicle not set'} · {collector.plate || 'Plate not set'}</div>
                <div className="text-xs text-bone-dim mt-1">{collector.phone}</div>
              </div>
              <div className="flex flex-wrap justify-end gap-2">
                <Tag tone="pop">Confirmed</Tag>
                <Tag tone={collector.online ? 'pop' : 'coral'}>{collector.online ? 'Online' : 'Offline'}</Tag>
              </div>
            </div>
            {(state.offers.some((o) => o.kind === 'collector' && o.targetId === collector.id && o.status === 'pending')
              || state.tasks.some((t) => t.collectorId === collector.id && !t.deliveredAt && !t.cancelled)) && (
              <div className="mt-4 pt-4 border-t border-bone/10"><CollectorTasks collectorId={collector.id} /></div>
            )}
            <div className="mt-4 flex justify-end">
              <Magnetic variant="ghost" className="!py-1.5 !text-xs" onClick={() => actions.setCollectorOnline(collector.id, !collector.online)}>
                {collector.online ? 'Set offline' : 'Bring online'}
              </Magnetic>
            </div>
          </Card>
        ))}
        {!collectors.length && <Card className="p-5 text-sm text-bone-dim">No collectors added yet.</Card>}
      </div>
    </div>
  );
}

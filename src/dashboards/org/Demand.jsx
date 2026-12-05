import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Trash2 } from 'lucide-react';
import { CATEGORIES } from '../../store/engine';
import { useStore } from '../../store/store';
import { Card, Empty, Field, Magnetic, SectionTitle, Tag } from '../../ui';
import { Chip, ProgressBar, Toggle } from './parts';

const ALLERGENS = ['nuts', 'dairy', 'gluten', 'soy', 'egg'];
const blank = { category: 'cooked', quantity: 80, windowStart: '19:00', windowEnd: '21:00', diet: 'any', allergenFree: [], label: 'Dinner' };

export default function Demand({ d }) {
  const { state, actions } = useStore();
  const org = d.org;
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState(null);
  const [err, setErr] = useState('');
  const [urgent, setUrgent] = useState({ category: 'cooked', quantity: 30 });
  const up = (k) => (e) => setForm((p) => ({ ...p, [k]: e.target.value }));

  const save = () => {
    if (!(Number(form.quantity) > 0)) return setErr('Quantity must be above zero.');
    if (form.windowStart >= form.windowEnd) return setErr('Window end must be after start.');
    if (Number(form.quantity) > org.dailyIntake) return setErr(`Quantity exceeds daily intake limit (${org.dailyIntake}).`);
    setErr('');
    actions.saveDemand({ ...form, id: editing || undefined, orgId: org.id, quantity: Number(form.quantity) });
    actions.say(editing ? 'Standing demand updated.' : 'Standing demand added.');
    setForm(blank); setEditing(null);
  };
  const edit = (x) => { setEditing(x.id); setForm({ category: x.category, quantity: x.quantity, windowStart: x.windowStart, windowEnd: x.windowEnd, diet: x.diet, allergenFree: x.allergenFree || [], label: x.label || '' }); };
  const toggleAllergen = (a) => setForm((p) => ({ ...p, allergenFree: p.allergenFree.includes(a) ? p.allergenFree.filter((z) => z !== a) : [...p.allergenFree, a] }));
  const urgents = state.urgentRequests.filter((u) => u.orgId === org.id).slice(0, 4);

  return (
    <div className="grid lg:grid-cols-5 gap-6">
      <div className="lg:col-span-3 space-y-4">
        <SectionTitle>Standing demand</SectionTitle>
        <p className="text-sm text-bone-muted -mt-2">Matching uses this first. A home that needs 80 dinners at 8 pm is matched to dinner surplus.</p>
        <AnimatePresence>
          {d.demands.map((x) => (
            <motion.div key={x.id} layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -40 }}>
              <Card className={`p-5 ${x.active ? '' : 'opacity-50'}`}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-display text-xl">{x.quantity} {x.label || CATEGORIES[x.category]?.label}</div>
                    <div className="text-sm text-bone-muted">{x.windowStart} to {x.windowEnd} · {CATEGORIES[x.category]?.label}</div>
                  </div>
                  <Toggle on={x.active} onChange={() => actions.toggleDemand(x.id)} label="Toggle demand" />
                </div>
                <div className="flex flex-wrap gap-1.5 my-3">
                  <Tag tone={x.diet === 'veg' ? 'pop' : 'bone'}>{x.diet === 'veg' ? 'Veg only' : 'Any diet'}</Tag>
                  {(x.allergenFree || []).map((a) => <Tag key={a} tone="coral">no {a}</Tag>)}
                  <Tag>Max intake {org.dailyIntake}/day</Tag>
                </div>
                <ProgressBar pct={((x.fulfilledToday || 0) / x.quantity) * 100} />
                <div className="text-xs text-bone-dim mt-1">{x.fulfilledToday || 0} of {x.quantity} received today</div>
                <div className="flex gap-4 mt-3 text-sm">
                  <button type="button" onClick={() => edit(x)} className="text-sky">Edit</button>
                  <button type="button" onClick={() => actions.removeDemand(x.id)} className="text-coral inline-flex items-center gap-1"><Trash2 size={14} /> Remove</button>
                </div>
              </Card>
            </motion.div>
          ))}
        </AnimatePresence>
        {!d.demands.length && <Empty title="No standing demand yet" body="Add what you need each day so matching can find you first." />}
      </div>

      <div className="lg:col-span-2 space-y-6">
        <Card className="p-5">
          <div className="font-display text-xl mb-4">{editing ? 'Edit demand' : 'Add standing demand'}</div>
          <div className="space-y-3">
            <Field label="Category"><select className="input" value={form.category} onChange={up('category')}>{Object.entries(CATEGORIES).filter(([, c]) => c.food).map(([k, c]) => <option key={k} value={k}>{c.label}</option>)}</select></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Meal label"><input className="input" value={form.label} onChange={up('label')} placeholder="Dinner" /></Field>
              <Field label="Qty per slot"><input type="number" min="1" className="input" value={form.quantity} onChange={up('quantity')} /></Field>
              <Field label="From"><input type="time" className="input" value={form.windowStart} onChange={up('windowStart')} /></Field>
              <Field label="To"><input type="time" className="input" value={form.windowEnd} onChange={up('windowEnd')} /></Field>
            </div>
            <Field label="Dietary rule"><select className="input" value={form.diet} onChange={up('diet')}><option value="any">Any</option><option value="veg">Veg only</option></select></Field>
            <div><span className="label">Allergen-free</span><div className="flex flex-wrap gap-2">{ALLERGENS.map((a) => <Chip key={a} active={form.allergenFree.includes(a)} onClick={() => toggleAllergen(a)}>{a}</Chip>)}</div></div>
            {err && <div className="text-coral text-sm">{err}</div>}
            <div className="flex gap-2"><Magnetic onClick={save}>{editing ? 'Update' : 'Add demand'}</Magnetic>{editing && <Magnetic variant="ghost" onClick={() => { setEditing(null); setForm(blank); }}>Cancel</Magnetic>}</div>
          </div>
        </Card>

        <Card className="p-5">
          <div className="font-display text-xl mb-1">Auto-accept</div>
          <p className="text-sm text-bone-muted mb-3">Automatically accept offers that match standing demand.</p>
          <div className="flex items-center gap-3"><Toggle on={!!state.autoAccept[org.id]} onChange={(v) => actions.setAutoAccept(org.id, v)} label="Auto-accept" /><span className="text-sm">{state.autoAccept[org.id] ? 'On' : 'Off'}</span></div>
        </Card>

        <Card className="p-5">
          <div className="font-display text-xl mb-3">Urgent request</div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Category"><select className="input" value={urgent.category} onChange={(e) => setUrgent({ ...urgent, category: e.target.value })}><option value="cooked">Cooked food</option><option value="packaged">Packaged food</option></select></Field>
            <Field label="Quantity"><input type="number" min="1" className="input" value={urgent.quantity} onChange={(e) => setUrgent({ ...urgent, quantity: e.target.value })} /></Field>
          </div>
          <div className="mt-3"><Magnetic variant="danger" onClick={() => { if (Number(urgent.quantity) > 0) { actions.urgentRequest(org.id, urgent.category, urgent.quantity); actions.say(`Urgent request for ${urgent.quantity} sent to verified givers.`); } }}>Need {urgent.quantity} meals tonight</Magnetic></div>
          {urgents.map((u) => <div key={u.id} className="text-xs text-bone-dim mt-2">Sent: {u.quantity} {u.category} · {new Date(u.at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</div>)}
        </Card>
      </div>
    </div>
  );
}

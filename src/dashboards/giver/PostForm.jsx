import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { CATEGORIES } from '../../store/engine';
import { Card, Field, Magnetic, PhotoInput, SectionTitle, cx } from '../../ui';
import { Chip, toLocalInput, useLocal } from './helpers';

const QUICK = {
  cooked: ['Veg biryani', 'Dinner buffet leftovers', 'Lunch thali', 'Dal and rice', 'Chapati and sabzi'],
  packaged: ['Sandwiches', 'Packed meal boxes', 'Biscuits and snacks', 'Bread loaves', 'Juice cartons'],
};
const ALLERGENS = ['nuts', 'dairy', 'gluten', 'soy', 'egg'];
const MEAL_TYPES = ['Dinner', 'Lunch'];

const blank = (giver) => ({
  category: 'cooked',
  description: '',
  quantity: '',
  diet: 'veg',
  allergens: [],
  cookedAt: toLocalInput(Date.now() - 20 * 60000),
  safeUntil: toLocalInput(Date.now() + 3 * 3600000 - 20 * 60000),
  safeTouched: false,
  address: giver.address,
  notes: '',
  photo: null,
  mealType: new Date().getHours() >= 16 ? 'Dinner' : 'Lunch',
  checklist: { sealed: false, labelled: false, covered: false },
});

export default function PostForm({ giver, actions, prefill, clearPrefill, onPosted }) {
  const [form, setForm] = useState(() => ({ ...blank(giver), ...(prefill || {}) }));
  const [errors, setErrors] = useState({});
  const [templates, setTemplates] = useLocal(`rs_templates_${giver.id}`, [
    { name: 'Dinner buffet leftovers', category: 'cooked', description: 'Dinner buffet leftovers', quantity: 40, diet: 'veg', mealType: 'Dinner' },
  ]);
  const [tplName, setTplName] = useState('');
  const cat = CATEGORIES[form.category];

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  // Auto-suggest safe-until as cooked time + 3h until the giver edits it by hand.
  const setCooked = (v) => {
    const patch = { cookedAt: v };
    if (!form.safeTouched && v) patch.safeUntil = toLocalInput(+new Date(v) + 3 * 3600000);
    set(patch);
  };

  const unit = cat?.unit || 'units';
  const filled = useMemo(() => {
    const checks = [form.description, form.quantity, form.safeUntil, form.checklist.sealed && form.checklist.labelled && form.checklist.covered];
    return Math.round((checks.filter(Boolean).length / checks.length) * 100);
  }, [form]);

  const submit = (e) => {
    e.preventDefault();
    const res = actions.postListing(giver.id, {
      ...form,
      safeUntil: +new Date(form.safeUntil),
      cookedAt: cat?.food ? form.cookedAt : null,
      unit,
    });
    if (!res.ok) {
      setErrors(res.errors);
      actions.say('Fix the highlighted fields.', 'warn');
      return;
    }
    setErrors({});
    actions.say('Posted. Matching a receiver now.');
    clearPrefill?.();
    setForm(blank(giver));
    onPosted?.(res.id);
  };

  const saveTemplate = () => {
    const name = tplName.trim() || form.description.trim();
    if (!name) return actions.say('Add a description or a name first.', 'warn');
    setTemplates([
      ...templates.filter((t) => t.name !== name),
      { name, category: form.category, description: form.description, quantity: form.quantity, diet: form.diet, mealType: form.mealType, allergens: form.allergens },
    ]);
    setTplName('');
    actions.say(`Template "${name}" saved.`);
  };

  const applyTemplate = (t) => {
    const { name, ...rest } = t; // eslint-disable-line no-unused-vars
    set({ ...rest, cookedAt: toLocalInput(Date.now() - 20 * 60000), safeUntil: toLocalInput(Date.now() + 160 * 60000), safeTouched: false });
  };

  const toggleAllergen = (a) => set({ allergens: form.allergens.includes(a) ? form.allergens.filter((x) => x !== a) : [...form.allergens, a] });

  return (
    <form onSubmit={submit} className="grid lg:grid-cols-[1fr_320px] gap-5">
      <div className="space-y-5">
        <SectionTitle right={<span className="text-xs text-bone-dim">Target: under 30 seconds</span>}>Post surplus</SectionTitle>

        {!!templates.length && (
          <Card className="p-4">
            <div className="label">Templates (one tap)</div>
            <div className="flex flex-wrap gap-2">
              {templates.map((t) => (
                <span key={t.name} className="inline-flex">
                  <Chip onClick={() => applyTemplate(t)}>{t.name}</Chip>
                  <button type="button" aria-label={`Delete template ${t.name}`} onClick={() => setTemplates(templates.filter((x) => x.name !== t.name))} className="ml-1 text-bone-dim hover:text-coral text-xs">×</button>
                </span>
              ))}
            </div>
          </Card>
        )}

        <Card className="p-5 space-y-5">
          <div>
            <div className="label">Category</div>
            <div className="flex flex-wrap gap-2">
              {Object.entries(CATEGORIES).map(([k, c]) => (
                <Chip key={k} active={form.category === k} disabled={c.phase2} onClick={() => set({ category: k })}>{c.label}</Chip>
              ))}
            </div>
            {errors.category && <div className="text-coral text-xs mt-1">{errors.category}</div>}
          </div>

          <Field label="Item description" error={errors.description}>
            <input className="input" value={form.description} onChange={(e) => set({ description: e.target.value })} placeholder="e.g. Veg biryani with raita" />
            <div className="flex flex-wrap gap-1.5 mt-2">
              {(QUICK[form.category] || []).map((q) => <Chip key={q} onClick={() => set({ description: q })}>{q}</Chip>)}
            </div>
          </Field>

          <div className="grid sm:grid-cols-2 gap-4">
            <Field label={`Quantity (${unit})`} error={errors.quantity}>
              <input className="input" type="number" min="1" value={form.quantity} onChange={(e) => set({ quantity: e.target.value })} placeholder="40" />
            </Field>
            <div>
              <div className="label">Meal slot (helps matching)</div>
              <div className="flex gap-2">
                {MEAL_TYPES.map((m) => <Chip key={m} active={form.mealType === m} onClick={() => set({ mealType: form.mealType === m ? null : m })}>{m}</Chip>)}
              </div>
            </div>
          </div>

          {cat?.food && (
            <>
              <div className="grid sm:grid-cols-2 gap-4">
                <Field label="Cooked at (today)" error={errors.cookedAt}>
                  <input className="input" type="datetime-local" value={form.cookedAt} onChange={(e) => setCooked(e.target.value)} />
                </Field>
                <Field label="Safe until" error={errors.safeUntil}>
                  <input className="input" type="datetime-local" value={form.safeUntil} onChange={(e) => set({ safeUntil: e.target.value, safeTouched: true })} />
                  {!form.safeTouched && <span className="text-[11px] text-pop/80 mt-1 block">Suggested: cooked time + 3 hours</span>}
                </Field>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <div className="label">Diet (required)</div>
                  <div className="flex gap-2">
                    <Chip active={form.diet === 'veg'} onClick={() => set({ diet: 'veg' })}>Veg</Chip>
                    <Chip active={form.diet === 'nonveg'} tone="coral" onClick={() => set({ diet: 'nonveg' })}>Non-veg</Chip>
                  </div>
                  {errors.diet && <div className="text-coral text-xs mt-1">{errors.diet}</div>}
                </div>
                <div>
                  <div className="label">Allergens</div>
                  <div className="flex flex-wrap gap-1.5">
                    {ALLERGENS.map((a) => <Chip key={a} active={form.allergens.includes(a)} tone="coral" onClick={() => toggleAllergen(a)}>{a}</Chip>)}
                  </div>
                </div>
              </div>

              <div>
                <div className="label">Packaging checklist</div>
                <div className="grid sm:grid-cols-3 gap-2">
                  {['sealed', 'labelled', 'covered'].map((k) => (
                    <label key={k} className={cx('flex items-center gap-2 px-3 py-2 rounded-xl border text-sm cursor-pointer transition-colors', form.checklist[k] ? 'border-pop bg-pop/10 text-bone' : 'border-bone/12 text-bone-muted')}>
                      <input type="checkbox" className="accent-[#C8FF2E]" checked={form.checklist[k]} onChange={(e) => set({ checklist: { ...form.checklist, [k]: e.target.checked } })} />
                      <span className="capitalize">{k}</span>
                    </label>
                  ))}
                </div>
                {errors.checklist && <div className="text-coral text-xs mt-1">{errors.checklist}</div>}
              </div>
            </>
          )}

          {!cat?.food && (
            <Field label="Safe until" error={errors.safeUntil}>
              <input className="input" type="datetime-local" value={form.safeUntil} onChange={(e) => set({ safeUntil: e.target.value, safeTouched: true })} />
            </Field>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Pickup address">
              <input className="input" value={form.address} onChange={(e) => set({ address: e.target.value })} />
            </Field>
            <Field label="Notes for collector">
              <input className="input" value={form.notes} onChange={(e) => set({ notes: e.target.value })} placeholder="Back door, ask for the manager" />
            </Field>
          </div>

          <PhotoInput label="Photo (optional now, required at pickup)" value={form.photo} onChange={(photo) => set({ photo })} />
        </Card>
      </div>

      <div className="space-y-4 lg:sticky lg:top-24 self-start">
        <Card className="p-5">
          <div className="label">Ready to post</div>
          <div className="h-2 rounded-full bg-bone/10 overflow-hidden">
            <motion.div className="h-full bg-pop" animate={{ width: `${filled}%` }} />
          </div>
          <div className="text-xs text-bone-dim mt-2">{filled}% of key fields done</div>
          <Magnetic type="submit" className="w-full mt-4 py-3">Post surplus</Magnetic>
        </Card>
        <Card className="p-5">
          <div className="label">Save as template</div>
          <input className="input" value={tplName} onChange={(e) => setTplName(e.target.value)} placeholder={form.description || 'Template name'} />
          <Magnetic variant="ghost" onClick={saveTemplate} className="w-full mt-3">Save template</Magnetic>
        </Card>
      </div>
    </form>
  );
}

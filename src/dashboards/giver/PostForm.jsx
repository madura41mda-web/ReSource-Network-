import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { CATEGORIES, validateListing } from '../../store/engine';
import { Card, Field, Magnetic, PhotoInput, SectionTitle, cx } from '../../ui';
import { Chip, useLocal } from './helpers';

const QUICK = {
  cooked: ['Veg biryani', 'Dinner buffet leftovers', 'Lunch thali', 'Dal and rice', 'Chapati and sabzi'],
  packaged: ['Sandwiches', 'Packed meal boxes', 'Biscuits and snacks', 'Bread loaves', 'Juice cartons'],
};
const ALLERGENS = ['nuts', 'dairy', 'gluten', 'soy', 'egg'];
const MEAL_TYPES = ['Dinner', 'Lunch'];
const POST_CATEGORIES = Object.entries(CATEGORIES).filter(([, category]) => category.food);

const blankDish = () => ({
  category: 'cooked',
  description: '',
  quantity: '',
  diet: 'veg',
  allergens: [],
  notes: '',
  photo: null,
  mealType: new Date().getHours() >= 16 ? 'Dinner' : 'Lunch',
  checklist: { sealed: false, labelled: false, covered: false },
});

export default function PostForm({ giver, actions, prefill, clearPrefill, onPosted }) {
  const [dishes, setDishes] = useState(() => [{ ...blankDish(), ...(prefill || {}) }]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [pickupAddress, setPickupAddress] = useState(() => prefill?.address || giver.address || '');
  const [errors, setErrors] = useState([{}]);
  const [templates, setTemplates] = useLocal(`rs_templates_${giver.id}`, [
    { name: 'Dinner buffet leftovers', category: 'cooked', description: 'Dinner buffet leftovers', quantity: 40, diet: 'veg', mealType: 'Dinner' },
  ]);
  const [tplName, setTplName] = useState('');
  const form = dishes[activeIndex] || dishes[0];
  const cat = CATEGORIES[form.category];
  const activeErrors = errors[activeIndex] || {};

  const set = (patch) => setDishes((items) => items.map((item, index) => index === activeIndex ? { ...item, ...patch } : item));

  const unit = cat?.unit || 'units';
  const filled = useMemo(() => {
    const checks = [form.description, form.quantity, form.checklist.sealed && form.checklist.labelled && form.checklist.covered];
    return Math.round((checks.filter(Boolean).length / checks.length) * 100);
  }, [form]);

  const addDish = () => {
    const nextIndex = dishes.length;
    setDishes((items) => [...items, blankDish()]);
    setErrors((items) => [...items, {}]);
    setActiveIndex(nextIndex);
    actions.say(`Dish ${nextIndex + 1} added to this batch.`);
  };

  const removeDish = (index) => {
    if (dishes.length === 1) return;
    setDishes((items) => items.filter((_, itemIndex) => itemIndex !== index));
    setErrors((items) => items.filter((_, itemIndex) => itemIndex !== index));
    setActiveIndex((current) => Math.min(current > index ? current - 1 : current, dishes.length - 2));
  };

  const submit = (e) => {
    e.preventDefault();
    const now = Date.now();
    const payloads = dishes.map((dish) => {
      const dishCategory = CATEGORIES[dish.category];
      return {
        ...dish,
        address: pickupAddress,
        safeUntil: now + 3 * 3600000,
        cookedAt: dishCategory?.food ? now : null,
        unit: dishCategory?.unit || 'units',
      };
    });
    const validation = payloads.map((payload) => validateListing(payload, now));
    const firstInvalid = validation.findIndex((item) => Object.keys(item).length > 0);
    setErrors(validation);
    if (firstInvalid >= 0) {
      setActiveIndex(firstInvalid);
      actions.say(`Fix the highlighted fields on Dish ${firstInvalid + 1}.`, 'warn');
      return;
    }

    const results = payloads.map((payload) => actions.postListing(giver.id, payload));
    const failed = results.findIndex((result) => !result.ok);
    if (failed >= 0) {
      setErrors((items) => items.map((item, index) => index === failed ? results[failed].errors : item));
      setActiveIndex(failed);
      actions.say('Fix the highlighted fields.', 'warn');
      return;
    }
    const count = dishes.length;
    setErrors([{}]);
    actions.say(count === 1 ? 'Posted. Matching a receiver now.' : `${count} dishes posted. Matching receivers now.`);
    clearPrefill?.();
    setDishes([blankDish()]);
    setActiveIndex(0);
    setPickupAddress(giver.address || '');
    onPosted?.(results.map((result) => result.id));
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
    set({ ...blankDish(), ...rest, allergens: rest.allergens || [], checklist: { ...blankDish().checklist, ...(rest.checklist || {}) } });
  };

  const toggleAllergen = (a) => set({ allergens: form.allergens.includes(a) ? form.allergens.filter((x) => x !== a) : [...form.allergens, a] });

  return (
    <form onSubmit={submit} className="grid lg:grid-cols-[1fr_320px] gap-5">
      <div className="space-y-5">
        <SectionTitle right={<span className="text-xs text-bone-dim">{dishes.length} dish{dishes.length === 1 ? '' : 'es'} in this batch</span>}>Post surplus</SectionTitle>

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
          <div className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <div className="label mb-0">Dish details</div>
                <div className="text-xs text-bone-dim mt-1">Each dish is matched and tracked separately.</div>
              </div>
              <button type="button" onClick={addDish} className="btn-ghost px-3 py-2 text-xs font-semibold hover:border-pop hover:text-pop transition-colors">
                + Add another dish
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Dishes in this batch">
              {dishes.map((item, index) => {
                const hasError = Object.keys(errors[index] || {}).length > 0;
                return (
                  <div key={`dish-tab-${index}`} className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      role="tab"
                      aria-selected={activeIndex === index}
                      onClick={() => setActiveIndex(index)}
                      className={cx(
                        'rounded-full border px-3 py-1.5 text-xs transition-colors max-w-[190px] truncate',
                        activeIndex === index ? 'border-pop bg-pop/10 text-pop' : 'border-bone/15 text-bone-muted hover:border-bone/30 hover:text-bone',
                        hasError && 'border-coral/70 text-coral'
                      )}
                    >
                      Dish {index + 1}{item.description ? ` · ${item.description}` : ''}
                    </button>
                    {dishes.length > 1 && (
                      <button type="button" aria-label={`Remove Dish ${index + 1}`} onClick={() => removeDish(index)} className="text-bone-dim hover:text-coral text-sm leading-none" title={`Remove Dish ${index + 1}`}>×</button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <div className="label">Category</div>
            <div className="flex flex-wrap gap-2">
              {POST_CATEGORIES.map(([k, c]) => (
                <Chip key={k} active={form.category === k} onClick={() => set({ category: k })}>{c.label}</Chip>
              ))}
            </div>
            {activeErrors.category && <div className="text-coral text-xs mt-1">{activeErrors.category}</div>}
          </div>

          <Field label={`Dish ${activeIndex + 1} description`} error={activeErrors.description}>
            <input className="input" value={form.description} onChange={(e) => set({ description: e.target.value })} placeholder="e.g. Veg biryani with raita" />
            <div className="flex flex-wrap gap-1.5 mt-2">
              {(QUICK[form.category] || []).map((q) => <Chip key={q} onClick={() => set({ description: q })}>{q}</Chip>)}
            </div>
          </Field>

          <div className="grid sm:grid-cols-2 gap-4">
            <Field label={`Quantity (${unit})`} error={activeErrors.quantity}>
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
                <div>
                  <div className="label">Diet (required)</div>
                  <div className="flex gap-2">
                    <Chip active={form.diet === 'veg'} onClick={() => set({ diet: 'veg' })}>Veg</Chip>
                    <Chip active={form.diet === 'nonveg'} tone="coral" onClick={() => set({ diet: 'nonveg' })}>Non-veg</Chip>
                  </div>
                  {activeErrors.diet && <div className="text-coral text-xs mt-1">{activeErrors.diet}</div>}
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
                {activeErrors.checklist && <div className="text-coral text-xs mt-1">{activeErrors.checklist}</div>}
              </div>
            </>
          )}

          <Field label="Notes for collector">
            <input className="input" value={form.notes} onChange={(e) => set({ notes: e.target.value })} placeholder="Back door, ask for the manager" />
          </Field>

          <PhotoInput label="Photo (optional now, required at pickup)" value={form.photo} onChange={(photo) => set({ photo })} />
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between gap-3 mb-3">
            <div>
              <div className="label mb-0">Batch pickup details</div>
              <div className="text-xs text-bone-dim mt-1">Shared by every dish in this batch.</div>
            </div>
            <span className="text-xs text-pop">One address</span>
          </div>
          <Field label="Pickup address">
            <input className="input" value={pickupAddress} onChange={(e) => setPickupAddress(e.target.value)} />
          </Field>
        </Card>
      </div>

      <div className="space-y-4 lg:sticky lg:top-24 self-start">
        <Card className="p-5">
          <div className="label">Ready to post</div>
          <div className="h-2 rounded-full bg-bone/10 overflow-hidden">
            <motion.div className="h-full bg-pop" animate={{ width: `${filled}%` }} />
          </div>
          <div className="text-xs text-bone-dim mt-2">Dish {activeIndex + 1}: {filled}% of key fields done</div>
          <div className="text-xs text-bone-dim mt-1">{dishes.length === 1 ? 'One listing will be created.' : `${dishes.length} listings will be created together.`}</div>
          <Magnetic type="submit" className="w-full mt-4 py-3">{dishes.length === 1 ? 'Post surplus' : `Post ${dishes.length} dishes`}</Magnetic>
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

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { MapPin } from 'lucide-react';
import { Card, Field, Magnetic } from '../../ui';

const TYPES = ['Shelter', 'Orphanage', 'Donation centre', 'NGO'];
const STORAGE = ['Dry', 'Cold', 'Dry + cold'];

// Used for onboarding an unverified organisation and as the profile editor for verified ones.
export default function Onboarding({ org, onSave, submitLabel = 'Save profile' }) {
  const [f, setF] = useState(() => ({
    name: org.name, type: org.type, address: org.address, contact: org.contact, phone: org.phone || '',
    registration: org.registration === 'Pending review' ? '' : org.registration,
    dailyIntake: org.dailyIntake, peopleCapacity: org.peopleCapacity, storage: org.storage,
  }));
  const [errors, setErrors] = useState({});
  const up = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));

  const submit = () => {
    const er = {};
    if (!f.name.trim()) er.name = 'Required.';
    if (!f.address.trim()) er.address = 'Required.';
    if (!f.contact.trim()) er.contact = 'Required.';
    if (!f.registration.trim()) er.registration = 'Registration number is required.';
    if (!(Number(f.dailyIntake) > 0)) er.dailyIntake = 'Enter a daily intake limit.';
    if (!(Number(f.peopleCapacity) > 0)) er.peopleCapacity = 'Enter people served capacity.';
    setErrors(er);
    if (Object.keys(er).length) return;
    onSave({ ...f, dailyIntake: Number(f.dailyIntake), peopleCapacity: Number(f.peopleCapacity), submitted: true });
  };

  return (
    <Card className="p-6">
      <div className="grid md:grid-cols-2 gap-4">
        <Field label="Organisation name" error={errors.name}><input className="input" value={f.name} onChange={up('name')} /></Field>
        <Field label="Type"><select className="input" value={f.type} onChange={up('type')}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></Field>
        <Field label="Address" error={errors.address}><input className="input" value={f.address} onChange={up('address')} /></Field>
        <Field label="Contact person" error={errors.contact}><input className="input" value={f.contact} onChange={up('contact')} /></Field>
        <Field label="Phone"><input className="input" value={f.phone} onChange={up('phone')} /></Field>
        <Field label="Registration number" error={errors.registration}><input className="input" placeholder="e.g. KA/NGO/2020/0001" value={f.registration} onChange={up('registration')} /></Field>
        <Field label="Daily intake limit (items)" error={errors.dailyIntake}><input type="number" min="1" className="input" value={f.dailyIntake} onChange={up('dailyIntake')} /></Field>
        <Field label="People served capacity" error={errors.peopleCapacity}><input type="number" min="1" className="input" value={f.peopleCapacity} onChange={up('peopleCapacity')} /></Field>
        <Field label="Storage"><select className="input" value={f.storage} onChange={up('storage')}>{STORAGE.map((t) => <option key={t}>{t}</option>)}</select></Field>
        <div className="flex items-end">
          <a href={`https://www.google.com/maps?q=${org.lat},${org.lng}`} target="_blank" rel="noreferrer" className="flex items-center gap-3 text-sm text-sky hover:text-sky-soft">
            <motion.span animate={{ y: [0, -4, 0] }} transition={{ repeat: Infinity, duration: 1.6 }}><MapPin size={22} /></motion.span>
            Address on map ({org.lat.toFixed(3)}, {org.lng.toFixed(3)})
          </a>
        </div>
      </div>
      <div className="mt-5"><Magnetic onClick={submit}>{submitLabel}</Magnetic></div>
    </Card>
  );
}

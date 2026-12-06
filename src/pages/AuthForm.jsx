import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { useAuth, DEMO_LOGINS } from '../auth/AuthContext';
import { useStore } from '../store/store';
import { listSignupOrgs } from '../lib/cloudBackend';
import { Field, Magnetic, cx } from '../ui';

const AREAS = {
  Indiranagar: [12.9784, 77.6408], Koramangala: [12.9352, 77.6245], 'HSR Layout': [12.9116, 77.6474], Jayanagar: [12.925, 77.5938],
  Whitefield: [12.9698, 77.75], 'JP Nagar': [12.9063, 77.5857], Peenya: [13.0285, 77.5197], Yelahanka: [13.1007, 77.5963], Other: [12.9716, 77.5946],
};
const CATS = [['cooked', 'Cooked food'], ['packaged', 'Packaged food']];
const ALLERGENS = ['nuts', 'dairy', 'gluten', 'egg', 'soy'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const CFG = {
  giver: {
    title: 'Giver', blurb: 'Restaurants and caterers that have surplus to give.', dest: '/giver',
    types: ['Restaurant', 'Caterer', 'Other'], other: { to: '/login/org', text: 'Are you an organisation? Log in here' },
    required: { name: 'Business name', phone: 'Contact phone', address: 'Address' },
  },
  org: {
    title: 'Organisation', blurb: 'Shelters, orphanages and donation centres that receive surplus.', dest: '/org',
    types: ['Shelter', 'Orphanage', 'Donation centre', 'Other'], other: { to: '/login/giver', text: 'Are you a giver? Log in here' },
    required: { name: 'Organisation name', contact: 'Contact person', phone: 'Phone', address: 'Address' },
  },
  collector: {
    title: 'Collector', blurb: 'Drivers and volunteers who pick up surplus and deliver it.', dest: '/collector',
    types: ['Bike', 'Scooter', 'Auto', 'Car', 'Van'], other: { to: '/login/giver', text: 'Are you a giver? Log in here' },
    required: { name: 'Full name', phone: 'Phone', plate: 'Plate number', orgId: 'Organisation' },
  },
};

export default function AuthForm({ role }) {
  const cfg = CFG[role];
  const nav = useNavigate();
  const { signIn, signUp, emailTaken, resendConfirmation, authError, cloudEnabled } = useAuth();
  const { state, actions } = useStore();
  const [orgOptions, setOrgOptions] = useState([]);
  const [mode, setMode] = useState('in');
  const [f, setF] = useState({ type: cfg.types[0], area: 'Indiranagar', categories: ['cooked'], avoidAllergens: [], vegOnly: false, dailyIntake: 100, peopleCapacity: 50, storage: 'Dry', email: '', password: '', confirm: '' });
  const [err, setErr] = useState({});
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  const [resent, setResent] = useState(false);
  const [geo, setGeo] = useState(null);
  const clean = { phone: (v) => v.replace(/\D/g, '').slice(0, 10), plate: (v) => v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10) };
  const set = (k) => (e) => { const v = clean[k] ? clean[k](e.target.value) : e.target.value; setF((x) => ({ ...x, [k]: v })); };
  const toggle = (k, v) => setF((x) => ({ ...x, [k]: x[k].includes(v) ? x[k].filter((i) => i !== v) : [...x[k], v] }));
  const demo = DEMO_LOGINS[role];

  // Collectors ask to join one organisation; that organisation confirms them.
  useEffect(() => {
    if (role !== 'collector' || mode !== 'up') return;
    if (!cloudEnabled) { setOrgOptions(state.orgs.map((o) => ({ id: o.id, name: o.name, area: o.area }))); return; }
    listSignupOrgs().then(setOrgOptions).catch(() => setOrgOptions([]));
  }, [role, mode, cloudEnabled, state.orgs]);

  const locate = () => {
    if (!navigator.geolocation) return setGeo('Location not available.');
    navigator.geolocation.getCurrentPosition(
      (p) => setGeo({ lat: +p.coords.latitude.toFixed(5), lng: +p.coords.longitude.toFixed(5) }),
      () => setGeo('Could not get location. The area default will be used.'),
      { timeout: 8000 }
    );
  };

  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    if (!EMAIL_RE.test(f.email.trim())) er.email = 'Enter a valid email.';
    if (mode === 'in') { if (!f.password) er.password = 'Enter your password.'; }
    else {
      if ((f.password || '').length < 8) er.password = 'At least 8 characters.';
      if (f.confirm !== f.password) er.confirm = 'Passwords do not match.';
      Object.entries(cfg.required).forEach(([k, label]) => { if (!String(f[k] || '').trim()) er[k] = `${label} is required.`; });
      if (f.phone && !/^\d{10}$/.test(f.phone)) er.phone = 'Enter a 10-digit phone number.';
      if (role === 'collector' && f.plate && !/^[A-Z0-9]{10}$/.test(f.plate)) er.plate = 'Plate number must be 10 letters and digits, e.g. KA01AB1234.';
      if (!er.name && f.name.trim().length < 2) er.name = 'Enter at least 2 characters.';
      if (role === 'org') {
        if (!f.categories.length) er.categories = 'Pick at least one category.';
        if (!(Number(f.dailyIntake) > 0)) er.dailyIntake = 'Enter a number above zero.';
        if (!(Number(f.peopleCapacity) > 0)) er.peopleCapacity = 'Enter a number above zero.';
      }
    }
    setErr(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    try {
      if (mode === 'in') await signIn(role, { email: f.email, password: f.password });
      else {
        if (await emailTaken(role, f.email)) { setErr({ email: 'An account with this email already exists.' }); return; }
        const [lat, lng] = typeof geo === 'object' && geo ? [geo.lat, geo.lng] : AREAS[f.area];
        const data = { ...f, name: f.name.trim(), lat, lng, ...(role === 'collector' ? { vehicle: f.type } : {}) };
        const register = { giver: actions.registerGiver, org: actions.registerOrg, collector: actions.registerCollector }[role];
        const id = cloudEnabled ? undefined : register(data);
        const created = await signUp(role, { ...data, email: f.email, password: f.password, id });
        if (created?.pendingConfirmation) {
          if (role === 'collector') { setErr({ form: 'Request sent. Confirm your email, then sign in. Your organisation must also approve you.' }); setMode('in'); return; }
          setErr({ form: 'Account created. Check your email to confirm it, then sign in.' });
          setMode('in');
          return;
        }
      }
      nav(cfg.dest, { replace: true });
    } catch (ex) {
      const message = ex.message || 'Something went wrong.';
      setErr({ form: message, resend: /email not confirmed|confirm your email/i.test(message), ...(/password/i.test(message) ? { password: message } : {}) });
    } finally { setBusy(false); }
  };

  const txt = (k, label, props = {}) => (
    <Field label={label} error={err[k]}><input className="input" value={f[k] || ''} onChange={set(k)} {...props} /></Field>
  );
  const sel = (k, label, opts) => (
    <Field label={label}><select className="input" value={f[k]} onChange={set(k)}>{opts.map((o) => <option key={o}>{o}</option>)}</select></Field>
  );

  return (
    <div className="max-w-2xl mx-auto px-4 pt-28 pb-16">
      <motion.form onSubmit={submit} noValidate initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="card p-6 sm:p-8 space-y-5">
        <div>
          <div className="label">{cfg.title} access</div>
          <h1 className="font-display text-3xl">{mode === 'in' ? `${cfg.title} log in` : `Create ${cfg.title.toLowerCase()} account`}</h1>
          <p className="text-sm text-bone-muted mt-1">{cfg.blurb}</p>
        </div>
        <div className="flex gap-1 p-1 rounded-full bg-ink-700/70 w-fit" role="tablist">
          {[['in', 'Sign in'], ['up', 'Create account']].map(([k, l]) => (
            <button key={k} type="button" role="tab" aria-selected={mode === k} onClick={() => { setMode(k); setErr({}); }}
              className={cx('px-4 py-1.5 rounded-full text-sm', mode === k ? 'bg-pop text-ink font-semibold' : 'text-bone-muted')}>{l}</button>
          ))}
        </div>

        {mode === 'up' && (
          <div className="grid sm:grid-cols-2 gap-4">
            {txt('name', cfg.required.name, { name: 'name', autoComplete: 'organization' })}
            {sel('type', role === 'collector' ? 'Vehicle' : 'Type', cfg.types)}
            {role === 'org' && txt('contact', 'Contact person')}
            {txt('phone', role === 'giver' ? 'Contact phone' : 'Phone', { type: 'tel', inputMode: 'numeric', maxLength: 10, placeholder: '10-digit number' })}
            {role === 'collector' && txt('plate', 'Plate number', { maxLength: 10, placeholder: 'KA01AB1234', autoCapitalize: 'characters' })}
            {role === 'collector' && (
              <div className="sm:col-span-2">
                <Field label="Organisation you collect for" error={err.orgId}>
                  <select className="input" value={f.orgId || ''} onChange={set('orgId')}>
                    <option value="">Choose an organisation</option>
                    {orgOptions.map((o) => <option key={o.id} value={o.id}>{o.name}{o.area ? ` · ${o.area}` : ''}</option>)}
                  </select>
                </Field>
                <p className="text-xs text-bone-dim mt-1">The organisation must confirm you before you can take pickups.</p>
              </div>
            )}
          </div>
        )}
        <div className="grid sm:grid-cols-2 gap-4">
          {txt('email', 'Email', { type: 'email', name: 'email', autoComplete: 'email' })}
          {txt('password', 'Password', { type: 'password', name: 'password', autoComplete: mode === 'in' ? 'current-password' : 'new-password' })}
          {mode === 'up' && txt('confirm', 'Confirm password', { type: 'password', name: 'confirm', autoComplete: 'new-password' })}
        </div>

        {mode === 'up' && (
          <>
            <div className="grid sm:grid-cols-2 gap-4">
              {role !== 'collector' && <div className="sm:col-span-2">{txt('address', 'Address')}</div>}
              {sel('area', 'Area', Object.keys(AREAS))}
            </div>
            <div className="flex items-center gap-3 text-sm">
              <button type="button" className="btn-ghost px-4 py-2 rounded-full" onClick={locate}>Use my location</button>
              <span className="text-bone-dim">{typeof geo === 'object' && geo ? `Saved ${geo.lat}, ${geo.lng}` : typeof geo === 'string' ? geo : 'Optional. Otherwise the area centre is used.'}</span>
            </div>
            {role === 'org' && (
              <div className="space-y-4">
                <div>
                  <span className="label">Accepted categories</span>
                  <div className="flex gap-2 flex-wrap">{CATS.map(([k, l]) => (
                    <button key={k} type="button" onClick={() => toggle('categories', k)} className={cx('px-3 py-1.5 rounded-full text-sm border', f.categories.includes(k) ? 'bg-pop text-ink border-pop' : 'border-bone/15 text-bone-muted')}>{l}</button>
                  ))}</div>
                  {err.categories && <span className="text-coral text-xs">{err.categories}</span>}
                </div>
                <div>
                  <span className="label">Allergens to avoid</span>
                  <div className="flex gap-2 flex-wrap">{ALLERGENS.map((a) => (
                    <button key={a} type="button" onClick={() => toggle('avoidAllergens', a)} className={cx('px-3 py-1.5 rounded-full text-sm border', f.avoidAllergens.includes(a) ? 'bg-coral text-ink border-coral' : 'border-bone/15 text-bone-muted')}>{a}</button>
                  ))}</div>
                </div>
                <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.vegOnly} onChange={(e) => setF((x) => ({ ...x, vegOnly: e.target.checked }))} /> Vegetarian food only</label>
                <div className="grid sm:grid-cols-3 gap-4">
                  {txt('dailyIntake', 'Daily intake (meals)', { type: 'number', min: 1 })}
                  {txt('peopleCapacity', 'People capacity', { type: 'number', min: 1 })}
                  {sel('storage', 'Storage', ['Dry', 'Dry + cold', 'Cold'])}
                </div>
              </div>
            )}
            <p className="text-xs text-bone-dim">Accounts are active immediately after email confirmation.</p>
          </>
        )}

        {(authError || err.form) && <div role="alert" className="text-sm text-coral bg-coral/10 rounded-xl px-3 py-2">{authError || err.form}</div>}
        {(authError || err.resend) && mode === 'in' && (
          <div className="space-y-2">
            <button
              type="button"
              disabled={resending || !EMAIL_RE.test(f.email.trim())}
              onClick={async () => {
                setResending(true);
                setResent(false);
                try {
                  await resendConfirmation(role, f.email);
                  setResent(true);
                } catch (ex) {
                  setErr((current) => ({ ...current, form: ex.message || 'Could not resend the confirmation email.' }));
                } finally {
                  setResending(false);
                }
              }}
              className="text-sm text-pop hover:underline disabled:opacity-40"
            >
              {resending ? 'Sending confirmation email…' : 'Resend confirmation email'}
            </button>
            {resent && <div className="text-xs text-pop">A fresh confirmation link was sent. Use the newest email.</div>}
          </div>
        )}
        <Magnetic type="submit" disabled={busy} className="w-full justify-center py-3.5">{busy ? 'Please wait' : mode === 'in' ? 'Sign in' : 'Create account'}</Magnetic>

        {mode === 'in' && (
          <button type="button" onClick={() => setF((x) => ({ ...x, email: demo.email, password: demo.password }))} className="text-xs text-bone-dim hover:text-pop block">
            Demo login: {demo.email} / {demo.password} (click to fill)
          </button>
        )}
        <div className="text-sm"><Link to={cfg.other.to} className="text-pop hover:underline">{cfg.other.text}</Link></div>
      </motion.form>
    </div>
  );
}

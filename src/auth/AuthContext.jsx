import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

// DEMO-GRADE AUTH. Accounts and password hashes live in the browser's localStorage.
// Replace the `adapter` below with Supabase auth (supabase.auth.signUp / signInWithPassword / signOut)
// once the backend exists. Nothing outside `adapter` touches storage or hashing.
const ACCOUNTS_KEY = 'resource_accounts_v1';
const SESSION_KEY = 'resource_session_v1';

const readJson = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const writeJson = (k, v) => localStorage.setItem(k, JSON.stringify(v));

async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
const randomSalt = () => [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');

// Demo accounts for the seeded entities. Password for all: demo1234
const DEMO = [
  { role: 'giver', id: 'g1', email: 'spice@demo.in' },
  { role: 'giver', id: 'g2', email: 'royal@demo.in' },
  { role: 'giver', id: 'g3', email: 'threadworks@demo.in' },
  { role: 'org', id: 'o1', email: 'asha@demo.in' },
  { role: 'org', id: 'o2', email: 'hearts@demo.in' },
  { role: 'org', id: 'o3', email: 'annapurna@demo.in' },
];
export const DEMO_LOGINS = { giver: { email: 'spice@demo.in', password: 'demo1234' }, org: { email: 'asha@demo.in', password: 'demo1234' } };

async function ensureDemo() {
  const accounts = readJson(ACCOUNTS_KEY, []);
  let changed = false;
  for (const d of DEMO) {
    if (!accounts.find((a) => a.role === d.role && a.email === d.email)) {
      const salt = randomSalt();
      accounts.push({ ...d, salt, hash: await sha256(salt + 'demo1234') });
      changed = true;
    }
  }
  if (changed) writeJson(ACCOUNTS_KEY, accounts);
  return accounts;
}

const adapter = {
  // `data.id` is the store entity id created by registerGiver/registerOrg.
  async signUp(role, { email, password, id }) {
    const accounts = await ensureDemo();
    const e = email.trim().toLowerCase();
    if (accounts.find((a) => a.role === role && a.email === e)) throw new Error('An account with this email already exists.');
    const salt = randomSalt();
    accounts.push({ role, id, email: e, salt, hash: await sha256(salt + password) });
    writeJson(ACCOUNTS_KEY, accounts);
    const session = { role, id };
    writeJson(SESSION_KEY, session);
    return session;
  },
  async signIn(role, { email, password }) {
    const accounts = await ensureDemo();
    const e = email.trim().toLowerCase();
    const acc = accounts.find((a) => a.role === role && a.email === e);
    if (!acc) throw new Error('No account found with this email.');
    if ((await sha256(acc.salt + password)) !== acc.hash) throw new Error('Wrong password.');
    const session = { role, id: acc.id };
    writeJson(SESSION_KEY, session);
    return session;
  },
  async signOut() { localStorage.removeItem(SESSION_KEY); },
  async hasEmail(role, email) {
    const accounts = await ensureDemo();
    return !!accounts.find((a) => a.role === role && a.email === email.trim().toLowerCase());
  },
};

const Ctx = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => readJson(SESSION_KEY, null));
  const signIn = useCallback(async (role, creds) => { const s = await adapter.signIn(role, creds); setSession(s); return s; }, []);
  const signUp = useCallback(async (role, data) => { const s = await adapter.signUp(role, data); setSession(s); return s; }, []);
  const signOut = useCallback(async () => { await adapter.signOut(); setSession(null); }, []);
  const emailTaken = useCallback((role, email) => adapter.hasEmail(role, email), []);
  const value = useMemo(() => ({ session, signIn, signUp, signOut, emailTaken }), [session, signIn, signUp, signOut, emailTaken]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth outside AuthProvider');
  return v;
}

export const isEmbed = () => new URLSearchParams(window.location.search).get('embed') === '1';

// Entity id of the signed-in user for this role, or null (always null inside /demo iframes).
export function useSessionActor(role) {
  const { session } = useAuth();
  if (isEmbed()) return null;
  return session && session.role === role ? session.id : null;
}

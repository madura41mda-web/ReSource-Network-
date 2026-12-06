import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { resolveCloudIdentity } from '../lib/cloudBackend';
import { isCloudSession, supabase, supabaseConfigured } from '../lib/supabase';

// Local accounts remain available for the demo route and for offline development.
const ACCOUNTS_KEY = 'resource_accounts_v1';
const SESSION_KEY = 'resource_session_v1';

const readJson = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const writeJson = (k, v) => localStorage.setItem(k, JSON.stringify(v));
const readSession = () => { try { return JSON.parse(sessionStorage.getItem(SESSION_KEY)); } catch { return null; } };
const writeSession = (v) => sessionStorage.setItem(SESSION_KEY, JSON.stringify(v));

async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
const randomSalt = () => [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');

const DEMO = [
  { role: 'giver', id: 'g1', email: 'spice@demo.in' },
  { role: 'giver', id: 'g2', email: 'royal@demo.in' },
  { role: 'giver', id: 'g3', email: 'threadworks@demo.in' },
  { role: 'org', id: 'o1', email: 'asha@demo.in' },
  { role: 'org', id: 'o2', email: 'hearts@demo.in' },
  { role: 'org', id: 'o3', email: 'annapurna@demo.in' },
  { role: 'collector', id: 'c1', email: 'raghu@demo.in' },
];
export const DEMO_LOGINS = { giver: { email: 'spice@demo.in', password: 'demo1234' }, org: { email: 'asha@demo.in', password: 'demo1234' }, collector: { email: 'raghu@demo.in', password: 'demo1234' } };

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

const localAdapter = {
  async signUp(role, { email, password, id }) {
    const accounts = await ensureDemo();
    const e = email.trim().toLowerCase();
    if (accounts.find((a) => a.role === role && a.email === e)) throw new Error('An account with this email already exists.');
    const salt = randomSalt();
    accounts.push({ role, id, email: e, salt, hash: await sha256(salt + password) });
    writeJson(ACCOUNTS_KEY, accounts);
    const session = { role, id, provider: 'demo' };
    writeSession(session);
    return session;
  },
  async signIn(role, { email, password }) {
    const accounts = await ensureDemo();
    const e = email.trim().toLowerCase();
    const acc = accounts.find((a) => a.role === role && a.email === e);
    if (!acc) throw new Error('No account found with this email.');
    if ((await sha256(acc.salt + password)) !== acc.hash) throw new Error('Wrong password.');
    const session = { role, id: acc.id, provider: 'demo' };
    writeSession(session);
    return session;
  },
  async signOut() { sessionStorage.removeItem(SESSION_KEY); },
  async hasEmail(role, email) {
    const accounts = await ensureDemo();
    return !!accounts.find((a) => a.role === role && a.email === email.trim().toLowerCase());
  },
};

async function cloudSession(authSession, hintedRole) {
  const identity = await resolveCloudIdentity(authSession.user.id, hintedRole || authSession.user.user_metadata?.role);
  return { ...identity, provider: 'supabase', email: authSession.user.email };
}

const Ctx = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(readSession);
  const [authError, setAuthError] = useState(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    if (params.get('error_code') === 'otp_expired') {
      setAuthError('This confirmation link expired or was already used. Request a new confirmation email.');
      window.history.replaceState({}, document.title, `${window.location.pathname}${window.location.search}`);
    }
  }, []);

  useEffect(() => {
    if (!supabaseConfigured || !supabase) return undefined;
    let alive = true;
    const initialLocalSession = session;
    const hydrate = async (authSession) => {
      if (!authSession) {
        // A local demo session is intentionally independent of Supabase Auth.
        if (alive && initialLocalSession?.provider !== 'demo') setSession(null);
        return;
      }
      try {
        const next = await cloudSession(authSession);
        if (alive) setSession(next);
      } catch (error) {
        console.error('Could not load Supabase profile', error);
        if (alive) setSession(null);
      }
    };
    supabase.auth.getSession().then(({ data }) => hydrate(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, authSession) => {
      // Supabase holds an internal auth lock while notifying listeners. Defer
      // the profile query so it cannot deadlock that notification.
      window.setTimeout(() => hydrate(authSession), 0);
    });
    return () => { alive = false; listener.subscription.unsubscribe(); };
  }, []);

  const signIn = useCallback(async (role, creds) => {
    const email = creds.email.trim().toLowerCase();
    if (supabaseConfigured && supabase && !email.endsWith('@demo.in')) {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password: creds.password });
      if (error) throw new Error(error.message);
      const next = await cloudSession(data.session, role);
      if (next.role !== role) { await supabase.auth.signOut(); throw new Error(`This account is registered as a ${next.role}.`); }
      setSession(next);
      return next;
    }
    const next = await localAdapter.signIn(role, creds);
    setSession(next);
    return next;
  }, []);

  const signUp = useCallback(async (role, data) => {
    if (supabaseConfigured && supabase) {
      const metadata = Object.fromEntries(
        Object.entries(data).filter(([key]) => !['password', 'confirm', 'email', 'id'].includes(key)),
      );
      const { data: result, error } = await supabase.auth.signUp({
        email: data.email.trim().toLowerCase(),
        password: data.password,
        options: {
          data: { ...metadata, role },
          emailRedirectTo: `${window.location.origin}/login/${role}`,
        },
      });
      if (error) throw new Error(error.message);
      if (!result.session) return { pendingConfirmation: true, provider: 'supabase', role };
      const next = await cloudSession(result.session, role);
      setSession(next);
      return next;
    }
    const next = await localAdapter.signUp(role, data);
    setSession(next);
    return next;
  }, []);

  const resendConfirmation = useCallback(async (role, email) => {
    if (!supabaseConfigured || !supabase || email.trim().toLowerCase().endsWith('@demo.in')) {
      throw new Error('Demo accounts do not require email confirmation.');
    }
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: email.trim().toLowerCase(),
      options: { emailRedirectTo: `${window.location.origin}/login/${role}` },
    });
    if (error) throw new Error(error.message);
  }, []);

  const signOut = useCallback(async () => {
    if (isCloudSession(session)) await supabase.auth.signOut();
    else await localAdapter.signOut();
    setSession(null);
  }, [session]);

  const emailTaken = useCallback((role, email) => {
    if (supabaseConfigured && !email.trim().toLowerCase().endsWith('@demo.in')) return Promise.resolve(false);
    return localAdapter.hasEmail(role, email);
  }, []);

  const value = useMemo(() => ({ session, signIn, signUp, signOut, emailTaken, resendConfirmation, authError, cloudEnabled: supabaseConfigured }), [session, signIn, signUp, signOut, emailTaken, resendConfirmation, authError]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth outside AuthProvider');
  return v;
}

// Dashboard path for each signed-in role.
export const homeFor = (role) => (role === 'giver' ? '/giver' : role === 'collector' ? '/collector' : '/org');

export const isEmbed = () => new URLSearchParams(window.location.search).get('embed') === '1';

export function useSessionActor(role) {
  const { session } = useAuth();
  if (isEmbed()) return null;
  return session && session.role === role ? session.id : null;
}

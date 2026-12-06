import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth, isEmbed } from '../auth/AuthContext';
import {
  addCloudDemand,
  addCloudCollector,
  addCloudProof,
  addCloudUrgentRequest,
  createCloudListing,
  fetchCloudState,
  markCloudNotificationsRead,
  removeCloudDemand,
  respondToCloudOffer,
  retryCloudListing,
  reviewCloudCollector,
  cancelCloudListing,
  setCloudCollectorOnline,
  subscribeToCloud,
  updateCloudOrg,
  updateCloudTask,
  verifyCloudDelivery,
  verifyCloudPickup,
} from '../lib/cloudBackend';
import { isCloudSession } from '../lib/supabase';
import { buildSeed } from './seed';
import {
  CONFIG, CATEGORIES, computeCommission, etaMinutes, haversineKm, hashOtp, makeOtp,
  minutesBetween, quantityMismatch, rankCollectors, rankReceivers, validateListing,
} from './engine';

const KEY = 'resource_network_v2';
const CHANNEL = 'resource_network_sync';

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw);
      if (s.version === 1 && !s.cloudUserId) return s;
    }
  } catch { /* fall through to seed */ }
  return buildSeed();
}

const Ctx = createContext(null);

// Downscale a data-URL photo (max 640px, JPEG 0.6) to keep stored state small.
export function compressPhoto(dataUrl, max = 640) {
  return new Promise((resolve) => {
    if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image')) return resolve(dataUrl);
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      resolve(c.toDataURL('image/jpeg', 0.6));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

// ---------- pure helpers over a draft state (mutated in place on a deep clone) ----------
const nid = (s, p) => `${p}-${(s.seq++).toString(36).toUpperCase()}${Math.floor(Math.random() * 90 + 10)}`;

function emit(s, type, data = {}) {
  s.events.unshift({ id: nid(s, 'EV'), type, at: Date.now(), ...data });
  if (s.events.length > 120) s.events.length = 120;
}

function notify(s, userId, type, title, body, listingId) {
  s.notifications.unshift({ id: nid(s, 'N'), userId, type, title, body, listingId, at: Date.now(), read: false });
  if (s.notifications.length > 200) s.notifications.length = 200;
}

const byId = (arr, id) => arr.find((x) => x.id === id);

function openTasks(s) {
  return s.tasks.filter((t) => !t.deliveredAt && !t.cancelled);
}

function offerReceiver(s, listing) {
  const excluded = listing.excludedOrgs || [];
  const open = openTasks(s);
  const ranked = rankReceivers(listing, s.orgs, s.demands, open).filter((r) => !excluded.includes(r.org.id));
  if (!ranked.length) {
    listing.flag = 'NO_RECEIVER';
    listing.status = 'POSTED';
    emit(s, 'listing.escalated', { listingId: listing.id, reason: 'no receiver' });
    notify(s, listing.giverId, 'escalated', 'No receiving organisation found', 'Try again later or cancel this listing.', listing.id);
    return;
  }
  const top = ranked[0];
  listing.flag = null;
  listing.status = 'POSTED'; // stays POSTED until the organisation accepts
  listing.orgId = top.org.id;
  const offer = {
    id: nid(s, 'OF'), listingId: listing.id, kind: 'org', targetId: top.org.id, status: 'pending',
    createdAt: Date.now(), expiresAt: Date.now() + CONFIG.offerSeconds * 1000, km: top.km, demandScore: top.demandScore,
  };
  s.offers.unshift(offer);
  emit(s, 'offer.sent', { listingId: listing.id, to: top.org.id, kind: 'org' });
  notify(s, top.org.id, 'offer', 'New surplus offer', `${listing.quantity} ${listing.unit} of ${listing.description}`, listing.id);
  notify(s, listing.giverId, 'offered', 'Offer sent', `Waiting for ${top.org.name} (${top.km} km) to accept your surplus.`, listing.id);
  // auto-accept rule
  if (s.autoAccept[top.org.id] && top.demandScore > 0) {
    offer.autoAccepted = true;
    acceptOrgOffer(s, offer);
  }
}

function offerCollector(s, listing) {
  const org = byId(s.orgs, listing.orgId);
  const busy = openTasks(s).map((t) => t.collectorId);
  const attempts = listing.collectorAttempts || [];
  const ranked = rankCollectors(listing, s.collectors, org, busy, attempts);
  if (!ranked.length || attempts.length >= CONFIG.maxCollectorAttempts) {
    listing.flag = 'NO_COLLECTOR';
    listing.status = 'ESCALATED';
    emit(s, 'listing.escalated', { listingId: listing.id, reason: 'no collector' });
    notify(s, listing.giverId, 'escalated', 'No collector found', 'Nobody accepted in time. Try again or cancel.', listing.id);
    return;
  }
  const top = ranked[0];
  listing.flag = null;
  if (attempts.length > 0) listing.status = 'ESCALATED';
  const minutesLeft = minutesBetween(Date.now(), listing.safeUntil);
  const pay = computeCommission({ minutesLeft, km: top.kmToGiver + top.kmToOrg, verifiedMeals: listing.quantity, isFood: CATEGORIES[listing.category]?.food });
  s.offers.unshift({
    id: nid(s, 'OF'), listingId: listing.id, kind: 'collector', targetId: top.collector.id, status: 'pending',
    createdAt: Date.now(), expiresAt: Date.now() + CONFIG.offerSeconds * 1000,
    kmToGiver: top.kmToGiver, kmToOrg: top.kmToOrg, collectorPay: pay.collectorPay, orgId: org.id,
  });
  emit(s, 'offer.sent', { listingId: listing.id, to: top.collector.id, kind: 'collector' });
  notify(s, top.collector.id, 'offer', 'New pickup offer', `${listing.description} · pays ₹${pay.collectorPay}`, listing.id);
}

function acceptOrgOffer(s, offer) {
  const listing = byId(s.listings, offer.listingId);
  offer.status = 'accepted';
  listing.status = 'MATCHED';
  const orgName = byId(s.orgs, offer.targetId)?.name || 'The receiver';
  emit(s, 'listing.matched', { listingId: listing.id, orgId: offer.targetId });
  emit(s, 'offer.accepted', { listingId: listing.id, by: offer.targetId, kind: 'org' });
  notify(s, listing.giverId, 'matched', 'Receiver accepted', `${orgName} accepted. Finding a collector now.`, listing.id);
  offerCollector(s, listing);
}

function expireOffers(s, now) {
  let changed = false;
  for (const offer of s.offers) {
    if (offer.status !== 'pending' || offer.expiresAt > now) continue;
    changed = true;
    offer.status = 'expired';
    const listing = byId(s.listings, offer.listingId);
    if (!listing) continue;
    emit(s, 'offer.expired', { listingId: listing.id, to: offer.targetId, kind: offer.kind });
    if (offer.kind === 'org') {
      listing.excludedOrgs = [...(listing.excludedOrgs || []), offer.targetId];
      notify(s, listing.giverId, 'declined', 'Receiver did not respond', 'The offer timed out. Trying the next receiver.', listing.id);
      offerReceiver(s, listing);
    } else {
      listing.collectorAttempts = [...(listing.collectorAttempts || []), offer.targetId];
      offerCollector(s, listing);
    }
  }
  // expire listings past safe-until that were never picked up
  for (const l of s.listings) {
    if (['POSTED', 'MATCHED', 'ESCALATED', 'ACCEPTED'].includes(l.status) && l.safeUntil < now) {
      changed = true;
      l.status = 'EXPIRED';
      s.offers.filter((o) => o.listingId === l.id && o.status === 'pending').forEach((o) => { o.status = 'expired'; });
      const task = s.tasks.find((t) => t.listingId === l.id && !t.deliveredAt);
      if (task) task.cancelled = true;
      emit(s, 'listing.expired', { listingId: l.id });
      notify(s, l.giverId, 'expired', 'Listing expired', `${l.description} passed its safe-until time.`, l.id);
    }
  }
  return changed;
}

function dayStart() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return +d;
}

function finalizePayment(s, task, listing) {
  const verifiedMeals = task.deliveredQty;
  const minutesLeft = Math.max(0, minutesBetween(task.acceptedAt, listing.safeUntil));
  const km = task.km;
  const c = computeCommission({ minutesLeft, km, verifiedMeals, isFood: CATEGORIES[listing.category]?.food });
  const today = dayStart();
  const paidToday = (key, id, field) =>
    s.payouts.filter((p) => p[key] === id && p.at >= today && p.status === 'PAID').reduce((a, p) => a + p[field], 0);
  const capC = paidToday('collectorId', task.collectorId, 'collectorPay') + c.collectorPay > CONFIG.dailyPayoutCapCollector;
  const capG = paidToday('giverId', task.giverId, 'giverReward') + c.giverReward > CONFIG.dailyPayoutCapGiver;
  const held = capC || capG;
  listing.status = 'VERIFIED';
  emit(s, 'listing.verified', { listingId: listing.id });
  const payout = {
    id: nid(s, 'PAY'), taskId: task.id, collectorId: task.collectorId, giverId: task.giverId,
    collectorPay: c.collectorPay, giverReward: c.giverReward, platformFee: c.platformFee, sponsorCost: c.sponsorCost,
    urgency: c.urgency, meals: verifiedMeals, status: held ? 'HELD_CAP' : 'PAID', at: Date.now(),
  };
  s.payouts.unshift(payout);
  if (!held) {
    listing.status = 'PAID';
    s.sponsor.used += c.sponsorCost;
    emit(s, 'payout.released', { listingId: listing.id, payoutId: payout.id });
    notify(s, task.giverId, 'reward', 'Reward credited (simulated)', `₹${c.giverReward} for ${verifiedMeals} verified meals.`, listing.id);
    notify(s, task.collectorId, 'payout', 'Payout credited (simulated)', `₹${c.collectorPay} for delivery ${task.id}.`, listing.id);
  } else {
    notify(s, task.giverId, 'cap', 'Daily payout cap reached', 'This payout is held for admin review.', listing.id);
  }
  const org = byId(s.orgs, task.orgId);
  if (org) org.receivedToday = (org.receivedToday || 0) + verifiedMeals;
  const dem = s.demands.find((d) => d.orgId === task.orgId && d.category === listing.category && d.active);
  if (dem) dem.fulfilledToday = (dem.fulfilledToday || 0) + verifiedMeals;
  const col = byId(s.collectors, task.collectorId);
  if (col) col.completed += 1;
}

// ---------- provider ----------
export function StoreProvider({ children }) {
  const { session } = useAuth();
  const { pathname } = useLocation();
  // The /demo control room (and its embedded panels) always runs on local fake data.
  // Real data from Supabase only loads in the signed-in dashboards.
  const demoMode = isEmbed() || pathname.startsWith('/demo');
  const cloudMode = !demoMode && isCloudSession(session);
  const cloudModeRef = useRef(cloudMode);
  cloudModeRef.current = cloudMode;
  const [state, setState] = useState(load);
  const [now, setNow] = useState(Date.now());
  const [toast, setToast] = useState(null);
  const [cloudStatus, setCloudStatus] = useState('local');
  const chan = useRef(null);
  const stateRef = useRef(state);
  stateRef.current = state;
  const wasCloud = useRef(false);
  const cloudRefresh = useRef(null);

  const lastRev = useRef(state.rev || 0);
  const saveTimer = useRef(null);
  const fromRemote = useRef(false);

  // cross-tab live sync (BroadcastChannel only; rev ignores stale or echoed messages)
  useEffect(() => {
    try { chan.current = new BroadcastChannel(CHANNEL); } catch { chan.current = null; }
    const onMsg = (e) => {
      const d = e.data;
      if (d?.type !== 'state' || !d.state || cloudModeRef.current) return;
      if ((d.state.rev || 0) <= (stateRef.current.rev || 0)) return;
      fromRemote.current = true;
      stateRef.current = d.state;
      setState(d.state);
    };
    chan.current?.addEventListener('message', onMsg);
    const onStorage = (e) => {
      if (e.key !== KEY || !e.newValue || cloudModeRef.current) return;
      try {
        const st = JSON.parse(e.newValue);
        if (st.version !== 1 || (st.rev || 0) <= (stateRef.current.rev || 0)) return;
        fromRemote.current = true;
        stateRef.current = st;
        setState(st);
      } catch { /* ignore */ }
    };
    window.addEventListener('storage', onStorage);
    return () => { chan.current?.close(); window.removeEventListener('storage', onStorage); };
  }, []);

  // debounced persist + broadcast; flushed when the page is hidden or closed
  const flush = useCallback(() => {
    if (saveTimer.current) { clearTimeout(saveTimer.current); saveTimer.current = null; }
    if (cloudMode) return;
    const cur = stateRef.current;
    try { localStorage.setItem(KEY, JSON.stringify(cur)); } catch { /* quota */ }
    if (fromRemote.current) fromRemote.current = false;
    else if ((cur.rev || 0) !== lastRev.current) chan.current?.postMessage({ type: 'state', state: cur });
    lastRev.current = cur.rev || 0;
  }, [cloudMode]);

  useEffect(() => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(flush, 250);
  }, [state, flush, cloudMode]);

  useEffect(() => {
    const onHide = () => flush();
    window.addEventListener('pagehide', onHide);
    document.addEventListener('visibilitychange', onHide);
    return () => { window.removeEventListener('pagehide', onHide); document.removeEventListener('visibilitychange', onHide); };
  }, [flush]);

  // ticking clock: 1s while anything is time-sensitive, slow otherwise; paused in hidden tabs
  const live = useMemo(
    () => state.offers.some((o) => o.status === 'pending')
      || state.tasks.some((t) => !t.deliveredAt && !t.cancelled)
      || state.listings.some((l) => ['POSTED', 'MATCHED', 'ESCALATED', 'ACCEPTED'].includes(l.status)),
    [state],
  );
  useEffect(() => {
    const tick = () => {
      if (document.hidden) return;
      const t = Date.now();
      setNow(t);
      const cur = stateRef.current;
      const need = cur.offers.some((o) => o.status === 'pending' && o.expiresAt <= t)
        || cur.listings.some((l) => ['POSTED', 'MATCHED', 'ESCALATED', 'ACCEPTED'].includes(l.status) && l.safeUntil < t);
      // Cloud offers are authoritative in Supabase. Do not expire them only in
      // this browser, or a refresh can hide a still-pending offer locally.
      if (need && !cloudMode) mutate((s) => { expireOffers(s, t); });
    };
    const id = setInterval(tick, live ? 1000 : 30000);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', tick); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live, cloudMode]);

  const say = useCallback((message, tone = 'ok') => {
    const id = Date.now() + Math.random();
    setToast({ id, message, tone });
    setTimeout(() => setToast((p) => (p && p.id === id ? null : p)), 3400);
  }, []);

  // If a change arrives while a fetch is running, fetch once more afterwards so no update is lost.
  const cloudAgain = useRef(false);
  const refreshCloud = useCallback(async () => {
    if (!cloudMode || !session?.authUserId) return;
    if (cloudRefresh.current) { cloudAgain.current = true; return; }
    cloudRefresh.current = true;
    try {
      do {
        cloudAgain.current = false;
        const next = await fetchCloudState(session);
        stateRef.current = next;
        setState(next);
        setCloudStatus('connected');
      } while (cloudAgain.current);
    } finally {
      cloudRefresh.current = false;
    }
  }, [cloudMode, session]);

  useEffect(() => {
    if (!cloudMode) {
      setCloudStatus('local');
      if (wasCloud.current) {
        const fresh = load();
        stateRef.current = fresh;
        setState(fresh);
      }
      wasCloud.current = false;
      return undefined;
    }
    let alive = true;
    wasCloud.current = true;
    setCloudStatus('connecting');
    refreshCloud().catch((error) => {
      console.error('Could not connect to Supabase', error);
      if (alive) {
        setCloudStatus('error');
        say(`Cloud sync unavailable: ${error.message}`, 'warn');
      }
    });
    const pull = () => refreshCloud().catch((error) => console.error('Realtime refresh failed', error));
    const stop = subscribeToCloud(pull);
    // Safety net if realtime is not enabled for a table: poll every 4s while the tab is visible.
    const poll = setInterval(() => { if (!document.hidden) pull(); }, 4000);
    const onVisible = () => { if (!document.hidden) pull(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => { alive = false; stop?.(); clearInterval(poll); document.removeEventListener('visibilitychange', onVisible); };
  }, [cloudMode, refreshCloud, say]);

  // run a mutation on a deep clone; returns whatever fn returns
  const mutate = useCallback((fn) => {
    let result;
    setState((prev) => {
      const s = structuredClone(prev);
      result = fn(s);
      s.rev = Math.max((prev.rev || 0) + 1, Date.now());
      stateRef.current = s;
      return s;
    });
    return result;
  }, []);

  // Actions run against the latest ref state so they can return results synchronously.
  const run = useCallback((fn) => {
    const s = structuredClone(stateRef.current);
    const result = fn(s);
    s.rev = Math.max((stateRef.current.rev || 0) + 1, Date.now());
    stateRef.current = s;
    setState(s);
    return result;
  }, []);

  const cloudRun = useCallback((work) => {
    Promise.resolve()
      .then(work)
      .then((msg) => { if (typeof msg === 'string' && msg.startsWith('Accepted. No')) say(msg, 'warn'); return refreshCloud(); })
      .catch((error) => {
        console.error('Cloud mutation failed', error);
        say(error.message || 'Cloud update failed.', 'warn');
      });
  }, [refreshCloud, say]);

  const mapCloudOrgPatch = (patch) => ({
    ...(patch.dailyIntake == null ? {} : { daily_intake: Number(patch.dailyIntake) }),
    ...(patch.peopleCapacity == null ? {} : { people_capacity: Number(patch.peopleCapacity) }),
    ...(patch.storage == null ? {} : { storage: patch.storage }),
    ...(patch.categories == null ? {} : { categories: patch.categories }),
    ...(patch.vegOnly == null ? {} : { veg_only: !!patch.vegOnly }),
    ...(patch.avoidAllergens == null ? {} : { avoid_allergens: patch.avoidAllergens }),
    ...(patch.autoAccept == null ? {} : { auto_accept: !!patch.autoAccept }),
  });

  const actions = useMemo(() => ({
    say,

    postListing(giverId, form) {
      const errors = validateListing(form);
      if (Object.keys(errors).length) return { ok: false, errors };
      if (cloudMode) {
        cloudRun(() => createCloudListing(giverId, form));
        return { ok: true, id: 'cloud-pending' };
      }
      return run((s) => {
        const giver = byId(s.givers, giverId);
        const cat = CATEGORIES[form.category];
        const listing = {
          id: nid(s, 'L'), giverId, category: form.category, description: form.description.trim(),
          quantity: Number(form.quantity), unit: form.unit || cat.unit, diet: form.diet || 'veg',
          allergens: form.allergens || [], cookedAt: form.cookedAt ? +new Date(form.cookedAt) : null,
          safeUntil: +form.safeUntil, postedAt: Date.now(), mealType: form.mealType || null,
          pickup: { lat: giver.lat, lng: giver.lng, address: form.address || giver.address },
          notes: form.notes || '', photo: form.photo || null, status: 'POSTED', orgId: null, taskId: null,
          flag: null, excludedOrgs: [], collectorAttempts: [],
        };
        s.listings.unshift(listing);
        emit(s, 'listing.created', { listingId: listing.id });
        notify(s, giverId, 'posted', 'Surplus posted', `${listing.quantity} ${listing.unit} of ${listing.description}`, listing.id);
        offerReceiver(s, listing);
        return { ok: true, id: listing.id };
      });
    },

    retryListing(listingId) {
      if (cloudMode) { cloudRun(() => retryCloudListing(listingId)); return; }
      run((s) => {
        const l = byId(s.listings, listingId);
        if (!l) return;
        l.excludedOrgs = []; l.collectorAttempts = []; l.flag = null;
        if (l.orgId && s.offers.some((o) => o.listingId === l.id && o.kind === 'org' && o.status === 'accepted')) offerCollector(s, l);
        else offerReceiver(s, l);
      });
    },

    cancelListing(listingId) {
      if (cloudMode) { cloudRun(() => cancelCloudListing(listingId)); return; }
      run((s) => {
        const l = byId(s.listings, listingId);
        if (!l || ['PICKED_UP', 'DELIVERED', 'VERIFIED', 'PAID'].includes(l.status)) return;
        l.status = 'CANCELLED';
        s.offers.filter((o) => o.listingId === l.id && o.status === 'pending').forEach((o) => { o.status = 'expired'; });
        const t = s.tasks.find((x) => x.listingId === l.id && !x.deliveredAt);
        if (t) {
          t.cancelled = true;
          const g = byId(s.givers, l.giverId); if (g) g.trust = Math.max(0, g.trust - 2);
          notify(s, t.collectorId, 'cancel', 'Pickup cancelled', 'The giver cancelled this listing.', l.id);
        }
        emit(s, 'listing.cancelled', { listingId: l.id });
      });
    },

    orgRespond(offerId, accept, reason = '') {
      if (cloudMode) {
        cloudRun(() => respondToCloudOffer(offerId, accept, reason));
        return;
      }
      run((s) => {
        const offer = byId(s.offers, offerId);
        if (!offer || offer.status !== 'pending') return;
        const l = byId(s.listings, offer.listingId);
        if (accept) { acceptOrgOffer(s, offer); return; }
        offer.status = 'declined'; offer.reason = reason;
        l.excludedOrgs = [...(l.excludedOrgs || []), offer.targetId];
        emit(s, 'offer.declined', { listingId: l.id, by: offer.targetId, reason });
        notify(s, l.giverId, 'declined', 'Receiver declined', `${byId(s.orgs, offer.targetId)?.name || 'A receiver'} declined${reason ? ` (${reason})` : ''}. Trying the next one.`, l.id);
        offerReceiver(s, l);
      });
    },

    collectorRespond(offerId, accept) {
      if (cloudMode) {
        cloudRun(() => respondToCloudOffer(offerId, accept));
        return;
      }
      run((s) => {
        const offer = byId(s.offers, offerId);
        if (!offer || offer.status !== 'pending') return;
        const l = byId(s.listings, offer.listingId);
        const col = byId(s.collectors, offer.targetId);
        if (!accept) {
          offer.status = 'declined';
          l.collectorAttempts = [...(l.collectorAttempts || []), offer.targetId];
          emit(s, 'offer.declined', { listingId: l.id, by: col.id, kind: 'collector' });
          offerCollector(s, l);
          return;
        }
        offer.status = 'accepted';
        l.status = 'ACCEPTED'; l.flag = null;
        const org = byId(s.orgs, l.orgId);
        const km = offer.kmToGiver + offer.kmToOrg;
        const task = {
          id: nid(s, 'T'), listingId: l.id, collectorId: col.id, orgId: org.id, giverId: l.giverId, quantity: l.quantity,
          otp1Hash: null, otp2Hash: null, otp1Shown: null, otp2Shown: null, acceptedAt: Date.now(),
          arrivedPickupAt: null, pickedAt: null, arrivedDropAt: null, deliveredAt: null, pickedQty: null, deliveredQty: null,
          peopleServed: null, km, kmToGiver: offer.kmToGiver, kmToOrg: offer.kmToOrg, etaMin: etaMinutes(offer.kmToGiver),
          pickupTripStart: Date.now(),
        };
        s.tasks.unshift(task);
        l.taskId = task.id;
        emit(s, 'offer.accepted', { listingId: l.id, by: col.id, kind: 'collector' });
        notify(s, l.giverId, 'accepted', 'Collector on the way', `${col.name} · ETA ${task.etaMin} min`, l.id);
        notify(s, org.id, 'onway', 'Collector assigned', `${col.name} will deliver ${l.quantity} ${l.unit}.`, l.id);
      });
    },

    setCollectorOnline(collectorId, online) {
      if (cloudMode) {
        cloudRun(() => setCloudCollectorOnline(collectorId, online));
        return;
      }
      run((s) => { const c = byId(s.collectors, collectorId); if (c) c.online = online; });
    },

    addCollector(data) {
      if (cloudMode) {
        cloudRun(() => addCloudCollector(data.orgId, data));
        return;
      }
      run((s) => {
        const id = nid(s, 'c');
        s.collectors.push({
          id, orgId: data.orgId, name: data.name, vehicle: data.vehicle, plate: data.plate, phone: data.phone || '',
          lat: data.lat, lng: data.lng, online: false, rating: 0, verified: true, trust: 70, completed: 0,
        });
        return id;
      });
    },

    // collector arrives at the giver: OTP #1 is generated and shown on the giver screen
    arriveAtPickup(taskId) {
      if (cloudMode) {
        const otp = makeOtp();
        cloudRun(() => updateCloudTask(taskId, {
          otp1_hash: hashOtp(otp, taskId), otp1_code: otp,
          otp1_expires_at: new Date(Date.now() + 2 * 60 * 60000).toISOString(), arrived_pickup_at: new Date().toISOString(),
        }));
        return;
      }
      run((s) => {
        const t = byId(s.tasks, taskId); if (!t || t.arrivedPickupAt) return;
        const otp = makeOtp();
        t.otp1Shown = otp; t.otp1Hash = hashOtp(otp, t.id); t.arrivedPickupAt = Date.now();
        t.otp1ExpiresAt = Date.now() + 2 * 60 * 60000;
        notify(s, t.giverId, 'arrived', 'Collector arrived', 'Share the OTP shown on your board.', t.listingId);
      });
    },

    // giver may correct the quantity before the collector leaves
    giverCorrectQuantity(taskId, qty) {
      if (cloudMode) {
        cloudRun(() => updateCloudTask(taskId, { quantity: Number(qty) }));
        return;
      }
      run((s) => { const t = byId(s.tasks, taskId); if (t && !t.pickedAt && qty > 0) { t.quantity = Number(qty); const l = byId(s.listings, t.listingId); l.quantity = Number(qty); } });
    },

    // collector enters OTP #1, with photo and quantity
    verifyPickup(taskId, otp, photo, qty) {
      if (cloudMode) {
        cloudRun(() => verifyCloudPickup(taskId, otp, photo, qty));
        return { ok: true };
      }
      return run((s) => {
        const t = byId(s.tasks, taskId); if (!t) return { ok: false, error: 'Task not found.' };
        if (!t.otp1Hash) return { ok: false, error: 'Giver OTP has not been issued yet.' };
        if (Date.now() > t.otp1ExpiresAt) return { ok: false, error: 'OTP expired. Tap arrived again.' };
        if (hashOtp(String(otp).trim(), t.id) !== t.otp1Hash) return { ok: false, error: 'Wrong OTP.' };
        if (!photo) return { ok: false, error: 'A pickup photo is required.' };
        const q = Number(qty);
        if (!(q > 0)) return { ok: false, error: 'Enter the quantity picked up.' };
        const l = byId(s.listings, t.listingId);
        const mm = quantityMismatch(t.quantity, q);
        t.pickedAt = Date.now(); t.pickedQty = q; l.status = 'PICKED_UP';
        s.proofs.push({ id: nid(s, 'P'), taskId: t.id, type: 'pickup', photo, quantity: q, at: Date.now() });
        emit(s, 'pickup.otp_verified', { listingId: l.id, taskId: t.id });
        notify(s, t.giverId, 'pickedup', 'Pickup confirmed', `${q} ${l.unit} collected.`, l.id);
        notify(s, t.orgId, 'onway', 'Collector on the way', `ETA ${etaMinutes(t.kmToOrg)} min`, l.id);
        if (mm > CONFIG.mismatchThreshold) {
          l.status = 'DISPUTED';
          s.disputes.unshift({ id: nid(s, 'D'), taskId: t.id, listingId: l.id, raisedBy: 'system', reason: `Pickup quantity ${q} vs listed ${t.quantity}`, status: 'open', at: Date.now() });
          emit(s, 'listing.disputed', { listingId: l.id });
        }
        return { ok: true, dispute: mm > CONFIG.mismatchThreshold };
      });
    },

    // collector arrives at the organisation: OTP #2 appears on the collector's screen
    arriveAtDrop(taskId) {
      if (cloudMode) {
        const otp = makeOtp();
        cloudRun(() => updateCloudTask(taskId, {
          otp2_hash: hashOtp(otp, taskId), otp2_code: otp,
          otp2_expires_at: new Date(Date.now() + 2 * 60 * 60000).toISOString(), arrived_drop_at: new Date().toISOString(),
        }));
        return;
      }
      run((s) => {
        const t = byId(s.tasks, taskId); if (!t || t.arrivedDropAt || !t.pickedAt) return;
        const otp = makeOtp();
        t.otp2Shown = otp; t.otp2Hash = hashOtp(otp, t.id); t.arrivedDropAt = Date.now();
        t.otp2ExpiresAt = Date.now() + 2 * 60 * 60000;
        notify(s, t.orgId, 'arrived', 'Collector arrived', 'Enter the OTP from the collector to receive.', t.listingId);
      });
    },

    // organisation enters OTP #2, confirms quantity, people served
    verifyDelivery(taskId, otp, { qty, people, photo, note }) {
      if (cloudMode) {
        cloudRun(() => verifyCloudDelivery(taskId, otp, { qty, people, photo, note }));
        return { ok: true };
      }
      return run((s) => {
        const t = byId(s.tasks, taskId); if (!t) return { ok: false, error: 'Task not found.' };
        if (!t.otp2Hash) return { ok: false, error: 'Collector has not arrived yet.' };
        if (Date.now() > t.otp2ExpiresAt) return { ok: false, error: 'OTP expired.' };
        if (hashOtp(String(otp).trim(), t.id) !== t.otp2Hash) return { ok: false, error: 'Wrong OTP.' };
        const q = Number(qty);
        if (!(q >= 0)) return { ok: false, error: 'Enter received quantity.' };
        const l = byId(s.listings, t.listingId);
        t.deliveredAt = Date.now(); t.deliveredQty = q; t.peopleServed = Number(people) || 0;
        l.status = 'DELIVERED';
        s.proofs.push({ id: nid(s, 'P'), taskId: t.id, type: 'delivery', photo: photo || null, quantity: q, at: Date.now(), note: note || '' });
        emit(s, 'delivery.otp_verified', { listingId: l.id, taskId: t.id });
        const mm = quantityMismatch(t.pickedQty, q);
        if (mm > CONFIG.mismatchThreshold || /damag|spoil|bad/i.test(note || '')) {
          l.status = 'DISPUTED';
          s.disputes.unshift({ id: nid(s, 'D'), taskId: t.id, listingId: l.id, raisedBy: t.orgId, reason: note || `Delivered ${q} vs picked ${t.pickedQty}`, status: 'open', at: Date.now() });
          const c = byId(s.collectors, t.collectorId); if (c) c.trust = Math.max(0, c.trust - 3);
          emit(s, 'listing.disputed', { listingId: l.id });
          notify(s, t.giverId, 'dispute', 'Delivery disputed', 'Quantity or quality did not match.', l.id);
          return { ok: true, disputed: true };
        }
        finalizePayment(s, t, l);
        return { ok: true };
      });
    },

    raiseDispute(taskId, byId_, reason) {
      run((s) => {
        const t = byId(s.tasks, taskId); if (!t) return;
        const l = byId(s.listings, t.listingId);
        s.disputes.unshift({ id: nid(s, 'D'), taskId, listingId: l.id, raisedBy: byId_, reason, status: 'open', at: Date.now() });
        l.status = 'DISPUTED';
        emit(s, 'listing.disputed', { listingId: l.id });
      });
    },

    resolveDispute(disputeId, outcome) {
      run((s) => {
        const d = byId(s.disputes, disputeId); if (!d) return;
        d.status = 'resolved'; d.outcome = outcome;
        const t = byId(s.tasks, d.taskId); const l = byId(s.listings, d.listingId);
        if (outcome === 'release' && t && l && t.deliveredAt) finalizePayment(s, t, l);
        else if (l) l.status = 'CANCELLED';
      });
    },

    rate(taskId, fromId, toId, score, note) {
      run((s) => {
        s.ratings.push({ id: nid(s, 'R'), taskId, fromId, toId, score, note });
        const col = byId(s.collectors, toId);
        if (col) {
          const mine = s.ratings.filter((r) => r.toId === toId);
          col.rating = Math.round((mine.reduce((a, r) => a + r.score, 0) / mine.length) * 10) / 10;
        }
      });
    },

    saveDemand(d) {
      if (cloudMode) {
        cloudRun(() => addCloudDemand(d.orgId, d));
        return;
      }
      run((s) => {
        if (d.id) { const x = byId(s.demands, d.id); Object.assign(x, d); }
        else s.demands.push({ ...d, id: nid(s, 'D'), active: true, fulfilledToday: 0 });
      });
    },
    removeDemand(id) {
      if (cloudMode) { cloudRun(() => removeCloudDemand(id)); return; }
      run((s) => { s.demands = s.demands.filter((d) => d.id !== id); });
    },
    toggleDemand(id) {
      if (cloudMode) {
        const d = stateRef.current.demands.find((item) => item.id === id);
        if (d) cloudRun(() => addCloudDemand(d.orgId, { ...d, active: !d.active }));
        return;
      }
      run((s) => { const d = byId(s.demands, id); if (d) d.active = !d.active; });
    },
    setAutoAccept(orgId, on) {
      if (cloudMode) { cloudRun(() => updateCloudOrg(orgId, { auto_accept: on })); return; }
      run((s) => { s.autoAccept[orgId] = on; });
    },

    urgentRequest(orgId, category, quantity) {
      if (cloudMode) { cloudRun(() => addCloudUrgentRequest(orgId, category, quantity)); return; }
      run((s) => {
        s.urgentRequests.unshift({ id: nid(s, 'U'), orgId, category, quantity: Number(quantity), at: Date.now() });
        s.givers.filter((g) => g.verified).forEach((g) => notify(s, g.id, 'urgent', 'Urgent need nearby', `${byId(s.orgs, orgId).name} needs ${quantity} meals tonight.`));
      });
    },

    updateOrgCapacity(orgId, patch) {
      if (cloudMode) { cloudRun(() => updateCloudOrg(orgId, mapCloudOrgPatch(patch))); return; }
      run((s) => Object.assign(byId(s.orgs, orgId), patch));
    },

    markRead(userId) {
      if (cloudMode) { cloudRun(() => markCloudNotificationsRead(session.authUserId)); return; }
      run((s) => s.notifications.forEach((n) => { if (n.userId === userId) n.read = true; }));
    },

    approve(kind, id) {
      run((s) => {
        const list = { giver: s.givers, org: s.orgs, collector: s.collectors }[kind];
        const x = byId(list, id); if (x) { x.verified = true; if (kind === 'collector' && !x.rating) x.rating = 4.5; }
      });
    },

    registerGiver(data) {
      return run((s) => {
        const id = nid(s, 'g');
        s.givers.push({ id, name: data.name, type: data.type, area: data.area, address: data.address, lat: data.lat, lng: data.lng, licence: data.licence, phone: data.phone, hours: data.hours, verified: true, trust: 70 });
        return id;
      });
    },
    registerCollector(data) {
      return run((s) => {
        const id = nid(s, 'c');
        const org = byId(s.orgs, data.orgId);
        s.collectors.push({ id, orgId: data.orgId, name: data.name, vehicle: data.vehicle, plate: data.plate, phone: data.phone, lat: org?.lat ?? data.lat, lng: org?.lng ?? data.lng, online: false, rating: 0, verified: false, trust: 70, completed: 0 });
        if (org) notify(s, org.id, 'collector', 'Collector wants to join', `${data.name} asked to collect for you. Review in the Collectors tab.`);
        return id;
      });
    },
    reviewCollector(collectorId, approve) {
      if (cloudMode) { cloudRun(() => reviewCloudCollector(collectorId, approve)); return; }
      run((s) => {
        const c = byId(s.collectors, collectorId); if (!c) return;
        if (approve) { c.verified = true; notify(s, c.id, 'approved', 'You are approved', 'Your organisation confirmed you. Go online to get pickups.'); }
        else { c.orgId = null; c.verified = false; c.online = false; notify(s, c.id, 'rejected', 'Request declined', 'The organisation did not confirm you.'); }
      });
    },
    registerOrg(data) {
      return run((s) => {
        const id = nid(s, 'o');
        s.orgs.push({ id, name: data.name, type: data.type, area: data.area, address: data.address, lat: data.lat, lng: data.lng, registration: data.registration, contact: data.contact, phone: data.phone, verified: true, categories: data.categories || ['cooked'], vegOnly: !!data.vegOnly, avoidAllergens: data.avoidAllergens || [], dailyIntake: Number(data.dailyIntake) || 50, receivedToday: 0, storage: data.storage || 'Dry', peopleCapacity: Number(data.peopleCapacity) || 30 });
        s.autoAccept[id] = false;
        // Standing demand per accepted category so the new org ranks for matching and shows offers.
        const org = s.orgs[s.orgs.length - 1];
        (org.categories || []).forEach((category) => {
          s.demands.push({ id: nid(s, 'd'), orgId: id, category, quantity: org.dailyIntake, windowStart: '00:00', windowEnd: '23:59', diet: org.vegOnly ? 'veg' : 'any', allergenFree: org.avoidAllergens || [], active: true, fulfilledToday: 0, label: 'Standing' });
        });
        return id;
      });
    },
    updateProfile(kind, id, patch) {
      run((s) => { const x = byId({ giver: s.givers, org: s.orgs, collector: s.collectors }[kind] || [], id); if (x) Object.assign(x, patch); });
    },

    resetDemo() { const fresh = buildSeed(); fresh.rev = Math.max((stateRef.current.rev || 0) + 1, Date.now()); stateRef.current = fresh; setState(fresh); say('Demo data reset.'); },
  }), [run, say, cloudMode, cloudRun, session]);

  const value = useMemo(() => ({ state, now, toast, actions, cloudMode, cloudStatus }), [state, now, toast, actions, cloudMode, cloudStatus]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useStore outside StoreProvider');
  return v;
}

// ---------- selectors ----------
export function statsFor(state, { giverId, orgId, collectorId } = {}) {
  const tasks = state.tasks.filter((t) => t.deliveredAt && (!giverId || t.giverId === giverId) && (!orgId || t.orgId === orgId) && (!collectorId || t.collectorId === collectorId));
  const DONE = ['DELIVERED', 'VERIFIED', 'PAID'];
  const paid = tasks.filter((t) => DONE.includes(state.listings.find((l) => l.id === t.listingId)?.status));
  const weekAgo = Date.now() - 7 * 86400000;
  const qty = (t) => Number(t.deliveredQty ?? t.pickedQty ?? 0) || 0;
  const week = paid.filter((t) => t.deliveredAt >= weekAgo);
  const meals = paid.reduce((a, t) => a + qty(t), 0);
  const pickupTimes = paid.filter((t) => t.pickedAt).map((t) => (t.pickedAt - (state.listings.find((l) => l.id === t.listingId)?.postedAt || t.acceptedAt)) / 60000).filter((m) => Number.isFinite(m) && m >= 0);
  const all = state.listings.filter((l) => !giverId || l.giverId === giverId);
  const finished = all.filter((l) => [...DONE, 'EXPIRED', 'CANCELLED', 'DISPUTED'].includes(l.status));
  const ok = finished.filter((l) => DONE.includes(l.status));
  const payouts = state.payouts.filter((p) => p.status === 'PAID' && (!giverId || p.giverId === giverId) && (!collectorId || p.collectorId === collectorId));
  return {
    deliveries: paid.length,
    meals,
    mealsWeek: week.reduce((a, t) => a + qty(t), 0),
    weightKg: Math.round(meals * CONFIG.kgPerMeal),
    people: paid.reduce((a, t) => a + (t.peopleServed || 0), 0),
    peopleWeek: week.reduce((a, t) => a + (t.peopleServed || 0), 0),
    orgsServed: new Set(paid.map((t) => t.orgId)).size,
    collectorsPaid: new Set(paid.map((t) => t.collectorId)).size,
    avgPickupMin: pickupTimes.length ? Math.round(pickupTimes.reduce((a, b) => a + b, 0) / pickupTimes.length) : 0,
    successRate: finished.length ? Math.round((ok.length / finished.length) * 100) : 100,
    rewards: payouts.reduce((a, p) => a + p.giverReward, 0),
    earnings: payouts.reduce((a, p) => a + p.collectorPay, 0),
    sponsorCost: payouts.reduce((a, p) => a + p.sponsorCost, 0),
    costPerMeal: meals ? Math.round((payouts.reduce((a, p) => a + p.sponsorCost, 0) / meals) * 100) / 100 : 0,
  };
}

export { haversineKm };

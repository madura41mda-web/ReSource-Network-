import { buildSeed } from '../store/seed';
import {
  CONFIG,
  computeCommission,
  etaMinutes,
  haversineKm,
  hashOtp,
  rankCollectors,
  rankReceivers,
} from '../store/engine';
import { supabase } from './supabase';

const asMs = (value) => (value ? new Date(value).getTime() : null);
const asIso = (value) => (value == null ? null : new Date(value).toISOString());
const uuid = (value) => typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f-]{27,}$/i.test(value);

function read(table, columns = '*') {
  return supabase.from(table).select(columns).then(({ data, error }) => {
    if (error) throw new Error(`${table}: ${error.message}`);
    return data || [];
  });
}

function readOne(table, column, value) {
  return supabase.from(table).select('*').eq(column, value).maybeSingle().then(({ data, error }) => {
    if (error) throw new Error(`${table}: ${error.message}`);
    return data;
  });
}

const mapGiver = (r) => ({
  id: r.id, name: r.name, type: r.type, area: r.area, address: r.address,
  lat: r.lat, lng: r.lng, licence: r.licence, phone: r.phone, hours: r.hours,
  verified: !!r.verified, trust: Number(r.trust ?? 70),
});

const mapOrg = (r) => ({
  id: r.id, name: r.name, type: r.type, area: r.area, address: r.address,
  lat: r.lat, lng: r.lng, registration: r.registration, contact: r.contact, phone: r.phone,
  verified: !!r.verified, categories: r.categories || ['cooked'], vegOnly: !!r.veg_only,
  avoidAllergens: r.avoid_allergens || [], dailyIntake: Number(r.daily_intake || 0),
  receivedToday: Number(r.received_today || 0), storage: r.storage, peopleCapacity: r.people_capacity,
  autoAccept: !!r.auto_accept,
});

const mapCollector = (r) => ({
  id: r.id, name: r.name, vehicle: r.vehicle, plate: r.plate, phone: r.phone,
  lat: r.lat, lng: r.lng, orgId: r.org_id || null, online: !!r.online, rating: Number(r.rating || 0),
  verified: !!r.verified, trust: Number(r.trust ?? 70), completed: Number(r.completed || 0),
});

const mapDemand = (r) => ({
  id: r.id, orgId: r.org_id, category: r.category, quantity: Number(r.quantity),
  windowStart: r.window_start, windowEnd: r.window_end, diet: r.diet,
  allergenFree: r.allergen_free || [], active: !!r.active, fulfilledToday: Number(r.fulfilled_today || 0), label: r.label,
});

const mapListing = (r) => ({
  id: r.id, giverId: r.giver_id, orgId: r.org_id, taskId: r.task_id, category: r.category,
  description: r.description, quantity: Number(r.quantity), unit: r.unit, diet: r.diet,
  allergens: r.allergens || [], cookedAt: asMs(r.cooked_at), safeUntil: asMs(r.safe_until), postedAt: asMs(r.posted_at),
  mealType: r.meal_type, pickup: { lat: r.pickup_lat, lng: r.pickup_lng, address: r.pickup_address },
  notes: r.notes || '', photo: r.photo_path || null, status: r.status, flag: r.flag,
  excludedOrgs: r.excluded_orgs || [], collectorAttempts: r.collector_attempts || [],
});

const mapOffer = (r) => ({
  id: r.id, listingId: r.listing_id, kind: r.kind, targetId: r.target_id, orgId: r.org_id,
  status: r.status, createdAt: asMs(r.created_at), expiresAt: asMs(r.expires_at), km: r.km,
  kmToGiver: r.km_to_giver, kmToOrg: r.km_to_org, demandScore: r.demand_score,
  collectorPay: r.collector_pay, autoAccepted: !!r.auto_accepted, reason: r.reason,
});

const mapTask = (r) => ({
  id: r.id, listingId: r.listing_id, collectorId: r.collector_id, orgId: r.org_id, giverId: r.giver_id,
  quantity: Number(r.quantity), otp1Hash: r.otp1_hash, otp2Hash: r.otp2_hash,
  otp1Shown: r.otp1_code || null, otp2Shown: r.otp2_code || null,
  otp1ExpiresAt: asMs(r.otp1_expires_at), otp2ExpiresAt: asMs(r.otp2_expires_at), acceptedAt: asMs(r.accepted_at),
  arrivedPickupAt: asMs(r.arrived_pickup_at), pickedAt: asMs(r.picked_at), arrivedDropAt: asMs(r.arrived_drop_at),
  deliveredAt: asMs(r.delivered_at), pickedQty: r.picked_qty == null ? null : Number(r.picked_qty),
  deliveredQty: r.delivered_qty == null ? null : Number(r.delivered_qty), peopleServed: r.people_served,
  km: Number(r.km || 0), kmToGiver: Number(r.km_to_giver || 0), kmToOrg: Number(r.km_to_org || 0), etaMin: r.eta_min,
  cancelled: !!r.cancelled,
});

const mapProof = (r) => ({ id: r.id, taskId: r.task_id, type: r.type, photo: r.photo_path, quantity: r.quantity == null ? null : Number(r.quantity), note: r.note || '', at: asMs(r.created_at) });
const mapPayout = (r) => ({ id: r.id, taskId: r.task_id, collectorId: r.collector_id, giverId: r.giver_id, collectorPay: Number(r.collector_pay), giverReward: Number(r.giver_reward), platformFee: Number(r.platform_fee), sponsorCost: Number(r.sponsor_cost), urgency: Number(r.urgency || 0), meals: Number(r.meals || 0), status: r.status, at: asMs(r.created_at) });
const mapNotification = (r) => ({ id: r.id, userId: r.user_id, type: r.type, title: r.title, body: r.body, listingId: r.listing_id, read: !!r.read, at: asMs(r.created_at) });
const mapDispute = (r) => ({ id: r.id, taskId: r.task_id, listingId: r.listing_id, raisedBy: r.raised_by, reason: r.reason, status: r.status, outcome: r.outcome, at: asMs(r.created_at) });
const mapRating = (r) => ({ id: r.id, taskId: r.task_id, fromId: r.from_id, toId: r.to_id, score: r.score, note: r.note, at: asMs(r.created_at) });
const mapUrgent = (r) => ({ id: r.id, orgId: r.org_id, category: r.category, quantity: r.quantity, at: asMs(r.created_at) });
const mapEvent = (r) => ({ id: r.id, type: r.type, ...(r.data || {}), at: asMs(r.created_at) });

// The events table is admin-only under RLS, so build the live feed from rows the
// user can already read. Every dashboard then shows the same feed as the demo.
function buildCloudEvents(stored, listings, offers, tasks, proofs) {
  const out = [...stored];
  const add = (id, type, at, data) => { if (at) out.push({ id, type, at, ...data }); };
  listings.forEach((l) => add(`ev-l-${l.id}`, 'listing.created', asMs(l.posted_at || l.created_at), { listingId: l.id }));
  offers.forEach((o) => {
    add(`ev-o-${o.id}`, 'offer.sent', asMs(o.created_at), { listingId: o.listing_id, to: o.target_id, kind: o.kind });
    if (o.status !== 'pending') {
      add(`ev-or-${o.id}`, `offer.${o.status}`, asMs(o.responded_at) || asMs(o.created_at) + 1, { listingId: o.listing_id, by: o.target_id, kind: o.kind, to: o.target_id });
      if (o.kind === 'org' && o.status === 'accepted') add(`ev-m-${o.id}`, 'listing.matched', (asMs(o.responded_at) || asMs(o.created_at)) + 2, { listingId: o.listing_id, to: o.target_id });
    }
  });
  tasks.forEach((t) => {
    add(`ev-tp-${t.id}`, 'pickup.otp_verified', asMs(t.picked_at), { listingId: t.listing_id, taskId: t.id });
    add(`ev-td-${t.id}`, 'delivery.otp_verified', asMs(t.delivered_at), { listingId: t.listing_id, taskId: t.id });
  });
  const taskListing = new Map(tasks.map((t) => [t.id, t.listing_id]));
  proofs.filter((p) => p.type === 'delivery').forEach((p) => add(`ev-pp-${p.id}`, 'payout.released', asMs(p.created_at) + 1, { listingId: taskListing.get(p.task_id), taskId: p.task_id }));
  const seen = new Set();
  return out.filter((e) => e.type !== 'listing.created' || !seen.has(e.listingId) && seen.add(e.listingId))
    .filter((e, i, arr) => arr.findIndex((x) => x.id === e.id) === i)
    .sort((a, b) => b.at - a.at).slice(0, 120);
}

function mergePublicDetails(publicRows, privateRows, mapper) {
  const merged = new Map(publicRows.map((row) => [row.id, mapper(row)]));
  privateRows.forEach((row) => merged.set(row.id, { ...(merged.get(row.id) || {}), ...mapper(row) }));
  return [...merged.values()];
}

export async function resolveCloudIdentity(authUserId, hintedRole) {
  const profile = await readOne('profiles', 'id', authUserId);
  const role = profile?.role || hintedRole || 'giver';
  const table = role === 'org' ? 'orgs' : role === 'collector' ? 'collectors' : role === 'sponsor' ? 'sponsors' : 'givers';
  const entity = await readOne(table, 'user_id', authUserId);
  return { role, id: entity?.id || null, authUserId };
}

export async function fetchCloudState(session) {
  const seed = buildSeed();
  const [givers, giversPublic, orgs, orgsPublic, collectors, collectorsPublic, demands, listings, offers, tasks, proofs, payouts, ratings, disputes, urgentRequests, notifications, events, sponsors] = await Promise.all([
    read('givers'), read('givers_public'), read('orgs'), read('orgs_public'), read('collectors'), read('collectors_public'),
    read('demands'), read('listings'), read('offers'), read('tasks'), read('proofs'), read('payouts'), read('ratings'),
    read('disputes'), read('urgent_requests'), read('notifications'), read('events'), read('sponsors'),
  ]);
  const mappedOrgs = mergePublicDetails(orgsPublic, orgs, mapOrg);
  const mappedGivers = mergePublicDetails(giversPublic, givers, mapGiver);
  const mappedCollectors = mergePublicDetails(collectorsPublic, collectors, mapCollector);
  const sponsor = sponsors[0]
    ? { name: sponsors[0].name, committed: Number(sponsors[0].committed || 0), used: Number(sponsors[0].used || 0) }
    : seed.sponsor;
  return {
    ...seed,
    version: 1,
    rev: Date.now(),
    givers: mappedGivers,
    orgs: mappedOrgs,
    collectors: mappedCollectors,
    demands: demands.map(mapDemand),
    listings: listings.map(mapListing),
    offers: offers.map(mapOffer),
    tasks: tasks.map(mapTask),
    proofs: proofs.map(mapProof),
    payouts: payouts.map(mapPayout),
    ratings: ratings.map(mapRating),
    disputes: disputes.map(mapDispute),
    urgentRequests: urgentRequests.map(mapUrgent),
    notifications: notifications.map(mapNotification),
    events: buildCloudEvents(events.map(mapEvent), listings, offers, tasks, proofs),
    sponsor,
    autoAccept: Object.fromEntries(mappedOrgs.map((org) => [org.id, org.autoAccept])),
    cloudUserId: session.authUserId,
  };
}

function mapListingInsert(giverId, form, giver) {
  return {
    giver_id: giverId,
    category: form.category,
    description: form.description.trim(),
    quantity: Number(form.quantity),
    unit: form.unit,
    diet: form.diet || 'veg',
    allergens: form.allergens || [],
    cooked_at: asIso(form.cookedAt),
    safe_until: asIso(form.safeUntil),
    meal_type: form.mealType || null,
    pickup_lat: giver.lat,
    pickup_lng: giver.lng,
    pickup_address: form.address || giver.address,
    notes: form.notes || '',
    status: 'POSTED',
  };
}

export async function createCloudListing(giverId, form) {
  if (!uuid(giverId)) throw new Error('Your cloud giver profile is not loaded yet. Refresh and try again.');
  const giver = await readOne('givers', 'id', giverId);
  if (!giver) throw new Error('Your giver profile is not available yet.');
  const { data: row, error } = await supabase.from('listings').insert(mapListingInsert(giverId, form, giver)).select('*').single();
  if (error) throw new Error(`listings: ${error.message}`);
  await offerCloudOrgs(row);
  await supabase.from('events').insert({ type: 'listing.created', data: { listingId: row.id } });
  await supabase.from('notifications').insert({ user_id: giver.user_id, type: 'posted', title: 'Surplus posted', body: `${row.quantity} ${row.unit} of ${row.description}`, listing_id: row.id });
  return row;
}

async function offerCloudOrgs(row, exclude = []) {
  const listing = mapListing(row);
  const [orgRows, demandRows, taskRows] = await Promise.all([read('orgs_public'), read('demands'), read('tasks')]);
  const orgs = orgRows.map(mapOrg);
  const ranked = rankReceivers(listing, orgs, demandRows.map(mapDemand), taskRows.map(mapTask).filter((task) => !task.deliveredAt && !task.cancelled))
    .filter((r) => !exclude.includes(r.org.id));
  // Offer the listing to every eligible organisation at once; the first to accept wins.
  if (ranked.length) {
    const expiresAt = new Date(Date.now() + CONFIG.offerSeconds * 1000).toISOString();
    const { error: offerError } = await supabase.from('offers').insert(ranked.map((r) => ({
      listing_id: row.id, kind: 'org', target_id: r.org.id, org_id: r.org.id,
      status: 'pending', km: r.km, demand_score: r.demandScore, expires_at: expiresAt,
    })));
    if (offerError) throw new Error(`offers: ${offerError.message}`);
  }
  return ranked.length;
}

// Giver "Try again" or org "Find collector": re-run whichever step is stuck.
export async function retryCloudListing(listingId) {
  const row = await readOne('listings', 'id', listingId);
  if (!row) throw new Error('Listing not found.');
  if (row.org_id && ['MATCHED', 'ESCALATED'].includes(row.status)) {
    const ok = await createCollectorOffer(row.id, row.org_id);
    if (!ok) throw new Error('No collector is online. Bring one online in the Collectors tab.');
    return;
  }
  if (['POSTED', 'ESCALATED'].includes(row.status)) {
    const n = await offerCloudOrgs(row);
    if (!n) throw new Error('No organisation can take this right now.');
  }
}

// After an organisation brings a collector online, hand them any matched listing still waiting.
export async function dispatchWaitingListings(orgId) {
  const [listingRows, offerRows] = await Promise.all([read('listings'), read('offers')]);
  const waiting = listingRows.filter((l) => l.org_id === orgId && l.status === 'MATCHED'
    && !offerRows.some((o) => o.listing_id === l.id && o.kind === 'collector' && o.status === 'pending'));
  for (const l of waiting) await createCollectorOffer(l.id, orgId);
}

async function createCollectorOffer(listingId, orgId) {
  const [listingRow, orgRow, publicRows, ownRows, taskRows] = await Promise.all([
    readOne('listings', 'id', listingId), readOne('orgs_public', 'id', orgId), read('collectors_public'),
    supabase.from('collectors').select('*').eq('org_id', orgId).then(({ data }) => data || []), read('tasks'),
  ]);
  if (!listingRow || !orgRow) return false;
  // Only collectors this organisation added or approved get its pickups (rankCollectors skips unapproved ones).
  const pool = ownRows;
  const { data: tried } = await supabase.from('offers').select('target_id').eq('listing_id', listingId).eq('kind', 'collector').in('status', ['declined', 'expired', 'pending']);
  const ranked = rankCollectors(mapListing(listingRow), pool.map(mapCollector), mapOrg(orgRow), taskRows.map(mapTask).filter((task) => !task.deliveredAt && !task.cancelled).map((task) => task.collectorId), (tried || []).map((o) => o.target_id));
  const top = ranked[0];
  if (!top) return false;
  const minutesLeft = Math.max(0, (mapListing(listingRow).safeUntil - Date.now()) / 60000);
  const pay = computeCommission({ minutesLeft, km: top.kmToGiver + top.kmToOrg, verifiedMeals: Number(listingRow.quantity), isFood: ['cooked', 'packaged'].includes(listingRow.category) });
  const { error } = await supabase.from('offers').insert({
    listing_id: listingId, kind: 'collector', target_id: top.collector.id, org_id: orgId,
    status: 'pending', km_to_giver: top.kmToGiver, km_to_org: top.kmToOrg,
    collector_pay: pay.collectorPay, expires_at: new Date(Date.now() + CONFIG.offerSeconds * 1000).toISOString(),
  });
  if (error) throw new Error(`collector offer: ${error.message}`);
  return true;
}

export async function respondToCloudOffer(offerId, accept, reason = '') {
  const offer = await readOne('offers', 'id', offerId);
  if (!offer || offer.status !== 'pending') return;
  if (accept && offer.kind === 'org') {
    const listing = await readOne('listings', 'id', offer.listing_id);
    if (listing && !['POSTED', 'ESCALATED'].includes(listing.status)) throw new Error('Another organisation has already accepted this surplus.');
  }
  const { error } = await supabase.from('offers').update({ status: accept ? 'accepted' : 'declined', reason: reason || null }).eq('id', offerId);
  if (error) throw new Error(error.message.includes('already accepted') ? 'Another organisation has already accepted this surplus.' : `offers: ${error.message}`);
  if (accept && offer.kind === 'org') {
    const ok = await createCollectorOffer(offer.listing_id, offer.org_id || offer.target_id);
    if (!ok) return 'Accepted. No collector is online yet: bring one online in the Collectors tab.';
  }
  if (!accept && offer.kind === 'collector') {
    await createCollectorOffer(offer.listing_id, offer.org_id);
  }
  return accept ? 'Accepted.' : 'Declined.';
}

export async function cancelCloudListing(listingId) {
  const { error } = await supabase.from('listings').update({ status: 'CANCELLED' }).eq('id', listingId);
  if (error) throw new Error(`listings: ${error.message}`);
  await supabase.from('offers').update({ status: 'expired' }).eq('listing_id', listingId).eq('status', 'pending');
}

// Organisations a collector can ask to join (readable before login).
export async function listSignupOrgs() {
  const { data, error } = await supabase.rpc('list_orgs_for_signup');
  if (error) throw new Error(error.message);
  return (data || []).map((o) => ({ id: o.id, name: o.name, area: o.area }));
}

export async function reviewCloudCollector(collectorId, approve) {
  const { error } = await supabase.rpc('review_collector', { p_collector_id: collectorId, p_approve: approve });
  if (error) throw new Error(error.message);
}

export async function setCloudCollectorOnline(collectorId, online) {
  const { data, error } = await supabase.from('collectors').update({ online }).eq('id', collectorId).select('org_id').maybeSingle();
  if (error) throw new Error(`collectors: ${error.message}`);
  if (online && data?.org_id) await dispatchWaitingListings(data.org_id);
}

export async function addCloudCollector(orgId, data) {
  const { error } = await supabase.from('collectors').insert({
    org_id: orgId,
    name: data.name,
    vehicle: data.vehicle,
    plate: data.plate,
    phone: data.phone || null,
    lat: data.lat,
    lng: data.lng,
    verified: true,
  });
  if (error) throw new Error(`collectors: ${error.message}`);
}

export async function updateCloudOrg(orgId, patch) {
  const { error } = await supabase.from('orgs').update(patch).eq('id', orgId);
  if (error) throw new Error(`orgs: ${error.message}`);
}

export async function updateCloudTask(taskId, patch) {
  const { error } = await supabase.from('tasks').update(patch).eq('id', taskId);
  if (error) throw new Error(`tasks: ${error.message}`);
}

export async function addCloudProof(taskId, proof) {
  const { error } = await supabase.from('proofs').insert({ task_id: taskId, type: proof.type, quantity: proof.quantity, note: proof.note || null });
  if (error) throw new Error(`proofs: ${error.message}`);
}

export const OTP_TTL_MS = 2 * 60 * 60000; // codes stay valid for 2 hours

// An expired code is replaced with a fresh one, so the task never gets stuck.
async function reissueOtp(taskId, n, label) {
  const otp = String(Math.floor(1000 + Math.random() * 9000));
  await updateCloudTask(taskId, {
    [`otp${n}_hash`]: hashOtp(otp, taskId), [`otp${n}_code`]: otp,
    [`otp${n}_expires_at`]: new Date(Date.now() + OTP_TTL_MS).toISOString(),
  });
  throw new Error(`${label} code had expired. A new code is now on screen, enter it again.`);
}

export async function verifyCloudPickup(taskId, otp, photo, quantity) {
  const task = await readOne('tasks', 'id', taskId);
  if (!task) throw new Error('Task not found.');
  if (!task.otp1_hash) throw new Error('The pickup code has not been issued yet.');
  if (task.otp1_expires_at && Date.now() > new Date(task.otp1_expires_at).getTime()) await reissueOtp(taskId, 1, 'Pickup');
  if (hashOtp(String(otp).trim(), taskId) !== task.otp1_hash) throw new Error('Wrong pickup code.');
  if (!photo) throw new Error('A pickup photo is required.');
  const q = Number(quantity);
  if (!(q > 0)) throw new Error('Enter the quantity picked up.');
  await updateCloudTask(taskId, { picked_at: new Date().toISOString(), picked_qty: q });
  await addCloudProof(taskId, { type: 'pickup', photo, quantity: q });
}

export async function verifyCloudDelivery(taskId, otp, { qty, people, photo, note }) {
  const task = await readOne('tasks', 'id', taskId);
  if (!task) throw new Error('Task not found.');
  if (!task.otp2_hash) throw new Error('The delivery code has not been issued yet.');
  if (task.otp2_expires_at && Date.now() > new Date(task.otp2_expires_at).getTime()) await reissueOtp(taskId, 2, 'Delivery');
  if (hashOtp(String(otp).trim(), taskId) !== task.otp2_hash) throw new Error('Wrong delivery code.');
  const q = Number(qty);
  if (!(q >= 0)) throw new Error('Enter the received quantity.');
  await updateCloudTask(taskId, { delivered_at: new Date().toISOString(), delivered_qty: q, people_served: Number(people) || 0 });
  await addCloudProof(taskId, { type: 'delivery', photo, quantity: q, note });
}

export async function addCloudDemand(orgId, demand) {
  const payload = { org_id: orgId, category: demand.category, quantity: Number(demand.quantity), window_start: demand.windowStart || null, window_end: demand.windowEnd || null, diet: demand.diet || 'any', allergen_free: demand.allergenFree || [], active: demand.active !== false, label: demand.label || null };
  const query = demand.id && uuid(demand.id)
    ? supabase.from('demands').update(payload).eq('id', demand.id)
    : supabase.from('demands').insert(payload);
  const { error } = await query;
  if (error) throw new Error(`demands: ${error.message}`);
}

export async function removeCloudDemand(id) {
  const { error } = await supabase.from('demands').delete().eq('id', id);
  if (error) throw new Error(`demands: ${error.message}`);
}

export async function addCloudUrgentRequest(orgId, category, quantity) {
  const { error } = await supabase.from('urgent_requests').insert({ org_id: orgId, category, quantity: Number(quantity) });
  if (error) throw new Error(`urgent requests: ${error.message}`);
}

export async function markCloudNotificationsRead(userId) {
  const { error } = await supabase.from('notifications').update({ read: true }).eq('user_id', userId);
  if (error) throw new Error(`notifications: ${error.message}`);
}

export function subscribeToCloud(onChange) {
  const channel = supabase.channel(`resource-network-${Date.now()}`);
  channel.on('postgres_changes', { event: '*', schema: 'public', table: 'listings' }, onChange);
  channel.on('postgres_changes', { event: '*', schema: 'public', table: 'offers' }, onChange);
  channel.on('postgres_changes', { event: '*', schema: 'public', table: 'tasks' }, onChange);
  channel.on('postgres_changes', { event: '*', schema: 'public', table: 'proofs' }, onChange);
  channel.on('postgres_changes', { event: '*', schema: 'public', table: 'notifications' }, onChange);
  channel.on('postgres_changes', { event: '*', schema: 'public', table: 'demands' }, onChange);
  channel.on('postgres_changes', { event: '*', schema: 'public', table: 'disputes' }, onChange);
  channel.on('postgres_changes', { event: '*', schema: 'public', table: 'collectors' }, onChange);
  channel.subscribe();
  return () => { supabase.removeChannel(channel); };
}

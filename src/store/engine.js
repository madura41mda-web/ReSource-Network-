// Pure business logic for ReSource Network. No React, no storage.
// Spec refs: 2.2 matching, 2.3 proof chain, 2.4 commission, 2.5 food safety.

export const STATUS = {
  POSTED: 'POSTED',
  MATCHED: 'MATCHED',
  ACCEPTED: 'ACCEPTED',
  ESCALATED: 'ESCALATED',
  PICKED_UP: 'PICKED_UP',
  DELIVERED: 'DELIVERED',
  VERIFIED: 'VERIFIED',
  PAID: 'PAID',
  EXPIRED: 'EXPIRED',
  CANCELLED: 'CANCELLED',
  DISPUTED: 'DISPUTED',
};

export const STATUS_LABEL = {
  POSTED: 'Posted',
  MATCHED: 'Matched',
  ACCEPTED: 'Accepted',
  ESCALATED: 'Escalated',
  PICKED_UP: 'Picked up',
  DELIVERED: 'Delivered',
  VERIFIED: 'Verified',
  PAID: 'Paid',
  EXPIRED: 'Expired',
  CANCELLED: 'Cancelled',
  DISPUTED: 'Disputed',
};

// Order used by status timelines.
export const TIMELINE = ['POSTED', 'MATCHED', 'ACCEPTED', 'PICKED_UP', 'DELIVERED', 'PAID'];

export const CATEGORIES = {
  cooked: { label: 'Cooked food', food: true, unit: 'meals' },
  packaged: { label: 'Packaged food', food: true, unit: 'portions' },
  fabric: { label: 'Fabric (phase 2)', food: false, unit: 'kg', phase2: true },
  garments: { label: 'Garments (phase 2)', food: false, unit: 'pieces', phase2: true },
};

export const CONFIG = {
  offerSeconds: 180, // 3 minutes per collector or receiver offer
  maxCollectorAttempts: 3, // N failed offers before the giver is flagged
  mismatchThreshold: 0.15, // 15% quantity mismatch -> DISPUTED
  dailyPayoutCapCollector: 1500,
  dailyPayoutCapGiver: 3000,
  avgSpeedKmh: 24, // for simulated ETAs
  kgPerMeal: 0.4,
};

export function minutesBetween(a, b) {
  return (b - a) / 60000;
}

export function haversineKm(a, b) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  // 1.3 = rough road factor
  return Math.round(R * 2 * Math.asin(Math.sqrt(s)) * 1.3 * 10) / 10;
}

export function etaMinutes(km) {
  return Math.max(3, Math.round((km / CONFIG.avgSpeedKmh) * 60));
}

// ---- 2.4 Commission engine (illustrative values) ----
export function computeCommission({ minutesLeft, km, verifiedMeals, isFood = true }) {
  const urgency = 1 + (1 - Math.max(0, Math.min(240, minutesLeft)) / 240);
  const collectorPay = Math.min(300, Math.round((25 + 8 * km) * urgency));
  const giverReward = isFood ? Math.round(1.5 * verifiedMeals * 100) / 100 : 0;
  const platformFee = Math.round(0.1 * (collectorPay + giverReward) * 100) / 100;
  const sponsorCost = Math.round((collectorPay + giverReward + platformFee) * 100) / 100;
  return {
    urgency: Math.round(urgency * 100) / 100,
    collectorPay,
    giverReward,
    platformFee,
    sponsorCost,
    costPerMeal: verifiedMeals > 0 ? Math.round((sponsorCost / verifiedMeals) * 100) / 100 : 0,
  };
}

// ---- OTP helpers. OTPs are stored hashed (djb2 + salt). Demo-grade, not crypto. ----
export function hashOtp(otp, salt) {
  let h = 5381;
  const s = `${salt}:${otp}`;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return String(h >>> 0);
}

export function makeOtp() {
  return String(Math.floor(1000 + Math.random() * 9000));
}

// ---- 2.5 Food safety ----
export function validateListing(form, now = Date.now()) {
  const errors = {};
  const cat = CATEGORIES[form.category];
  if (!cat) errors.category = 'Choose a category.';
  if (!form.description || form.description.trim().length < 3) errors.description = 'Describe the surplus.';
  if (!(Number(form.quantity) > 0)) errors.quantity = 'Enter a quantity above zero.';
  if (!form.safeUntil || Number.isNaN(+form.safeUntil)) errors.safeUntil = 'Safe-until time is required.';
  else if (+form.safeUntil - now < 30 * 60000) errors.safeUntil = 'Needs at least 30 minutes of safe time.';
  if (cat?.food) {
    if (!form.diet) errors.diet = 'Veg or non-veg is required.';
    if (!form.cookedAt) errors.cookedAt = 'Cooked time is required.';
    else {
      const cooked = new Date(form.cookedAt);
      if (cooked.toDateString() !== new Date(now).toDateString()) errors.cookedAt = 'Only same-day cooked food.';
    }
    const c = form.checklist || {};
    if (!(c.sealed && c.labelled && c.covered)) errors.checklist = 'Complete the packaging checklist.';
  }
  return errors;
}

// ---- 2.2 Matching ----
// Returns ranked receiver candidates for a listing.
export function rankReceivers(listing, orgs, demands, tasksOpen, now = Date.now()) {
  const giverPos = listing.pickup;
  const out = [];
  for (const org of orgs) {
    if (!org.verified) continue;
    const dem = demands.filter(
      (d) => d.orgId === org.id && d.active && d.category === listing.category
    );
    // dietary rules: veg-only demand rejects non-veg
    if (listing.diet === 'nonveg' && org.vegOnly) continue;
    const blockedAllergen = (listing.allergens || []).some((a) => (org.avoidAllergens || []).includes(a));
    if (blockedAllergen) continue;
    // capacity
    const incoming = tasksOpen.filter((t) => t.orgId === org.id).reduce((s, t) => s + (t.quantity || 0), 0);
    const room = org.dailyIntake - (org.receivedToday || 0) - incoming;
    if (listing.quantity > room) continue;
    if (!org.categories.includes(listing.category)) continue;
    const km = haversineKm(giverPos, org);
    // demand match: standing demand with remaining need; meal-type label match ranks highest
    let demandScore = 0;
    for (const d of dem) {
      if (listing.diet === 'nonveg' && d.diet === 'veg') continue;
      const remaining = Math.max(0, d.quantity - (d.fulfilledToday || 0));
      if (remaining <= 0) continue;
      const fill = Math.min(1, remaining / listing.quantity);
      const labelBonus = listing.mealType && d.label === listing.mealType ? 0.5 : 0;
      demandScore = Math.max(demandScore, 0.5 + 0.5 * fill + labelBonus);
    }
    out.push({ org, km, demandScore });
  }
  out.sort((a, b) => b.demandScore - a.demandScore || a.km - b.km);
  return out;
}

// Rank online collectors who can reach the giver and still deliver before safe-until.
export function rankCollectors(listing, collectors, orgPos, busyIds, excludeIds = [], now = Date.now()) {
  const out = [];
  for (const c of collectors) {
    if (!c.online || !c.verified) continue;
    if (busyIds.includes(c.id) || excludeIds.includes(c.id)) continue;
    const kmToGiver = haversineKm(c, listing.pickup);
    const kmToOrg = orgPos ? haversineKm(listing.pickup, orgPos) : 0;
    const totalMin = etaMinutes(kmToGiver) + 5 + etaMinutes(kmToOrg);
    const minutesLeft = minutesBetween(now, listing.safeUntil);
    if (totalMin > minutesLeft) continue;
    out.push({ collector: c, kmToGiver, kmToOrg, totalMin });
  }
  out.sort((a, b) => a.kmToGiver - b.kmToGiver || b.collector.rating - a.collector.rating);
  return out;
}

export function quantityMismatch(expected, actual) {
  if (!(expected > 0)) return 0;
  return Math.abs(expected - actual) / expected;
}

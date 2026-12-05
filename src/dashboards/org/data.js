import { etaMinutes } from '../../store/engine';
import { statsFor } from '../../store/store';

export function etaFor(t, now) {
  if (t.arrivedDropAt) return 0;
  const elapsed = Math.floor((now - (t.pickedAt || t.acceptedAt)) / 60000);
  if (t.pickedAt) return Math.max(1, etaMinutes(t.kmToOrg || 0) - elapsed);
  return Math.max(1, etaMinutes(t.kmToGiver || 0) + 5 + etaMinutes(t.kmToOrg || 0) - elapsed);
}

// Derive everything the dashboard needs for one organisation from the store state.
export function buildOrgData(state, orgId) {
  const org = state.orgs.find((o) => o.id === orgId);
  const listingOf = (id) => state.listings.find((l) => l.id === id);
  const giverOf = (id) => state.givers.find((g) => g.id === id);
  const collectorOf = (id) => state.collectors.find((c) => c.id === id);
  const demands = state.demands.filter((x) => x.orgId === orgId);
  const offers = state.offers.filter((o) => o.kind === 'org' && o.targetId === orgId && o.status === 'pending');
  const pastOffers = state.offers.filter((o) => o.kind === 'org' && o.targetId === orgId && o.status !== 'pending').slice(0, 6);
  const mine = state.tasks.filter((t) => t.orgId === orgId && !t.cancelled);
  const openTasks = mine.filter((t) => !t.deliveredAt);
  const receivable = openTasks.filter((t) => t.pickedAt);
  const deliveredTasks = mine.filter((t) => t.deliveredAt).sort((a, b) => b.deliveredAt - a.deliveredAt);
  const incomingQty = openTasks.reduce((a, t) => a + (t.quantity || 0), 0);
  const remaining = Math.max(0, (org?.dailyIntake || 0) - (org?.receivedToday || 0) - incomingQty);
  const myListingIds = new Set(state.listings.filter((l) => l.orgId === orgId).map((l) => l.id));

  // response time = offer.sent -> offer.accepted for this organisation
  const gaps = [];
  for (const e of state.events) {
    if (e.type !== 'offer.accepted' || e.kind !== 'org' || e.by !== orgId) continue;
    const sent = state.events.find((x) => x.type === 'offer.sent' && x.kind === 'org' && x.to === orgId && x.listingId === e.listingId && x.at <= e.at);
    if (sent) gaps.push((e.at - sent.at) / 1000);
  }
  const responseSec = gaps.length ? Math.round(gaps.reduce((a, b) => a + b, 0) / gaps.length) : null;

  return {
    org, listingOf, giverOf, collectorOf, demands, offers, pastOffers, openTasks, receivable, deliveredTasks,
    incomingQty, remaining, myListingIds, responseSec, stats: statsFor(state, { orgId }),
  };
}

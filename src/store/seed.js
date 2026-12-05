// Seed data, relative to "now" so the demo always looks live. Bengaluru coordinates.
const MIN = 60000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

export function buildSeed(now = Date.now()) {
  const givers = [
    { id: 'g1', name: 'Spice Route Restaurant', type: 'Restaurant', area: 'Indiranagar', address: '12, 100 Feet Rd, Indiranagar', lat: 12.9784, lng: 77.6408, licence: 'FSSAI 11223344556677', phone: '+91 98450 11201', hours: '11:00 - 23:00', verified: true, trust: 96 },
    { id: 'g2', name: 'Royal Banquets & Catering', type: 'Caterer', area: 'Koramangala', address: '5th Block, Koramangala', lat: 12.9352, lng: 77.6245, licence: 'FSSAI 22334455667788', phone: '+91 98450 11202', hours: '08:00 - 22:00', verified: true, trust: 91 },
    { id: 'g3', name: 'Threadworks Textile Unit', type: 'Textile unit', area: 'Peenya', address: 'Peenya Industrial Area, 2nd Stage', lat: 13.0285, lng: 77.5197, licence: 'GST 29ABCDE1234F1Z5', phone: '+91 98450 11203', hours: '09:00 - 18:00', verified: true, trust: 88 },
    { id: 'g4', name: 'Green Leaf Cafe', type: 'Restaurant', area: 'JP Nagar', address: '6th Phase, JP Nagar', lat: 12.9063, lng: 77.5857, licence: 'FSSAI pending', phone: '+91 98450 11204', hours: '10:00 - 22:00', verified: false, trust: 70 },
  ];

  const orgs = [
    { id: 'o1', name: 'Asha Night Shelter', type: 'Shelter', area: 'HSR Layout', address: '27th Main, HSR Layout', lat: 12.9116, lng: 77.6474, registration: 'KA/NGO/2011/0412', contact: 'Sister Mary', phone: '+91 98450 22201', verified: true, categories: ['cooked', 'packaged'], vegOnly: false, avoidAllergens: [], dailyIntake: 150, receivedToday: 0, storage: 'Dry + cold', peopleCapacity: 120 },
    { id: 'o2', name: 'Little Hearts Orphanage', type: 'Orphanage', area: 'Jayanagar', address: '4th T Block, Jayanagar', lat: 12.9250, lng: 77.5938, registration: 'KA/NGO/2008/0187', contact: 'Mr. Venkatesh', phone: '+91 98450 22202', verified: true, categories: ['cooked', 'packaged'], vegOnly: true, avoidAllergens: ['nuts'], dailyIntake: 90, receivedToday: 0, storage: 'Dry', peopleCapacity: 70 },
    { id: 'o3', name: 'Annapurna Donation Centre', type: 'Donation centre', area: 'Whitefield', address: 'ITPL Main Rd, Whitefield', lat: 12.9698, lng: 77.7500, registration: 'KA/NGO/2015/0933', contact: 'Ms. Lakshmi', phone: '+91 98450 22203', verified: true, categories: ['cooked', 'packaged', 'fabric', 'garments'], vegOnly: false, avoidAllergens: [], dailyIntake: 200, receivedToday: 0, storage: 'Dry + cold', peopleCapacity: 180 },
    { id: 'o4', name: 'Sunrise Children Home', type: 'Orphanage', area: 'Yelahanka', address: 'Yelahanka New Town', lat: 13.1007, lng: 77.5963, registration: 'Pending review', contact: 'Ms. Rekha', phone: '+91 98450 22204', verified: false, categories: ['cooked'], vegOnly: true, avoidAllergens: [], dailyIntake: 60, receivedToday: 0, storage: 'Dry', peopleCapacity: 45 },
  ];

  const collectors = [
    { id: 'c1', name: 'Raghavendra Rao', vehicle: 'Bike', plate: 'KA-01-HX-2210', phone: '+91 98450 33301', lat: 12.9719, lng: 77.6412, online: true, rating: 4.8, verified: true, trust: 97, completed: 214 },
    { id: 'c2', name: 'Imran Pasha', vehicle: 'Auto', plate: 'KA-03-AB-7781', phone: '+91 98450 33302', lat: 12.9345, lng: 77.6101, online: true, rating: 4.6, verified: true, trust: 93, completed: 148 },
    { id: 'c3', name: 'Divya Nair', vehicle: 'Scooter', plate: 'KA-05-MN-1934', phone: '+91 98450 33303', lat: 12.9141, lng: 77.6370, online: false, rating: 4.9, verified: true, trust: 99, completed: 301 },
    { id: 'c4', name: 'Sandeep Kumar', vehicle: 'Bike', plate: 'KA-02-ZZ-5521', phone: '+91 98450 33304', lat: 12.99, lng: 77.59, online: false, rating: 0, verified: false, trust: 70, completed: 0 },
  ];

  const demands = [
    { id: 'd1', orgId: 'o1', category: 'cooked', quantity: 80, windowStart: '19:00', windowEnd: '21:00', diet: 'any', allergenFree: [], active: true, fulfilledToday: 0, label: 'Dinner' },
    { id: 'd2', orgId: 'o2', category: 'cooked', quantity: 50, windowStart: '12:00', windowEnd: '14:00', diet: 'veg', allergenFree: ['nuts'], active: true, fulfilledToday: 0, label: 'Lunch' },
    { id: 'd3', orgId: 'o3', category: 'packaged', quantity: 120, windowStart: '10:00', windowEnd: '18:00', diet: 'any', allergenFree: [], active: true, fulfilledToday: 0, label: 'Packaged meals' },
  ];

  // Past deliveries so dashboards are never empty.
  const past = [
    { gid: 'g1', oid: 'o1', cid: 'c1', qty: 36, days: 1, km: 6.1, desc: 'Veg biryani and raita', people: 34 },
    { gid: 'g2', oid: 'o3', cid: 'c2', qty: 120, days: 2, km: 11.4, desc: 'Wedding buffet leftovers', people: 112 },
    { gid: 'g1', oid: 'o2', cid: 'c3', qty: 28, days: 2, km: 7.9, desc: 'Lunch thali', people: 28 },
    { gid: 'g2', oid: 'o1', cid: 'c1', qty: 64, days: 3, km: 5.0, desc: 'Corporate lunch surplus', people: 60 },
    { gid: 'g1', oid: 'o1', cid: 'c2', qty: 42, days: 4, km: 6.1, desc: 'Dinner buffet leftovers', people: 40 },
    { gid: 'g2', oid: 'o2', cid: 'c3', qty: 45, days: 5, km: 4.2, desc: 'Veg meals, sealed trays', people: 45 },
    { gid: 'g1', oid: 'o3', cid: 'c1', qty: 30, days: 6, km: 12.0, desc: 'Packaged sandwiches', people: 30 },
  ];

  const listings = [];
  const tasks = [];
  const payouts = [];
  const proofs = [];
  past.forEach((p, i) => {
    const posted = now - p.days * DAY - (i % 3) * HOUR - 2 * HOUR;
    const lid = `L-P${i + 1}`;
    const tid = `T-P${i + 1}`;
    const g = givers.find((x) => x.id === p.gid);
    const pickedAt = posted + (14 + i * 3) * MIN;
    const deliveredAt = pickedAt + (28 + i * 2) * MIN;
    const collectorPay = Math.min(300, Math.round((25 + 8 * p.km) * 1.4));
    const giverReward = Math.round(1.5 * p.qty * 100) / 100;
    const platformFee = Math.round(0.1 * (collectorPay + giverReward) * 100) / 100;
    listings.push({
      id: lid, giverId: p.gid, category: 'cooked', description: p.desc, quantity: p.qty, unit: 'meals',
      diet: 'veg', allergens: [], cookedAt: posted - HOUR, safeUntil: posted + 3 * HOUR, postedAt: posted,
      pickup: { lat: g.lat, lng: g.lng, address: g.address }, notes: '', photo: null, status: 'PAID',
      orgId: p.oid, taskId: tid, flag: null, attempts: 0,
    });
    tasks.push({
      id: tid, listingId: lid, collectorId: p.cid, orgId: p.oid, giverId: p.gid, quantity: p.qty,
      otp1Hash: null, otp2Hash: null, otp1Shown: null, otp2Shown: null,
      acceptedAt: posted + 6 * MIN, arrivedPickupAt: pickedAt - 2 * MIN, pickedAt, arrivedDropAt: deliveredAt - 2 * MIN, deliveredAt,
      pickedQty: p.qty, deliveredQty: p.qty, peopleServed: p.people, km: p.km, etaMin: 14,
    });
    proofs.push({ id: `P-P${i + 1}a`, taskId: tid, type: 'pickup', photo: null, quantity: p.qty, at: pickedAt });
    proofs.push({ id: `P-P${i + 1}b`, taskId: tid, type: 'delivery', photo: null, quantity: p.qty, at: deliveredAt, note: '' });
    payouts.push({
      id: `PAY-P${i + 1}`, taskId: tid, collectorId: p.cid, giverId: p.gid, collectorPay, giverReward, platformFee,
      sponsorCost: Math.round((collectorPay + giverReward + platformFee) * 100) / 100, meals: p.qty, status: 'PAID', at: deliveredAt + 2 * MIN,
    });
  });

  return {
    version: 1,
    seq: 1,
    givers, orgs, collectors, demands,
    listings, tasks, offers: [], proofs, payouts,
    ratings: [
      { id: 'R1', taskId: 'T-P1', fromId: 'o1', toId: 'g1', score: 5, note: 'Fresh and well packed' },
      { id: 'R2', taskId: 'T-P2', fromId: 'o3', toId: 'c2', score: 5, note: 'Very punctual' },
    ],
    disputes: [],
    urgentRequests: [],
    notifications: [],
    events: [],
    sponsor: { name: 'Meridian CSR Fund', committed: 50000, used: payouts.reduce((s, p) => s + p.sponsorCost, 0) },
    autoAccept: { o1: false, o2: false, o3: false },
  };
}

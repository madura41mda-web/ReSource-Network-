# Supabase setup

## 1. Create the database
1. Create a project at supabase.com.
2. Open **SQL Editor**, paste all of `schema.sql`, and click **Run**. It can be re-run safely.

## 2. Connect the app
Add to `.env` (Project Settings > API):

```
VITE_SUPABASE_URL=https://<project>.supabase.co
VITE_SUPABASE_ANON_KEY=<anon public key>
```

Use only the anon key in the browser. Never ship the service role key.

## 3. Sign up with a role
The signup trigger reads the role from user metadata and creates the matching row
(`givers`, `orgs`, `collectors` or `sponsors`):

```js
supabase.auth.signUp({
  email, password,
  options: { data: { role: 'giver', name: 'Spice Route', phone, address, lat, lng } },
});
```

Roles: `giver`, `org`, `collector`, `sponsor`. Anything else becomes `giver`.
`admin` cannot be self-assigned. After signing up, run in the SQL editor:

```sql
update profiles set role = 'admin' where id = (select id from auth.users where email = 'you@example.com');
```

## What is included
- When `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are present, the app uses Supabase Auth and the live tables automatically. `@demo.in` accounts continue to use the local demo workspace.
- Tables for every store entity, with row level security on all of them.
- Giver and organisation accounts are active after signup; collectors are added and confirmed by their organisation. Users cannot change their own `verified`, `trust` or role.
- `compute_commission`, `haversine_km`, `quantity_mismatch` match `src/store/engine.js`.
- Daily payout caps (1500 collector, 3000 giver) hold excess payouts as `HELD_CAP`.
- Proofs are append-only. A pickup quantity more than 15% off opens a dispute.
- Realtime is enabled on listings, offers, tasks, proofs, payouts, notifications.
- Offer flow: posting inserts a listing (`POSTED`) and an `offers` row (`kind='org'`, `org_id`, `status='pending'`, `expires_at`). The listing becomes `MATCHED` only when that offer is set to `accepted` (trigger `offers_on_org_response`). Declined or expired offers leave it `POSTED` for the next org. Subscribe to `offers` filtered by `org_id` for the org's live Incoming offers.
- The `live_network_handoff_and_settlement` migration adds the org offer visibility policy, collector offer handoff, task creation on collector acceptance, listing progress triggers, and payout settlement after delivery proof.
- Private storage buckets `listing-photos` and `proof-photos` (upload to `<user id>/<file>`).

## Known gaps
- The browser currently performs candidate ranking and writes the selected offer. Move matching and OTP verification to Edge Functions before production or real money is involved.
- The prototype stores the short-lived handoff code beside its hash so all participants can see the code in the UI. Replace `otp1_code` / `otp2_code` with a server-mediated verification flow before production.
- Photo inputs still need a storage upload adapter; the database already has the private buckets and RLS policies ready.
- Turn on email confirmation in Auth settings for production.

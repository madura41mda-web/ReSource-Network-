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
- Tables for every store entity, with row level security on all of them.
- Users cannot change their own `verified`, `trust` or role. Admins approve accounts.
- `compute_commission`, `haversine_km`, `quantity_mismatch` match `src/store/engine.js`.
- Daily payout caps (1500 collector, 3000 giver) hold excess payouts as `HELD_CAP`.
- Proofs are append-only. A pickup quantity more than 15% off opens a dispute.
- Realtime is enabled on listings, offers, tasks, proofs, payouts, notifications.
- Private storage buckets `listing-photos` and `proof-photos` (upload to `<user id>/<file>`).

## Known gaps
- Not tested against a live Postgres here. If the editor reports an error, send it to me.
- Matching, OTP checks and payouts still run in the browser. Move them to Edge Functions
  before real money is involved (`otp_hash` is ready for that).
- Turn on email confirmation in Auth settings for production.

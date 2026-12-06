-- ReSource Network: Supabase / Postgres schema.
-- Paste into the Supabase SQL editor and run once. Safe to re-run.
-- Sections: 1 enums, 2 tables, 3 helpers, 4 business rules, 5 triggers, 6 RLS, 7 views, 8 realtime+storage, 9 seed.

create extension if not exists pgcrypto;

-- ===== 1. Enums =====
do $$ begin create type app_role as enum ('giver','org','collector','sponsor','admin'); exception when duplicate_object then null; end $$;
do $$ begin create type listing_status as enum ('POSTED','MATCHED','ACCEPTED','ESCALATED','PICKED_UP','DELIVERED','VERIFIED','PAID','EXPIRED','CANCELLED','DISPUTED'); exception when duplicate_object then null; end $$;
do $$ begin create type item_category as enum ('cooked','packaged','fabric','garments'); exception when duplicate_object then null; end $$;
do $$ begin create type offer_kind as enum ('org','collector'); exception when duplicate_object then null; end $$;
do $$ begin create type offer_status as enum ('pending','accepted','declined','expired'); exception when duplicate_object then null; end $$;
do $$ begin create type payout_status as enum ('PAID','HELD_CAP','REJECTED'); exception when duplicate_object then null; end $$;

-- ===== 2. Tables =====
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role app_role not null default 'giver',
  full_name text,
  phone text,
  created_at timestamptz not null default now()
);

create table if not exists givers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete set null,
  name text not null, type text, area text, address text,
  lat double precision, lng double precision,
  licence text, phone text, hours text,
  verified boolean not null default true,
  trust int not null default 70 check (trust between 0 and 100),
  created_at timestamptz not null default now()
);

create table if not exists orgs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete set null,
  name text not null, type text, area text, address text,
  lat double precision, lng double precision,
  registration text, contact text, phone text,
  verified boolean not null default true,
  categories item_category[] not null default '{cooked}',
  veg_only boolean not null default false,
  avoid_allergens text[] not null default '{}',
  daily_intake int not null default 100 check (daily_intake >= 0),
  received_today int not null default 0,
  storage text, people_capacity int,
  auto_accept boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists collectors (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete set null,
  org_id uuid references orgs(id) on delete set null,
  name text not null, vehicle text, plate text, phone text,
  lat double precision, lng double precision,
  online boolean not null default false,
  rating numeric(2,1) not null default 0,
  verified boolean not null default false,
  trust int not null default 70 check (trust between 0 and 100),
  completed int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists sponsors (
  id uuid primary key default gen_random_uuid(),
  user_id uuid unique references auth.users(id) on delete set null,
  name text not null,
  committed numeric(12,2) not null default 0,
  used numeric(12,2) not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists demands (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  category item_category not null,
  quantity int not null check (quantity > 0),
  window_start time, window_end time,
  diet text not null default 'any' check (diet in ('any','veg','nonveg')),
  allergen_free text[] not null default '{}',
  active boolean not null default true,
  fulfilled_today int not null default 0,
  label text,
  created_at timestamptz not null default now()
);

create table if not exists listings (
  id uuid primary key default gen_random_uuid(),
  giver_id uuid not null references givers(id) on delete cascade,
  org_id uuid references orgs(id),
  task_id uuid,
  category item_category not null,
  description text not null check (char_length(description) >= 3),
  quantity numeric not null check (quantity > 0),
  unit text not null default 'meals',
  diet text not null default 'veg' check (diet in ('veg','nonveg')),
  allergens text[] not null default '{}',
  cooked_at timestamptz,
  safe_until timestamptz not null,
  posted_at timestamptz not null default now(),
  meal_type text,
  pickup_lat double precision, pickup_lng double precision, pickup_address text,
  notes text, photo_path text,
  status listing_status not null default 'POSTED',
  flag text,
  excluded_orgs uuid[] not null default '{}',
  collector_attempts uuid[] not null default '{}',
  constraint safe_after_post check (safe_until > posted_at)
);

create table if not exists tasks (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references listings(id) on delete cascade,
  collector_id uuid not null references collectors(id),
  org_id uuid not null references orgs(id),
  giver_id uuid not null references givers(id),
  quantity numeric not null,
  otp1_hash text, otp2_hash text,
  otp1_expires_at timestamptz, otp2_expires_at timestamptz,
  accepted_at timestamptz not null default now(),
  arrived_pickup_at timestamptz, picked_at timestamptz,
  arrived_drop_at timestamptz, delivered_at timestamptz,
  picked_qty numeric, delivered_qty numeric, people_served int,
  km numeric, km_to_giver numeric, km_to_org numeric, eta_min int,
  cancelled boolean not null default false
);
-- Prototype-only delivery handoff codes. Replace with an Edge Function that returns
-- the code only to the intended participant before production use.
alter table tasks add column if not exists otp1_code text;
alter table tasks add column if not exists otp2_code text;
do $$ begin
  alter table listings add constraint listings_task_fk foreign key (task_id) references tasks(id) on delete set null;
exception when duplicate_object then null; end $$;

create table if not exists offers (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references listings(id) on delete cascade,
  kind offer_kind not null,
  target_id uuid not null,               -- orgs.id or collectors.id depending on kind
  status offer_status not null default 'pending',
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '180 seconds',
  km numeric, km_to_giver numeric, km_to_org numeric,
  demand_score numeric, collector_pay numeric,
  auto_accepted boolean not null default false,
  reason text
);

create table if not exists proofs (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references tasks(id) on delete cascade,
  type text not null check (type in ('pickup','delivery')),
  photo_path text, quantity numeric, note text,
  created_at timestamptz not null default now()
);

create table if not exists payouts (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null unique references tasks(id),
  collector_id uuid not null references collectors(id),
  giver_id uuid not null references givers(id),
  collector_pay numeric(10,2) not null,
  giver_reward numeric(10,2) not null,
  platform_fee numeric(10,2) not null,
  sponsor_cost numeric(10,2) not null,
  urgency numeric(4,2), meals numeric,
  status payout_status not null default 'PAID',
  created_at timestamptz not null default now()
);

create table if not exists ratings (
  id uuid primary key default gen_random_uuid(),
  task_id uuid references tasks(id) on delete cascade,
  from_id uuid not null, to_id uuid not null,
  score int not null check (score between 1 and 5),
  note text,
  created_at timestamptz not null default now()
);

create table if not exists disputes (
  id uuid primary key default gen_random_uuid(),
  task_id uuid references tasks(id) on delete cascade,
  listing_id uuid references listings(id) on delete cascade,
  raised_by text not null,
  reason text,
  status text not null default 'open' check (status in ('open','resolved')),
  outcome text check (outcome in ('release','cancel')),
  created_at timestamptz not null default now()
);

create table if not exists urgent_requests (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references orgs(id) on delete cascade,
  category item_category not null default 'cooked',
  quantity int not null check (quantity > 0),
  created_at timestamptz not null default now()
);

create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type text, title text, body text,
  listing_id uuid references listings(id) on delete set null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists events (
  id uuid primary key default gen_random_uuid(),
  type text not null,
  data jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create index if not exists listings_giver_idx on listings(giver_id, status);
create index if not exists listings_org_idx on listings(org_id, status);
create index if not exists tasks_collector_idx on tasks(collector_id);
create index if not exists tasks_org_idx on tasks(org_id);
create index if not exists offers_target_idx on offers(target_id, status);
create index if not exists notifications_user_idx on notifications(user_id, read, created_at desc);
create index if not exists proofs_task_idx on proofs(task_id);

-- ===== 3. Role helpers (security definer so RLS policies can call them) =====
create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as
$$ select exists (select 1 from profiles where id = auth.uid() and role = 'admin') $$;

create or replace function my_giver_id() returns uuid
language sql stable security definer set search_path = public as
$$ select id from givers where user_id = auth.uid() $$;

create or replace function my_org_id() returns uuid
language sql stable security definer set search_path = public as
$$ select id from orgs where user_id = auth.uid() $$;

create or replace function my_collector_id() returns uuid
language sql stable security definer set search_path = public as
$$ select id from collectors where user_id = auth.uid() $$;

-- Cross-table RLS checks live outside the exposed public schema so listings and
-- offers do not recursively invoke one another's policies.
create schema if not exists private;
revoke all on schema private from public;

create or replace function private.is_my_giver_listing(p_listing_id uuid)
returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.listings l
    where l.id = $1 and l.giver_id = public.my_giver_id()
  )
$$;

create or replace function private.is_my_org_listing(p_listing_id uuid)
returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.listings l
    where l.id = $1 and l.org_id = public.my_org_id()
  )
$$;

create or replace function private.has_org_offer_for_listing(p_listing_id uuid)
returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.offers o
    where o.listing_id = $1
      and (o.org_id = public.my_org_id()
        or (o.kind = 'org'::public.offer_kind and o.target_id = public.my_org_id()))
  )
$$;

create or replace function private.is_my_collector_listing(p_listing_id uuid)
returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.offers o
    where o.listing_id = $1
      and o.kind = 'collector'::public.offer_kind
      and o.target_id = public.my_collector_id()
  ) or exists (
    select 1 from public.tasks t
    where t.listing_id = $1 and t.collector_id = public.my_collector_id()
  )
$$;

grant usage on schema private to authenticated;
grant execute on function private.is_my_giver_listing(uuid) to authenticated;
grant execute on function private.is_my_org_listing(uuid) to authenticated;
grant execute on function private.has_org_offer_for_listing(uuid) to authenticated;
grant execute on function private.is_my_collector_listing(uuid) to authenticated;

-- ===== 4. Business rules (mirror src/store/engine.js) =====
create or replace function haversine_km(lat1 float8, lng1 float8, lat2 float8, lng2 float8)
returns numeric language sql immutable as $$
  select round((6371 * 2 * asin(sqrt(
    power(sin(radians(lat2 - lat1) / 2), 2) +
    cos(radians(lat1)) * cos(radians(lat2)) * power(sin(radians(lng2 - lng1) / 2), 2)
  )) * 1.3)::numeric, 1)
$$;

create or replace function compute_commission(minutes_left numeric, km numeric, verified_meals numeric, is_food boolean default true)
returns table (urgency numeric, collector_pay numeric, giver_reward numeric, platform_fee numeric, sponsor_cost numeric)
language plpgsql immutable as $$
declare u numeric; cp numeric; gr numeric; pf numeric;
begin
  u  := 1 + (1 - greatest(0, least(240, minutes_left)) / 240);
  cp := least(300, round((25 + 8 * km) * u));
  gr := case when is_food then round(1.5 * verified_meals, 2) else 0 end;
  pf := round(0.1 * (cp + gr), 2);
  return query select round(u, 2), cp, gr, pf, round(cp + gr + pf, 2);
end $$;

create or replace function quantity_mismatch(expected numeric, actual numeric)
returns numeric language sql immutable as
$$ select case when expected > 0 then abs(expected - actual) / expected else 0 end $$;

-- 4-digit OTP check against stored hash (hash = sha256(task_id || ':' || otp)); call from an Edge Function or RPC.
create or replace function otp_hash(task uuid, otp text) returns text
language sql immutable as $$ select encode(digest(task::text || ':' || otp, 'sha256'), 'hex') $$;

-- Payout caps: collector 1500/day, giver 3000/day. Over the cap, the payout is held for admin review.
create or replace function enforce_payout_cap() returns trigger
language plpgsql security definer set search_path = public as $$
declare c_total numeric; g_total numeric;
begin
  select coalesce(sum(collector_pay),0) into c_total from payouts
    where collector_id = new.collector_id and status = 'PAID' and created_at >= date_trunc('day', now());
  select coalesce(sum(giver_reward),0) into g_total from payouts
    where giver_id = new.giver_id and status = 'PAID' and created_at >= date_trunc('day', now());
  if c_total + new.collector_pay > 1500 or g_total + new.giver_reward > 3000 then
    new.status := 'HELD_CAP';
  end if;
  return new;
end $$;

drop trigger if exists payouts_cap on payouts;
create trigger payouts_cap before insert on payouts for each row execute function enforce_payout_cap();

-- Add sponsor spend when a payout is PAID.
create or replace function bump_sponsor_used() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'PAID' and (tg_op = 'INSERT' or old.status is distinct from 'PAID') then
    update sponsors set used = used + new.sponsor_cost
      where id = (select id from sponsors order by created_at limit 1);
  end if;
  return new;
end $$;
drop trigger if exists payouts_sponsor on payouts;
create trigger payouts_sponsor after insert or update of status on payouts for each row execute function bump_sponsor_used();

-- Proofs are append-only.
create or replace function proofs_immutable() returns trigger
language plpgsql as $$ begin raise exception 'proofs are append-only'; end $$;
drop trigger if exists proofs_no_update on proofs;
create trigger proofs_no_update before update or delete on proofs for each row execute function proofs_immutable();

-- Auto-dispute when picked quantity is >15% off the listed quantity.
create or replace function check_pickup_mismatch() returns trigger
language plpgsql security definer set search_path = public as $$
declare exp numeric;
begin
  if new.type = 'pickup' then
    select quantity into exp from tasks where id = new.task_id;
    if quantity_mismatch(exp, new.quantity) > 0.15 then
      insert into disputes (task_id, listing_id, raised_by, reason)
        select t.id, t.listing_id, 'system', format('Pickup quantity %s vs listed %s', new.quantity, exp)
        from tasks t where t.id = new.task_id;
      update listings set status = 'DISPUTED' where id = (select listing_id from tasks where id = new.task_id);
    end if;
  end if;
  return new;
end $$;
drop trigger if exists proofs_mismatch on proofs;
create trigger proofs_mismatch after insert on proofs for each row execute function check_pickup_mismatch();

-- Keep collector rating in sync with ratings.
create or replace function refresh_collector_rating() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update collectors set rating = (select round(avg(score)::numeric, 1) from ratings where to_id = new.to_id)
    where id = new.to_id;
  return new;
end $$;
drop trigger if exists ratings_refresh on ratings;
create trigger ratings_refresh after insert on ratings for each row execute function refresh_collector_rating();

-- ===== 5. Signup trigger: auth.users -> profiles + role row =====
-- The client passes the role in signUp options.data: { role: 'giver' | 'org' | 'collector' | 'sponsor', name, phone, ... }.
-- 'admin' can never be self-assigned; promote with: update profiles set role='admin' where id='<uuid>';
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare r app_role; m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
        nm text := coalesce(m->>'name', split_part(new.email, '@', 1));
begin
  r := case m->>'role' when 'org' then 'org' when 'collector' then 'collector' when 'sponsor' then 'sponsor' else 'giver' end;
  insert into profiles (id, role, full_name, phone) values (new.id, r, nm, m->>'phone') on conflict (id) do nothing;
  if r = 'giver' then
    insert into givers (user_id, name, type, area, address, lat, lng, licence, phone, hours)
    values (new.id, nm, m->>'type', m->>'area', m->>'address', (m->>'lat')::float8, (m->>'lng')::float8, m->>'licence', m->>'phone', m->>'hours')
    on conflict (user_id) do nothing;
  elsif r = 'org' then
    insert into orgs (user_id, name, type, area, address, lat, lng, registration, contact, phone)
    values (new.id, nm, m->>'type', m->>'area', m->>'address', (m->>'lat')::float8, (m->>'lng')::float8, m->>'registration', m->>'contact', m->>'phone')
    on conflict (user_id) do nothing;
  elsif r = 'collector' then
    insert into collectors (user_id, name, vehicle, plate, phone)
    values (new.id, nm, m->>'vehicle', m->>'plate', m->>'phone')
    on conflict (user_id) do nothing;
  else
    insert into sponsors (user_id, name) values (new.id, nm) on conflict (user_id) do nothing;
  end if;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function handle_new_user();

-- Users must not self-verify or edit trust/rating/role-bearing columns.
create or replace function guard_protected_columns() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if is_admin() or auth.uid() is null then return new; end if;
  new.verified := old.verified;
  new.trust := old.trust;
  new.user_id := old.user_id;
  return new;
end $$;
drop trigger if exists givers_guard on givers;
create trigger givers_guard before update on givers for each row execute function guard_protected_columns();
drop trigger if exists collectors_guard on collectors;
create trigger collectors_guard before update on collectors for each row execute function guard_protected_columns();

create or replace function guard_org_columns() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if is_admin() or auth.uid() is null then return new; end if;
  new.verified := old.verified;
  new.user_id := old.user_id;
  return new;
end $$;
drop trigger if exists orgs_guard on orgs;
create trigger orgs_guard before update on orgs for each row execute function guard_org_columns();

-- ===== 6. Row level security =====
do $$ declare t text; begin
  foreach t in array array['profiles','givers','orgs','collectors','sponsors','demands','listings','tasks','offers',
                           'proofs','payouts','ratings','disputes','urgent_requests','notifications','events']
  loop execute format('alter table %I enable row level security', t); end loop;
end $$;

-- profiles
drop policy if exists profiles_read on profiles;
create policy profiles_read on profiles for select using (id = auth.uid() or is_admin());
drop policy if exists profiles_update on profiles;
create policy profiles_update on profiles for update using (id = auth.uid()) with check (id = auth.uid() and role = (select role from profiles where id = auth.uid()));

-- givers / orgs / collectors: owner + admin full; others use the *_public views (no phone numbers).
drop policy if exists givers_own on givers;
create policy givers_own on givers for all using (user_id = auth.uid() or is_admin()) with check (user_id = auth.uid() or is_admin());
drop policy if exists givers_task_read on givers;
create policy givers_task_read on givers for select using (id in (select giver_id from tasks where org_id = my_org_id() or collector_id = my_collector_id()));

drop policy if exists orgs_own on orgs;
create policy orgs_own on orgs for all using (user_id = auth.uid() or is_admin()) with check (user_id = auth.uid() or is_admin());
drop policy if exists orgs_task_read on orgs;
create policy orgs_task_read on orgs for select using (id in (select org_id from tasks where giver_id = my_giver_id() or collector_id = my_collector_id()));

drop policy if exists collectors_own on collectors;
create policy collectors_own on collectors for all using (user_id = auth.uid() or is_admin()) with check (user_id = auth.uid() or is_admin());
drop policy if exists collectors_org_manage on collectors;
create policy collectors_org_manage on collectors for all to authenticated
  using (org_id = my_org_id())
  with check (org_id = my_org_id() and user_id is null and verified = true);
drop policy if exists collectors_task_read on collectors;
create policy collectors_task_read on collectors for select using (id in (select collector_id from tasks where giver_id = my_giver_id() or org_id = my_org_id()));

drop policy if exists sponsors_own on sponsors;
create policy sponsors_own on sponsors for select using (user_id = auth.uid() or is_admin());
drop policy if exists sponsors_admin on sponsors;
create policy sponsors_admin on sponsors for all using (is_admin()) with check (is_admin());

-- demands: org manages own; any signed-in user can read (needed for matching)
drop policy if exists demands_read on demands;
create policy demands_read on demands for select using (auth.uid() is not null);
drop policy if exists demands_own on demands;
create policy demands_own on demands for all using (org_id = my_org_id() or is_admin()) with check (org_id = my_org_id() or is_admin());

-- listings
drop policy if exists listings_giver on listings;
create policy listings_giver on listings for all to authenticated
  using (giver_id = (select public.my_giver_id()) or (select public.is_admin()))
  with check (giver_id = (select public.my_giver_id()) or (select public.is_admin()));
drop policy if exists listings_org_read on listings;
create policy listings_org_read on listings for select to authenticated
  using (org_id = (select public.my_org_id()));
drop policy if exists listings_org_offer_read on listings;
create policy listings_org_offer_read on listings for select to authenticated
  using ((select private.has_org_offer_for_listing(id)));
drop policy if exists listings_collector_read on listings;
create policy listings_collector_read on listings for select to authenticated
  using ((select private.is_my_collector_listing(id)));
drop policy if exists listings_sponsor_read on listings;
create policy listings_sponsor_read on listings for select to authenticated
  using (exists (select 1 from sponsors where user_id = (select auth.uid())));

-- tasks: participants read; collector/giver/org may update their own task
drop policy if exists tasks_read on tasks;
create policy tasks_read on tasks for select using (collector_id = my_collector_id() or org_id = my_org_id() or giver_id = my_giver_id() or is_admin());
drop policy if exists tasks_insert on tasks;
create policy tasks_insert on tasks for insert with check (collector_id = my_collector_id() or is_admin());
drop policy if exists tasks_update on tasks;
create policy tasks_update on tasks for update using (collector_id = my_collector_id() or org_id = my_org_id() or giver_id = my_giver_id() or is_admin());

-- offers: target (org or collector) and the listing's giver can read; target responds
drop policy if exists offers_read on offers;
create policy offers_read on offers for select to authenticated using (
  target_id in (coalesce((select public.my_org_id()), '00000000-0000-0000-0000-000000000000'), coalesce((select public.my_collector_id()), '00000000-0000-0000-0000-000000000000'))
  or (select private.is_my_giver_listing(listing_id)) or (select public.is_admin()));
drop policy if exists offers_insert on offers;
create policy offers_insert on offers for insert to authenticated with check (
  (select private.is_my_giver_listing(listing_id))
  or (kind = 'collector' and org_id = (select public.my_org_id()) and (select private.is_my_org_listing(listing_id)))
  or (select public.is_admin())
);
drop policy if exists offers_update on offers;
create policy offers_update on offers for update to authenticated
  using (
    target_id in (coalesce((select public.my_org_id()), '00000000-0000-0000-0000-000000000000'), coalesce((select public.my_collector_id()), '00000000-0000-0000-0000-000000000000'))
    or (select private.is_my_giver_listing(listing_id)) or (select public.is_admin())
  )
  with check (
    target_id in (coalesce((select public.my_org_id()), '00000000-0000-0000-0000-000000000000'), coalesce((select public.my_collector_id()), '00000000-0000-0000-0000-000000000000'))
    or (select private.is_my_giver_listing(listing_id)) or (select public.is_admin())
  );

-- proofs: participants read and insert; never update/delete (trigger)
drop policy if exists proofs_read on proofs;
create policy proofs_read on proofs for select using (task_id in (select id from tasks) or is_admin());
drop policy if exists proofs_insert on proofs;
create policy proofs_insert on proofs for insert with check (task_id in (select id from tasks where collector_id = my_collector_id() or org_id = my_org_id()));

-- payouts: read own; writes via service role (Edge Function) or admin
drop policy if exists payouts_read on payouts;
create policy payouts_read on payouts for select using (collector_id = my_collector_id() or giver_id = my_giver_id() or is_admin()
  or exists (select 1 from sponsors where user_id = auth.uid()));
drop policy if exists payouts_admin on payouts;
create policy payouts_admin on payouts for all using (is_admin()) with check (is_admin());

-- ratings, disputes, urgent requests
drop policy if exists ratings_read on ratings;
create policy ratings_read on ratings for select using (auth.uid() is not null);
drop policy if exists ratings_insert on ratings;
create policy ratings_insert on ratings for insert with check (from_id in (coalesce(my_giver_id(), my_org_id(), my_collector_id())));

drop policy if exists disputes_read on disputes;
create policy disputes_read on disputes for select using (task_id in (select id from tasks) or is_admin());
drop policy if exists disputes_insert on disputes;
create policy disputes_insert on disputes for insert with check (task_id in (select id from tasks));
drop policy if exists disputes_admin on disputes;
create policy disputes_admin on disputes for update using (is_admin());

drop policy if exists urgent_read on urgent_requests;
create policy urgent_read on urgent_requests for select using (auth.uid() is not null);
drop policy if exists urgent_insert on urgent_requests;
create policy urgent_insert on urgent_requests for insert with check (org_id = my_org_id());

-- notifications: private to the user
drop policy if exists notif_own on notifications;
create policy notif_own on notifications for select using (user_id = auth.uid());
drop policy if exists notif_mark on notifications;
create policy notif_mark on notifications for update using (user_id = auth.uid());
drop policy if exists notif_insert on notifications;
create policy notif_insert on notifications for insert with check (auth.uid() is not null);

-- events: any signed-in user writes; admin reads
drop policy if exists events_insert on events;
create policy events_insert on events for insert with check (auth.uid() is not null);
drop policy if exists events_read on events;
create policy events_read on events for select using (is_admin());

-- ===== 7. Views =====
-- Public directory views (no phone/licence) so matching can see orgs and givers. Run as owner.
create or replace view orgs_public as
  select id, name, type, area, lat, lng, verified, categories, veg_only, avoid_allergens, daily_intake, received_today, auto_accept from orgs;
create or replace view givers_public as
  select id, name, type, area, lat, lng, verified, trust from givers;
create or replace view collectors_public as
  select id, name, vehicle, lat, lng, online, rating, verified, trust, completed from collectors;
grant select on orgs_public, givers_public, collectors_public to authenticated;

-- Impact figures per giver, org and collector. security_invoker keeps RLS in force.
create or replace view delivery_stats with (security_invoker = true) as
  select t.id as task_id, t.giver_id, t.org_id, t.collector_id, t.delivered_at,
         t.delivered_qty as meals, t.people_served,
         round(t.delivered_qty * 0.4) as weight_kg,
         p.collector_pay, p.giver_reward, p.sponsor_cost, p.status as payout_status
  from tasks t
  join listings l on l.id = t.listing_id and l.status in ('PAID','VERIFIED')
  left join payouts p on p.task_id = t.id
  where t.delivered_at is not null;

create or replace view sponsor_summary with (security_invoker = true) as
  select count(*) as deliveries,
         coalesce(sum(meals),0) as meals,
         coalesce(sum(people_served),0) as people,
         coalesce(sum(sponsor_cost) filter (where payout_status = 'PAID'),0) as spend,
         case when sum(meals) > 0 then round(sum(sponsor_cost) filter (where payout_status = 'PAID') / sum(meals), 2) else 0 end as cost_per_meal
  from delivery_stats;

-- ===== 8. Realtime and storage =====
do $$ declare t text; begin
  foreach t in array array['listings','offers','tasks','proofs','payouts','notifications','disputes','demands','collectors']
  loop
    begin execute format('alter publication supabase_realtime add table %I', t);
    exception when duplicate_object then null; when undefined_object then null; end;
  end loop;
end $$;

insert into storage.buckets (id, name, public) values
  ('listing-photos', 'listing-photos', false),
  ('proof-photos', 'proof-photos', false)
on conflict (id) do nothing;

-- Upload path convention: <auth.uid()>/<filename>. Photos are private; read via signed URLs.
drop policy if exists photos_upload on storage.objects;
create policy photos_upload on storage.objects for insert to authenticated
  with check (bucket_id in ('listing-photos','proof-photos') and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists photos_read on storage.objects;
create policy photos_read on storage.objects for select to authenticated
  using (bucket_id in ('listing-photos','proof-photos'));

-- ===== 9. Seed (optional) =====
-- Demo sponsor with no login attached. A sponsor user who signs up gets their own row.
insert into sponsors (name, committed)
select 'Meridian CSR Fund', 50000 where not exists (select 1 from sponsors);

-- Make yourself admin after signing up once:
--   update profiles set role = 'admin' where id = (select id from auth.users where email = 'you@example.com');

-- ===== Real-time offer flow: listing stays POSTED until the organisation accepts =====
-- offers.org_id: the organisation an 'org' offer is addressed to (same value as target_id for kind='org').
alter table offers add column if not exists org_id uuid references orgs(id) on delete cascade;
update offers set org_id = target_id where kind = 'org' and org_id is null;
create index if not exists offers_org_idx on offers(org_id, status);
create index if not exists offers_listing_idx on offers(listing_id, status);

create or replace function offers_sync_org() returns trigger language plpgsql as $$
begin
  if new.kind = 'org' and new.org_id is null then new.org_id := new.target_id; end if;
  return new;
end $$;
drop trigger if exists offers_sync_org_trg on offers;
create trigger offers_sync_org_trg before insert on offers for each row execute function offers_sync_org();

-- Listing moves POSTED -> MATCHED only when an org offer is accepted; a pending org offer leaves it POSTED.
create or replace function offers_on_org_response() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.kind = 'org' and new.status = 'accepted' and old.status is distinct from 'accepted' then
    update listings set status = 'MATCHED', org_id = coalesce(new.org_id, new.target_id)
     where id = new.listing_id and status in ('POSTED','ESCALATED');
  end if;
  return new;
end $$;
drop trigger if exists offers_on_org_response_trg on offers;
create trigger offers_on_org_response_trg after update of status on offers for each row execute function offers_on_org_response();

-- Make sure realtime carries offers and listings (idempotent).
do $$ declare t text; begin
  foreach t in array array['offers','listings'] loop
    begin execute format('alter publication supabase_realtime add table %I', t);
    exception when duplicate_object then null; when undefined_object then null; end;
  end loop;
end $$;
alter table offers replica identity full;
alter table listings replica identity full;

-- ===== 10. Live collector handoff and proof settlement =====
-- Accepting a collector offer creates the task in one transaction. This keeps
-- task creation out of the browser and lets all three participant views update
-- from the same source of truth.
create or replace function offers_on_collector_response() returns trigger
language plpgsql security definer set search_path = public as $$
declare l listings%rowtype; new_task_id uuid;
begin
  if new.kind = 'collector' and new.status = 'accepted' and old.status is distinct from 'accepted' then
    select * into l from listings where id = new.listing_id for update;
    if l.id is null or l.org_id is null then return new; end if;
    select id into new_task_id from tasks where listing_id = l.id and not cancelled limit 1;
    if new_task_id is null then
      insert into tasks (listing_id, collector_id, org_id, giver_id, quantity, km, km_to_giver, km_to_org, eta_min)
      values (l.id, new.target_id, l.org_id, l.giver_id, l.quantity,
              coalesce(new.km_to_giver, 0) + coalesce(new.km_to_org, 0),
              new.km_to_giver, new.km_to_org, greatest(3, round(coalesce(new.km_to_giver, 0) / 24 * 60)::int))
      returning id into new_task_id;
      update listings set status = 'ACCEPTED', task_id = new_task_id where id = l.id;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists offers_on_collector_response_trg on offers;
create trigger offers_on_collector_response_trg after update of status on offers for each row execute function offers_on_collector_response();

create or replace function tasks_sync_listing_progress() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.picked_at is not null and old.picked_at is null then
    update listings set status = 'PICKED_UP' where id = new.listing_id and status not in ('DISPUTED','CANCELLED');
  end if;
  if new.delivered_at is not null and old.delivered_at is null then
    update listings set status = 'DELIVERED' where id = new.listing_id and status not in ('DISPUTED','CANCELLED');
  end if;
  return new;
end $$;
drop trigger if exists tasks_sync_listing_progress_trg on tasks;
create trigger tasks_sync_listing_progress_trg after update of picked_at, delivered_at on tasks for each row execute function tasks_sync_listing_progress();

create or replace function settle_delivery_after_proof() returns trigger
language plpgsql security definer set search_path = public as $$
declare t tasks%rowtype; l listings%rowtype; c record; payout_status payout_status;
begin
  if new.type <> 'delivery' then return new; end if;
  select * into t from tasks where id = new.task_id;
  select * into l from listings where id = t.listing_id;
  if t.id is null or l.id is null or t.delivered_at is null then return new; end if;
  if exists (select 1 from disputes where task_id = t.id and status = 'open') then return new; end if;
  select * into c from compute_commission(
    greatest(0, extract(epoch from (l.safe_until - t.accepted_at)) / 60),
    coalesce(t.km, 0), coalesce(t.delivered_qty, 0), l.category in ('cooked','packaged')
  );
  insert into payouts (task_id, collector_id, giver_id, collector_pay, giver_reward, platform_fee, sponsor_cost, urgency, meals)
  values (t.id, t.collector_id, t.giver_id, c.collector_pay, c.giver_reward, c.platform_fee, c.sponsor_cost, c.urgency, t.delivered_qty)
  on conflict (task_id) do nothing
  returning status into payout_status;
  update listings
     set status = (case when coalesce(payout_status, 'PAID') = 'PAID' then 'PAID' else 'VERIFIED' end)::listing_status
   where id = l.id;
  update orgs set received_today = received_today + coalesce(t.delivered_qty, 0) where id = t.org_id;
  update collectors set completed = completed + 1 where id = t.collector_id;
  return new;
end $$;
drop trigger if exists proofs_settle_delivery on proofs;
create trigger proofs_settle_delivery after insert on proofs for each row execute function settle_delivery_after_proof();

-- ===== 11. Broadcast org offers (see migrations/20261206150000_broadcast_org_offers.sql) =====
-- Broadcast org offers: a listing is offered to every eligible organisation.
-- The first organisation to accept wins; the other pending org offers close.

-- Refuse a second org acceptance once the listing has been matched.
create or replace function offers_guard_org_accept() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.kind = 'org' and new.status = 'accepted' and old.status is distinct from 'accepted' then
    perform 1 from listings where id = new.listing_id and status in ('POSTED','ESCALATED') for update;
    if not found then
      raise exception 'This surplus was already accepted by another organisation.';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists offers_guard_org_accept_trg on offers;
create trigger offers_guard_org_accept_trg before update of status on offers
  for each row execute function offers_guard_org_accept();

-- After acceptance: mark the listing MATCHED and expire the sibling org offers.
create or replace function offers_on_org_response() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.kind = 'org' and new.status = 'accepted' and old.status is distinct from 'accepted' then
    update listings set status = 'MATCHED', org_id = coalesce(new.org_id, new.target_id)
     where id = new.listing_id and status in ('POSTED','ESCALATED');
    update offers set status = 'expired', reason = 'Accepted by another organisation'
     where listing_id = new.listing_id and kind = 'org' and status = 'pending' and id <> new.id;
  end if;
  return new;
end $$;
drop trigger if exists offers_on_org_response_trg on offers;
create trigger offers_on_org_response_trg after update of status on offers
  for each row execute function offers_on_org_response();

-- Make sure realtime carries every table the dashboards listen to (idempotent).
do $$ declare t text; begin
  foreach t in array array['listings','offers','tasks','proofs','payouts','notifications','disputes','demands','collectors'] loop
    begin execute format('alter publication supabase_realtime add table %I', t);
    exception when duplicate_object then null; when undefined_object then null; end;
  end loop;
end $$;
alter table offers replica identity full;
alter table listings replica identity full;

-- ===== 12. Org answers its own collectors' offers (migrations/20261206160000_org_drives_own_collectors.sql) =====
-- Organisation-managed collectors have no login, so the organisation answers
-- their pickup offers from its Collectors tab. Allow the org to update offers
-- addressed to its own collectors.
drop policy if exists offers_update on offers;
create policy offers_update on offers for update to authenticated
  using (
    target_id in (coalesce((select public.my_org_id()), '00000000-0000-0000-0000-000000000000'), coalesce((select public.my_collector_id()), '00000000-0000-0000-0000-000000000000'))
    or (kind = 'collector' and org_id = (select public.my_org_id()))
    or (select private.is_my_giver_listing(listing_id)) or (select public.is_admin())
  )
  with check (
    target_id in (coalesce((select public.my_org_id()), '00000000-0000-0000-0000-000000000000'), coalesce((select public.my_collector_id()), '00000000-0000-0000-0000-000000000000'))
    or (kind = 'collector' and org_id = (select public.my_org_id()))
    or (select private.is_my_giver_listing(listing_id)) or (select public.is_admin())
  );

-- The org must also read those offers.
drop policy if exists offers_read on offers;
create policy offers_read on offers for select to authenticated using (
  target_id in (coalesce((select public.my_org_id()), '00000000-0000-0000-0000-000000000000'), coalesce((select public.my_collector_id()), '00000000-0000-0000-0000-000000000000'))
  or org_id = (select public.my_org_id())
  or (select private.is_my_giver_listing(listing_id)) or (select public.is_admin()));

-- Collector rows linked to the org's tasks are readable by the giver (name on the live board).
alter table offers alter column expires_at set default now() + interval '2 hours';

-- ===== 13. Collector self sign-up (migrations/20261206170000_collector_signup.sql) =====
-- Collectors can sign up on their own (/login/collector).
-- New collector accounts are active immediately and get a location so matching can rank them.
alter table public.collectors alter column verified set default true;
update public.collectors set verified = true where verified is distinct from true;

create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare r app_role; m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
        nm text := coalesce(m->>'name', split_part(new.email, '@', 1));
begin
  r := case m->>'role' when 'org' then 'org' when 'collector' then 'collector' when 'sponsor' then 'sponsor' else 'giver' end;
  insert into profiles (id, role, full_name, phone) values (new.id, r, nm, m->>'phone') on conflict (id) do nothing;
  if r = 'giver' then
    insert into givers (user_id, name, type, area, address, lat, lng, licence, phone, hours)
    values (new.id, nm, m->>'type', m->>'area', m->>'address', (m->>'lat')::float8, (m->>'lng')::float8, m->>'licence', m->>'phone', m->>'hours')
    on conflict (user_id) do nothing;
  elsif r = 'org' then
    insert into orgs (user_id, name, type, area, address, lat, lng, registration, contact, phone)
    values (new.id, nm, m->>'type', m->>'area', m->>'address', (m->>'lat')::float8, (m->>'lng')::float8, m->>'registration', m->>'contact', m->>'phone')
    on conflict (user_id) do nothing;
  elsif r = 'collector' then
    insert into collectors (user_id, name, vehicle, plate, phone, lat, lng, verified)
    values (new.id, nm, coalesce(m->>'vehicle', m->>'type'), m->>'plate', m->>'phone', (m->>'lat')::float8, (m->>'lng')::float8, true)
    on conflict (user_id) do nothing;
  else
    insert into sponsors (user_id, name) values (new.id, nm) on conflict (user_id) do nothing;
  end if;
  return new;
end $$;

-- ===== 14. Collector approval by organisation (migrations/20261206180000_collector_org_approval.sql) =====
-- Collectors sign up for one organisation and stay pending until that organisation approves them.
-- Replaces the auto-verify from 20261206170000_collector_signup.sql.
alter table public.collectors alter column verified set default false;

create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare r app_role; m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
        nm text := coalesce(m->>'name', split_part(new.email, '@', 1));
        o orgs%rowtype;
begin
  r := case m->>'role' when 'org' then 'org' when 'collector' then 'collector' when 'sponsor' then 'sponsor' else 'giver' end;
  insert into profiles (id, role, full_name, phone) values (new.id, r, nm, m->>'phone') on conflict (id) do nothing;
  if r = 'giver' then
    insert into givers (user_id, name, type, area, address, lat, lng, licence, phone, hours)
    values (new.id, nm, m->>'type', m->>'area', m->>'address', (m->>'lat')::float8, (m->>'lng')::float8, m->>'licence', m->>'phone', m->>'hours')
    on conflict (user_id) do nothing;
  elsif r = 'org' then
    insert into orgs (user_id, name, type, area, address, lat, lng, registration, contact, phone)
    values (new.id, nm, m->>'type', m->>'area', m->>'address', (m->>'lat')::float8, (m->>'lng')::float8, m->>'registration', m->>'contact', m->>'phone')
    on conflict (user_id) do nothing;
  elsif r = 'collector' then
    if coalesce(m->>'orgId', '') ~* '^[0-9a-f-]{36}$' then
      select * into o from orgs where id = (m->>'orgId')::uuid;
    end if;
    insert into collectors (user_id, org_id, name, vehicle, plate, phone, lat, lng, verified)
    values (new.id, o.id, nm, coalesce(m->>'vehicle', m->>'type'), m->>'plate', m->>'phone',
            coalesce(o.lat, (m->>'lat')::float8), coalesce(o.lng, (m->>'lng')::float8), false)
    on conflict (user_id) do nothing;
    if o.user_id is not null then
      insert into notifications (user_id, type, title, body)
      values (o.user_id, 'collector', 'Collector wants to join', nm || ' asked to collect for you. Review in the Collectors tab.');
    end if;
  else
    insert into sponsors (user_id, name) values (new.id, nm) on conflict (user_id) do nothing;
  end if;
  return new;
end $$;

-- Organisation names for the collector sign-up dropdown (no contact details).
create or replace function public.list_orgs_for_signup()
returns table (id uuid, name text, area text)
language sql stable security definer set search_path = public as $$
  select id, name, area from orgs order by name
$$;
grant execute on function public.list_orgs_for_signup() to anon, authenticated;

-- The column guard trigger blocks users from setting `verified`. Let the review
-- function through with a transaction-local flag.
create or replace function guard_protected_columns() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if is_admin() or auth.uid() is null or current_setting('app.collector_review', true) = 'on' then return new; end if;
  new.verified := old.verified;
  new.trust := old.trust;
  new.user_id := old.user_id;
  return new;
end $$;

-- Only the collector's organisation can approve or decline them.
create or replace function public.review_collector(p_collector_id uuid, p_approve boolean)
returns void language plpgsql security definer set search_path = public as $$
declare c collectors%rowtype;
begin
  select * into c from collectors where id = p_collector_id;
  if c.id is null or c.org_id is distinct from my_org_id() then
    raise exception 'You can only review collectors who asked to join your organisation.';
  end if;
  perform set_config('app.collector_review', 'on', true);
  if p_approve then
    update collectors set verified = true where id = c.id;
    if c.user_id is not null then
      insert into notifications (user_id, type, title, body)
      values (c.user_id, 'approved', 'You are approved', 'Your organisation confirmed you. Go online to get pickups.');
    end if;
  else
    update collectors set verified = false, online = false, org_id = null where id = c.id;
    if c.user_id is not null then
      insert into notifications (user_id, type, title, body)
      values (c.user_id, 'rejected', 'Request declined', 'The organisation did not confirm you.');
    end if;
  end if;
end $$;
grant execute on function public.review_collector(uuid, boolean) to authenticated;

-- A collector can read its own organisation (name on the waiting screen) and the
-- listings, givers and orgs on its tasks (existing policies already cover tasks).
drop policy if exists orgs_my_collector_read on orgs;
create policy orgs_my_collector_read on orgs for select to authenticated
  using (id = (select org_id from collectors where user_id = auth.uid()));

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

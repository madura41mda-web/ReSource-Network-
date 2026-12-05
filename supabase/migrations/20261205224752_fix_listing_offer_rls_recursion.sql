-- Prevent listings and offers policies from recursively querying each other.
-- The helper functions run as the database owner and are kept outside the
-- exposed API schema, following Supabase's RLS guidance.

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

drop policy if exists listings_giver on public.listings;
create policy listings_giver on public.listings for all to authenticated
  using (giver_id = (select public.my_giver_id()) or (select public.is_admin()))
  with check (giver_id = (select public.my_giver_id()) or (select public.is_admin()));

drop policy if exists listings_org_read on public.listings;
create policy listings_org_read on public.listings for select to authenticated
  using (org_id = (select public.my_org_id()));

drop policy if exists listings_org_offer_read on public.listings;
create policy listings_org_offer_read on public.listings for select to authenticated
  using ((select private.has_org_offer_for_listing(id)));

drop policy if exists listings_collector_read on public.listings;
create policy listings_collector_read on public.listings for select to authenticated
  using ((select private.is_my_collector_listing(id)));

drop policy if exists listings_sponsor_read on public.listings;
create policy listings_sponsor_read on public.listings for select to authenticated
  using (exists (select 1 from public.sponsors where user_id = (select auth.uid())));

drop policy if exists offers_read on public.offers;
create policy offers_read on public.offers for select to authenticated using (
  target_id in (
    coalesce((select public.my_org_id()), '00000000-0000-0000-0000-000000000000'),
    coalesce((select public.my_collector_id()), '00000000-0000-0000-0000-000000000000')
  )
  or (select private.is_my_giver_listing(listing_id))
  or (select public.is_admin())
);

drop policy if exists offers_insert on public.offers;
create policy offers_insert on public.offers for insert to authenticated with check (
  (select private.is_my_giver_listing(listing_id))
  or (kind = 'collector' and org_id = (select public.my_org_id()) and (select private.is_my_org_listing(listing_id)))
  or (select public.is_admin())
);

drop policy if exists offers_update on public.offers;
create policy offers_update on public.offers for update to authenticated
  using (
    target_id in (
      coalesce((select public.my_org_id()), '00000000-0000-0000-0000-000000000000'),
      coalesce((select public.my_collector_id()), '00000000-0000-0000-0000-000000000000')
    )
    or (select private.is_my_giver_listing(listing_id))
    or (select public.is_admin())
  )
  with check (
    target_id in (
      coalesce((select public.my_org_id()), '00000000-0000-0000-0000-000000000000'),
      coalesce((select public.my_collector_id()), '00000000-0000-0000-0000-000000000000')
    )
    or (select private.is_my_giver_listing(listing_id))
    or (select public.is_admin())
  );

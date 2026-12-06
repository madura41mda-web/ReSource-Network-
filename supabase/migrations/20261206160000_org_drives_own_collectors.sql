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

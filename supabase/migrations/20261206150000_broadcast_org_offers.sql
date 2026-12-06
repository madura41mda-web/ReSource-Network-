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

-- Fix: confirming a delivery failed with
--   proofs: column "status" is of type listing_status but expression is of type text
-- The CASE expression returned text; cast it to the enum.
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

-- Collectors added by an organisation are confirmed by that organisation.
alter table public.collectors
  add column if not exists org_id uuid references public.orgs(id) on delete set null;

create index if not exists collectors_org_idx on public.collectors(org_id);

drop policy if exists collectors_org_manage on public.collectors;
create policy collectors_org_manage on public.collectors for all to authenticated
  using (org_id = public.my_org_id())
  with check (org_id = public.my_org_id() and user_id is null and verified = true);


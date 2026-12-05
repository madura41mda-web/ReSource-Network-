-- Organisation accounts are active immediately after signup. Admin approval
-- remains reserved for giver and collector accounts.
alter table public.orgs
  alter column verified set default true;

update public.orgs
set verified = true
where verified is distinct from true;

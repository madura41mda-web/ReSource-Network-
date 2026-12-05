-- Giver accounts are active immediately after signup; no admin approval gate.
alter table public.givers
  alter column verified set default true;

update public.givers
set verified = true
where verified is distinct from true;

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

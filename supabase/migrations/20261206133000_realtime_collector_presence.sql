-- Broadcast collector online/offline changes to organisation and collector views.
do $$ begin
  alter publication supabase_realtime add table public.collectors;
exception when duplicate_object then null; when undefined_object then null; end $$;

alter table public.collectors replica identity full;

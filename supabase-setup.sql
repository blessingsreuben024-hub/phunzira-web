-- Run this once in Supabase: SQL Editor > New query > paste > Run.

-- 1. The table that holds all app data
create table if not exists public.app_data (
  key text primary key,
  value jsonb not null default 'null'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.app_data enable row level security;

create policy "app_data read"   on public.app_data for select to anon using (true);
create policy "app_data insert" on public.app_data for insert to anon with check (true);
create policy "app_data update" on public.app_data for update to anon using (true) with check (true);

-- 2. The storage bucket for uploaded videos / books / past papers
insert into storage.buckets (id, name, public)
values ('materials', 'materials', true)
on conflict (id) do nothing;

create policy "materials read"   on storage.objects for select to anon using (bucket_id = 'materials');
create policy "materials upload" on storage.objects for insert to anon with check (bucket_id = 'materials');

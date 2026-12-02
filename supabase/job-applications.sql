-- Job application form ("Ажилд орохыг хүсэгчийн анкет") filled in on the site at /ajil.
-- Run once in Supabase SQL Editor after admin.sql (it uses public.is_admin()). Safe to re-run.
-- Anyone may submit; only admins can read or delete. The whole form is kept in `data`.

create table if not exists public.job_applications (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null check (char_length(name) between 1 and 120),
  phone text not null check (char_length(phone) between 6 and 40),
  position text not null check (char_length(position) between 1 and 160),
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 60000),
  status text not null default 'new' check (status in ('new', 'seen', 'interview', 'hired', 'declined'))
);

alter table public.job_applications enable row level security;

drop policy if exists "anon_insert_job_applications" on public.job_applications;
create policy "anon_insert_job_applications"
  on public.job_applications for insert to public
  with check (status = 'new');

drop policy if exists "admin_select_job_applications" on public.job_applications;
create policy "admin_select_job_applications"
  on public.job_applications for select to authenticated
  using (public.is_admin());

drop policy if exists "admin_update_job_applications" on public.job_applications;
create policy "admin_update_job_applications"
  on public.job_applications for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "admin_delete_job_applications" on public.job_applications;
create policy "admin_delete_job_applications"
  on public.job_applications for delete to authenticated
  using (public.is_admin());

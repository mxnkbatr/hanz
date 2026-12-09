-- "My enrolments" in the mobile app: link each enrolment to the signed-in user
-- and let users read (only) their own rows. Run once in the SQL Editor.
-- Safe to re-run. Guests keep enrolling exactly as before (user_id stays null).

alter table public.enrollments
  add column if not exists user_id uuid references auth.users (id) on delete set null default auth.uid();

create index if not exists enrollments_user_id_idx on public.enrollments (user_id);

-- Users see their own enrolments (status, plan, payment); admins keep their policy.
drop policy if exists "own_select_enrollments" on public.enrollments;
create policy "own_select_enrollments"
  on public.enrollments
  for select
  to authenticated
  using (user_id = auth.uid());

-- Push tokens for the app (see supabase/functions/push-status).
create table if not exists public.push_tokens (
  token text primary key,
  user_id uuid references auth.users (id) on delete cascade default auth.uid(),
  platform text,
  updated_at timestamptz not null default now()
);

alter table public.push_tokens enable row level security;

drop policy if exists "own_push_tokens" on public.push_tokens;
create policy "own_push_tokens"
  on public.push_tokens
  for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

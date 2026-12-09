-- In-app account deletion (App Store guideline 5.1.1(v)). The signed-in user
-- calls rpc('delete_my_account') and their auth user is removed. Their push
-- tokens go with it (on delete cascade); past enrolments stay for the school's
-- records but lose the link (user_id set null). Safe to re-run.

create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

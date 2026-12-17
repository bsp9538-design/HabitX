create table public.habitx_notebooks (
  owner uuid primary key references auth.users(id) on delete cascade,
  revision integer not null,
  payload jsonb not null
);
alter table public.habitx_notebooks enable row level security;
revoke all on public.habitx_notebooks from anon;
grant select, insert, update, delete on public.habitx_notebooks to authenticated;
create policy own_notebook on public.habitx_notebooks for all to authenticated
using ((select auth.uid()) = owner) with check ((select auth.uid()) = owner);

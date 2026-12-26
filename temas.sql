-- Executar uma vez no SQL Editor do projeto WM Personalize.
begin;
create table if not exists public.wm_temas (
    id integer primary key check (id = 1),
    ativo boolean not null default false,
    temas text[] not null default '{}'
);
insert into public.wm_temas(id) values (1) on conflict do nothing;
alter table public.wm_temas enable row level security;
revoke all on public.wm_temas from public, anon, authenticated;
grant select on public.wm_temas to anon, authenticated;
grant update (ativo, temas) on public.wm_temas to authenticated;
drop policy if exists leitura_temas on public.wm_temas;
create policy leitura_temas on public.wm_temas for select to anon, authenticated using (true);
drop policy if exists editar_temas on public.wm_temas;
do $$
declare administrador uuid;
begin
    select id into strict administrador from auth.users
    where lower(email) = 'luizfelipecorreiamelo2.0@gmail.com' and email_confirmed_at is not null;
    execute format('create policy editar_temas on public.wm_temas for update to authenticated
        using ((select auth.uid()) = %L::uuid) with check ((select auth.uid()) = %L::uuid)',
        administrador, administrador);
end $$;
commit;

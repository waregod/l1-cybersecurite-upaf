-- À exécuter dans Supabase après setup-supabase.sql et admin-supabase.sql.

create table if not exists public.liens_communautes (
  id bigint generated always as identity primary key,
  plateforme text not null,
  description text,
  lien text not null check (lien ~ '^https://')
);

alter table public.liens_communautes enable row level security;

revoke all on table public.liens_communautes from anon, authenticated;
grant select, insert, update, delete on table public.liens_communautes to authenticated;
grant usage, select on sequence public.liens_communautes_id_seq to authenticated;

drop policy if exists "admin gère liens communautés" on public.liens_communautes;
create policy "admin gère liens communautés"
  on public.liens_communautes for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop function if exists public.lister_communautes(text);
create function public.lister_communautes(p_code text)
returns table (plateforme text, description text, lien text)
language sql
security definer
set search_path = public
as $$
  select c.plateforme, c.description, c.lien
  from public.liens_communautes c
  where exists (
    select 1
    from public.student_codes s
    where s.code = upper(trim(p_code))
  )
  order by c.id
$$;

revoke all on function public.lister_communautes(text) from public;
grant execute on function public.lister_communautes(text) to anon, authenticated;

notify pgrst, 'reload schema';

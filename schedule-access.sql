-- À exécuter dans Supabase après setup-supabase.sql et admin-supabase.sql.

create table if not exists public.emplois_du_temps (
  id bigint generated always as identity primary key,
  semaine_debut date not null check (extract(isodow from semaine_debut) = 1),
  jour smallint not null check (jour between 1 and 6),
  periode text not null check (periode in ('matin', 'apres_midi')),
  matiere text not null,
  salle text,
  details text,
  unique (semaine_debut, jour, periode)
);

alter table public.emplois_du_temps enable row level security;

revoke all on table public.emplois_du_temps from anon, authenticated;
grant select, insert, update, delete on table public.emplois_du_temps to authenticated;
grant usage, select on sequence public.emplois_du_temps_id_seq to authenticated;

drop policy if exists "admin gère emploi du temps" on public.emplois_du_temps;
create policy "admin gère emploi du temps"
  on public.emplois_du_temps for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create or replace function public.lister_emploi_du_temps(
  p_code text,
  p_semaine date
)
returns table (
  jour smallint,
  periode text,
  matiere text,
  salle text,
  details text
)
language sql
security definer
stable
set search_path = ''
as $$
  select e.jour, e.periode, e.matiere, e.salle, e.details
  from (
    select 1
    from public.student_codes s
    where s.code = upper(trim(p_code))
    limit 1
  ) code_valide
  left join public.emplois_du_temps e
    on e.semaine_debut = p_semaine
  order by e.jour,
    case e.periode when 'matin' then 1 when 'apres_midi' then 2 else 3 end
$$;

revoke all on function public.lister_emploi_du_temps(text, date) from public;
grant execute on function public.lister_emploi_du_temps(text, date) to anon, authenticated;

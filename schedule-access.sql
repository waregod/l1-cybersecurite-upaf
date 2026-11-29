-- À exécuter dans Supabase après setup-supabase.sql et admin-supabase.sql.
-- Réexécuter ce fichier pour ajouter les classes à une installation existante.
-- Les anciens codes restent sans classe pour pouvoir être affectés individuellement.
-- Les créneaux déjà enregistrés sont conservés dans la classe A.

create table if not exists public.emplois_du_temps (
  id bigint generated always as identity primary key,
  semaine_debut date not null check (extract(isodow from semaine_debut) = 1),
  classe text not null default 'A' check (classe in ('A', 'B')),
  jour smallint not null check (jour between 1 and 6),
  periode text not null check (periode in ('matin', 'apres_midi')),
  matiere text not null,
  salle text,
  details text,
  unique (classe, semaine_debut, jour, periode)
);

alter table public.student_codes
  add column if not exists classe text;

alter table public.student_codes
  drop constraint if exists student_codes_classe_check;
alter table public.student_codes
  add constraint student_codes_classe_check
  check (classe is null or classe in ('A', 'B'));

alter table public.emplois_du_temps
  add column if not exists classe text not null default 'A';

alter table public.emplois_du_temps
  drop constraint if exists emplois_du_temps_classe_check;
alter table public.emplois_du_temps
  add constraint emplois_du_temps_classe_check
  check (classe in ('A', 'B'));

alter table public.emplois_du_temps
  drop constraint if exists emplois_du_temps_semaine_debut_jour_periode_key;
alter table public.emplois_du_temps
  drop constraint if exists emplois_du_temps_classe_semaine_debut_jour_periode_key;
alter table public.emplois_du_temps
  add constraint emplois_du_temps_classe_semaine_debut_jour_periode_key
  unique (classe, semaine_debut, jour, periode);

alter table public.emplois_du_temps enable row level security;

revoke all on table public.emplois_du_temps from anon, authenticated;
grant select, insert, update, delete on table public.emplois_du_temps to authenticated;
grant usage, select on sequence public.emplois_du_temps_id_seq to authenticated;

drop policy if exists "admin gère emploi du temps" on public.emplois_du_temps;
create policy "admin gère emploi du temps"
  on public.emplois_du_temps for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

drop function if exists public.lister_emploi_du_temps(text, date);

create function public.lister_emploi_du_temps(
  p_code text,
  p_semaine date
)
returns table (
  jour smallint,
  periode text,
  matiere text,
  salle text,
  details text,
  classe text
)
language sql
security definer
stable
set search_path = ''
as $$
  select e.jour, e.periode, e.matiere, e.salle, e.details, code_valide.classe
  from (
    select s.classe
    from public.student_codes s
    where s.code = upper(trim(p_code))
    limit 1
  ) code_valide
  left join public.emplois_du_temps e
    on e.semaine_debut = p_semaine
      and e.classe = code_valide.classe
  order by e.jour,
    case e.periode when 'matin' then 1 when 'apres_midi' then 2 else 3 end
$$;

revoke all on function public.lister_emploi_du_temps(text, date) from public;
grant execute on function public.lister_emploi_du_temps(text, date) to anon, authenticated;

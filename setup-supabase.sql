-- À coller dans Supabase > SQL Editor > Run

create table student_codes (
  code text primary key,
  nom  text not null,
  classe text check (classe in ('A', 'B'))
);

create table annonces (
  id bigint generated always as identity primary key,
  titre text not null,
  texte text,
  cree_le timestamptz default now()
);

create table ressources (
  id bigint generated always as identity primary key,
  titre text not null,
  lien text not null,
  matiere text
);

create table inscriptions (
  id bigint generated always as identity primary key,
  nom text, email text, message text,
  cree_le timestamptz default now()
);
create table evenements (
  id bigint generated always as identity primary key,
  titre text not null,
  type text,
  date_evt date,
  description text
);
create table liens_communautes (
  id bigint generated always as identity primary key,
  plateforme text not null,
  description text,
  lien text not null check (lien ~ '^https://')
);
create table emplois_du_temps (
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

alter table student_codes enable row level security;
alter table ressources    enable row level security;
alter table annonces      enable row level security;
alter table inscriptions  enable row level security;
alter table evenements enable row level security;
alter table liens_communautes enable row level security;
alter table emplois_du_temps enable row level security;

create policy "annonces visibles par tous" on annonces for select using (true);
create policy "evenements visibles par tous" on evenements for select using (true);
create policy "tout le monde peut écrire" on inscriptions for insert with check (true);

create function verifier_code(p_code text) returns text
language sql security definer set search_path = public as $$
  select nom from student_codes where code = upper(trim(p_code)) limit 1
$$;

create function lister_ressources(p_code text) returns setof ressources
language sql security definer set search_path = public as $$
  select r.* from ressources r
  where exists (select 1 from student_codes where code = upper(trim(p_code)))
  order by r.id desc
$$;

create function lister_communautes(p_code text)
returns table (plateforme text, description text, lien text)
language sql security definer set search_path = public as $$
  select c.plateforme, c.description, c.lien
  from liens_communautes c
  where exists (
    select 1 from student_codes s where s.code = upper(trim(p_code))
  )
  order by c.id
$$;

create function lister_emploi_du_temps(p_code text, p_semaine date)
returns table (
  jour smallint,
  periode text,
  matiere text,
  salle text,
  details text,
  classe text
)
language sql security definer stable set search_path = '' as $$
  select e.jour, e.periode, e.matiere, e.salle, e.details, code_valide.classe
  from (
    select s.classe from public.student_codes s
    where s.code = upper(trim(p_code))
    limit 1
  ) code_valide
  left join public.emplois_du_temps e
    on e.semaine_debut = p_semaine and e.classe = code_valide.classe
  order by e.jour,
    case e.periode when 'matin' then 1 when 'apres_midi' then 2 else 3 end
$$;

grant execute on function verifier_code(text), lister_ressources(text) to anon;
revoke all on table liens_communautes from anon, authenticated;
revoke all on table emplois_du_temps from anon, authenticated;
grant execute on function lister_communautes(text) to anon, authenticated;
revoke all on function lister_emploi_du_temps(text, date) from public;
grant execute on function lister_emploi_du_temps(text, date) to anon, authenticated;

-- Exemple : un code par étudiant, en MAJUSCULES, 8 caractères ou plus
insert into student_codes (code, nom, classe) values
  ('K7QX-92MD', 'Étudiant exemple', 'A');

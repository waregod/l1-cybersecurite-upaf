-- À exécuter APRÈS setup-supabase.sql (Supabase > SQL Editor > Run)

create table admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table admins enable row level security;

create function is_admin() returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from admins where user_id = auth.uid())
$$;
grant execute on function is_admin() to anon, authenticated;

create policy "admin gère annonces"     on annonces      for all to authenticated using (is_admin()) with check (is_admin());
create policy "admin gère ressources"   on ressources    for all to authenticated using (is_admin()) with check (is_admin());
create policy "admin gère codes"        on student_codes for all to authenticated using (is_admin()) with check (is_admin());
create policy "admin gère événements"   on evenements     for all to authenticated using (is_admin()) with check (is_admin());
create policy "admin gère liens communautés" on liens_communautes for all to authenticated using (is_admin()) with check (is_admin());
create policy "admin gère emploi du temps" on emplois_du_temps for all to authenticated using (is_admin()) with check (is_admin());
create policy "admin lit inscriptions"  on inscriptions  for select to authenticated using (is_admin());
create policy "admin supprime messages" on inscriptions  for delete to authenticated using (is_admin());

insert into storage.buckets (id, name, public) values ('cours', 'cours', true)
on conflict (id) do nothing;

grant select, insert, update, delete on table liens_communautes to authenticated;
grant usage, select on sequence liens_communautes_id_seq to authenticated;
grant select, insert, update, delete on table emplois_du_temps to authenticated;
grant usage, select on sequence emplois_du_temps_id_seq to authenticated;

create policy "admin envoie des fichiers"   on storage.objects for insert to authenticated with check (bucket_id = 'cours' and is_admin());
create policy "admin supprime des fichiers" on storage.objects for delete to authenticated using (bucket_id = 'cours' and is_admin());

-- Étape finale : crée d'abord l'utilisateur dans Authentication > Users (Add user),
-- puis remplace l'e-mail ci-dessous et exécute cette ligne pour en faire un admin.
-- insert into admins (user_id) select id from auth.users where email = 'ton-email@exemple.com';

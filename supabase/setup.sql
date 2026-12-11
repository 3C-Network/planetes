-- Planètes · QG Shorts : l'équipe et les règles d'accès.
-- À lancer une fois dans Supabase → SQL Editor → New query → coller → Run.
-- Avant de lancer : remplace les 3 e-mails et les prénoms tout en bas (place 0 = bureau de gauche).
-- On peut relancer le script sans risque : il met à jour ce qui existe déjà.

-- 1) Les membres de l'équipe : e-mail de connexion, prénom affiché, place du bureau (0, 1 ou 2).
create table if not exists public.members (
  email text primary key,
  name  text not null,
  seat  int  not null unique check (seat between 0 and 2)
);
alter table public.members enable row level security;
-- Lecture seule pour les comptes connectés ; rien du tout pour les visiteurs anonymes.
revoke all on public.members from anon, authenticated;
grant select on public.members to authenticated;

-- 2) « Suis-je membre ? » : vrai si l'e-mail du compte connecté est dans la table.
create or replace function public.is_member() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.members m
    where lower(m.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;
revoke execute on function public.is_member() from public, anon;
grant execute on function public.is_member() to authenticated;

-- 3) Seuls les membres voient la liste de l'équipe. Personne ne peut la modifier depuis l'appli
--    (pas de règle d'ajout ni de modification) : on la change ici, dans le SQL Editor.
drop policy if exists "membres : lire l'équipe" on public.members;
create policy "membres : lire l'équipe" on public.members
  for select to authenticated
  using ((select public.is_member()));

-- 4) Le salon en direct « qg-shorts » (présence) : réservé aux membres, en lecture comme en envoi.
drop policy if exists "qg : recevoir" on realtime.messages;
create policy "qg : recevoir" on realtime.messages
  for select to authenticated
  using (
    (select realtime.topic()) = 'qg-shorts'
    and realtime.messages.extension in ('presence', 'broadcast')
    and (select public.is_member())
  );
drop policy if exists "qg : envoyer" on realtime.messages;
create policy "qg : envoyer" on realtime.messages
  for insert to authenticated
  with check (
    (select realtime.topic()) = 'qg-shorts'
    and realtime.messages.extension in ('presence', 'broadcast')
    and (select public.is_member())
  );

-- 5) L'équipe. N'ajoute QUE de vrais e-mails : une adresse inventée laissée ici permettrait à n'importe qui
--    de créer ce compte et d'entrer. Place 0 = bureau de gauche, 1 = milieu, 2 = droite.
--    Un collègue plus tard : décommente sa ligne (enlève les --), mets son e-mail, et relance seulement ce bloc.
--    Pour changer quelqu'un de place, supprime d'abord sa ligne : delete from public.members where email = '...';
insert into public.members (email, name, seat) values
  ('ton.email@exemple.com', 'Pierre', 0)
  -- , ('email.du.membre2', 'Prénom', 1)
  -- , ('email.du.membre3', 'Prénom', 2)
on conflict (email) do update set name = excluded.name, seat = excluded.seat;

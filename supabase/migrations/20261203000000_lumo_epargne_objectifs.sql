-- Livrets saisis à la main (la connexion bancaire ne transmet que les comptes courants),
-- objectifs d'épargne et budgets par ligne de dépense.
alter table public.comptes add column if not exists produit text;
alter table public.profils add column if not exists budgets jsonb not null default '{}'::jsonb;

create table if not exists public.objectifs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  nom text not null check (char_length(nom) between 1 and 80),
  cible numeric not null check (cible > 0 and cible < 100000000),
  deja numeric not null default 0 check (deja >= 0),
  date_cible date,
  compte_id uuid references public.comptes on delete set null,
  ordre int not null default 0,
  cree timestamptz not null default now()
);
create index if not exists objectifs_user on public.objectifs (user_id);
alter table public.objectifs enable row level security;
create policy "mes objectifs" on public.objectifs for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

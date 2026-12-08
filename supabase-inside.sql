-- Inside : équipe de la Maison et habilitations.
-- Script rejouable sans risque.

create table if not exists public.inside_staff (
  email text primary key,
  first_name text,
  last_name text,
  roles text[] not null default '{}',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.inside_staff enable row level security;

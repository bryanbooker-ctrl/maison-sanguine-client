-- Codes de vérification par e-mail pour les demandes d'accès (sans compte).
-- Accessible uniquement par le serveur (clé service), aucune politique publique.
-- Script rejouable sans risque.

create table if not exists public.access_codes (
  email text primary key,
  code_hash text not null,
  payload jsonb not null,
  attempts integer not null default 0,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

alter table public.access_codes enable row level security;

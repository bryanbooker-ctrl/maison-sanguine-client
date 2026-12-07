-- Demande d'accès en plusieurs étapes : nationalité, accompagnants (jusqu'à 3), consentements.
-- Script rejouable sans risque.

alter table public.admissions add column if not exists nationality text;
alter table public.admissions add column if not exists marketing_consent boolean not null default false;
alter table public.admissions add column if not exists terms_accepted_at timestamptz;

alter table public.admissions drop constraint if exists admissions_places_check;
alter table public.admissions add constraint admissions_places_check check (places between 1 and 4);

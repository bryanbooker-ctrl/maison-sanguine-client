-- Délai de paiement après acceptation, statut expiré et empreinte d'appareil.
-- Script rejouable sans risque.

alter table public.admissions add column if not exists pay_by timestamptz;
alter table public.admissions add column if not exists expired_at timestamptz;
alter table public.admissions add column if not exists ip_hash text;

alter table public.admissions drop constraint if exists admissions_status_check;
alter table public.admissions add constraint admissions_status_check
  check (status in ('pending', 'accepted', 'declined', 'paid', 'expired'));

create index if not exists admissions_pay_by_idx on public.admissions (status, pay_by);
create index if not exists admissions_ip_hash_idx on public.admissions (ip_hash);

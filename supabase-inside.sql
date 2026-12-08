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

create table if not exists public.inside_posts (
  id uuid primary key default gen_random_uuid(),
  author_email text not null,
  author_name text,
  body text not null,
  created_at timestamptz not null default now()
);
create index if not exists inside_posts_created_idx on public.inside_posts (created_at desc);
alter table public.inside_posts enable row level security;

create table if not exists public.inside_likes (
  post_id uuid not null references public.inside_posts(id) on delete cascade,
  email text not null,
  created_at timestamptz not null default now(),
  primary key (post_id, email)
);
alter table public.inside_likes enable row level security;

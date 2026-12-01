-- Nom d'utilisateur : disponibilité en direct à l'inscription et enregistrement automatique.
-- Script rejouable sans risque.

create unique index if not exists social_profiles_username_lower_key
  on public.social_profiles (lower(username));

create or replace function public.username_available(p_username text)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select not exists (
    select 1 from public.social_profiles
    where lower(username) = lower(btrim(p_username, '@ '))
  );
$$;

grant execute on function public.username_available(text) to anon, authenticated;

create or replace function public.handle_new_member()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  handle text := nullif(lower(btrim(coalesce(new.raw_user_meta_data->>'username', ''), '@ ')), '');
begin
  begin
    insert into public.profiles (id, email, first_name, last_name)
    values (new.id, new.email, new.raw_user_meta_data->>'first_name', new.raw_user_meta_data->>'last_name')
    on conflict (id) do nothing;
  exception when others then
    null;
  end;

  begin
    insert into public.social_profiles (user_id, username, first_name, last_name)
    values (new.id, handle, new.raw_user_meta_data->>'first_name', new.raw_user_meta_data->>'last_name')
    on conflict (user_id) do nothing;
  exception when unique_violation then
    begin
      insert into public.social_profiles (user_id, first_name, last_name)
      values (new.id, new.raw_user_meta_data->>'first_name', new.raw_user_meta_data->>'last_name')
      on conflict (user_id) do nothing;
    exception when others then
      null;
    end;
  when others then
    null;
  end;

  return new;
end;
$$;

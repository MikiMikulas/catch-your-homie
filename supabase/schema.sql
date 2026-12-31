-- Catch Your Homie: vlož celé do Supabase → SQL Editor a dej Run. Jde spustit i opakovaně.
-- Poloha hráčů ani místo vytvoření postavy se nikde neukládá.

create table if not exists public.profiles (
  id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 3 and 20),
  avatar jsonb check (avatar is null or (jsonb_typeof(avatar) = 'object' and length(avatar::text) < 600)),
  created_at timestamptz not null default now()
);

create or replace function public.random_rarity() returns text language sql volatile set search_path = '' as $$
  select case when r < 0.55 then 'běžný' when r < 0.83 then 'vzácný' when r < 0.96 then 'epický' else 'legendární' end
  from (select random() as r) t
$$;

-- Jméno i lore jsou jen čísla připravených vět, takže sem nejde napsat nic o skutečných lidech.
create table if not exists public.characters (
  id uuid primary key default gen_random_uuid(),
  owner uuid default auth.uid() references auth.users(id) on delete set null,
  look jsonb not null check (jsonb_typeof(look) = 'object' and length(look::text) < 600),
  first smallint not null check (first between 0 and 99),
  nick smallint not null check (nick between 0 and 99),
  dream smallint not null check (dream between 0 and 99),
  flop smallint not null check (flop between 0 and 99),
  quirk smallint not null check (quirk between 0 and 99),
  quest smallint not null check (quest between 0 and 2),
  rarity text not null default public.random_rarity(),
  created_at timestamptz not null default now()
);
create index if not exists characters_owner on public.characters(owner);

create table if not exists public.catches (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  pid text not null check (char_length(pid) between 1 and 60),
  quests text[] not null default '{}' check (quests <@ array['kviz','talk','fetch','tap']),
  caught_at timestamptz not null default now()
);
create index if not exists catches_user on public.catches(user_id);
create index if not exists catches_pid on public.catches(pid);

alter table public.profiles enable row level security;
alter table public.characters enable row level security;
alter table public.catches enable row level security;

revoke all on public.profiles, public.characters, public.catches from anon, authenticated;
grant select, insert (name, avatar), update (name, avatar), delete on public.profiles to authenticated;
grant select, insert (id, pid, quests, caught_at), delete on public.catches to authenticated;
-- Sloupec owner záměrně není ke čtení a vzácnost nejde nastavit ručně.
grant select (id, look, first, nick, dream, flop, quirk, quest, rarity, created_at) on public.characters to anon, authenticated;
grant insert (look, first, nick, dream, flop, quirk, quest) on public.characters to authenticated;

drop policy if exists "vlastní profil" on public.profiles;
create policy "vlastní profil" on public.profiles for all to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
drop policy if exists "vlastní úlovky" on public.catches;
create policy "vlastní úlovky" on public.catches for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "postavy čtou všichni" on public.characters;
create policy "postavy čtou všichni" on public.characters for select to anon, authenticated using (true);
drop policy if exists "vlastní postava" on public.characters;
create policy "vlastní postava" on public.characters for insert to authenticated with check (owner = (select auth.uid()));

-- Nejvýš 10 postav na hráče.
create or replace function public.limit_characters() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext(new.owner::text));
  if (select count(*) from public.characters where owner = new.owner) >= 10 then
    raise exception 'limit_characters' using errcode = 'P0001';
  end if;
  return new;
end $$;
drop trigger if exists limit_characters on public.characters;
create trigger limit_characters before insert on public.characters for each row execute function public.limit_characters();

create or replace function public.my_characters() returns table (id uuid, caught bigint) language sql stable security definer set search_path = '' as $$
  select c.id, (select count(*) from public.catches k where k.pid = 'u:' || c.id::text)
  from public.characters c where c.owner = auth.uid() order by c.created_at desc
$$;

-- Smaže účet, profil i úlovky. Vytvořené postavy zůstanou bez vazby na autora.
create or replace function public.delete_me() returns void language sql security definer set search_path = '' as $$
  delete from auth.users where id = auth.uid()
$$;

revoke execute on function public.limit_characters(), public.my_characters(), public.delete_me() from public, anon, authenticated;
grant execute on function public.my_characters(), public.delete_me() to authenticated;
notify pgrst, 'reload schema';

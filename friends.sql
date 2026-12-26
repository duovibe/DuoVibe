create table if not exists public.friend_codes (
  user_id uuid primary key references auth.users(id) on delete cascade,
  code text unique not null,
  name text not null
);
create table if not exists public.connections (
  user_id uuid references auth.users(id) on delete cascade,
  friend_id uuid references auth.users(id) on delete cascade,
  primary key (user_id, friend_id)
);
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  sender uuid not null references auth.users(id) on delete cascade,
  receiver uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 1000),
  is_question boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.friend_codes enable row level security;
alter table public.connections enable row level security;
alter table public.messages enable row level security;

create policy "see own and friends" on public.friend_codes for select using (
  user_id = auth.uid() or exists (select 1 from public.connections c
    where c.user_id = auth.uid() and c.friend_id = friend_codes.user_id));
create policy "see own connections" on public.connections for select using (user_id = auth.uid());
create policy "read my chats" on public.messages for select using (auth.uid() in (sender, receiver));
create policy "send to friends" on public.messages for insert with check (
  sender = auth.uid() and exists (select 1 from public.connections c
    where c.user_id = auth.uid() and c.friend_id = receiver));
create policy "unsend mine" on public.messages for delete using (sender = auth.uid());

create or replace function public.my_code(p_name text) returns text
language plpgsql security definer set search_path = public as $$
declare result text;
begin
  insert into friend_codes values (auth.uid(), upper(substr(replace(gen_random_uuid()::text,'-',''),1,8)), p_name)
  on conflict (user_id) do update set name = excluded.name
  returning code into result;
  return result;
end $$;

create or replace function public.add_friend(p_code text) returns void
language plpgsql security definer set search_path = public as $$
declare other uuid;
begin
  select user_id into other from friend_codes where code = upper(trim(p_code));
  if other is null or other = auth.uid() then raise exception 'Code not found'; end if;
  insert into connections values (auth.uid(), other), (other, auth.uid()) on conflict do nothing;
end $$;

alter publication supabase_realtime add table public.messages;

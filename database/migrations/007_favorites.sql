-- 007: Favoritos. Cada usuario con sesión guarda los expedientes que quiere tener
-- a mano. Solo ve, añade y quita los suyos; los visitantes sin sesión no tienen
-- acceso. Al borrar un usuario o una criatura se borran sus favoritos.

create table if not exists public.tb_favorites (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  creature_id text not null references public.tb_creatures(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, creature_id)
);

-- La clave primaria ya cubre "favoritos de un usuario"; este índice cubre el
-- borrado en cascada desde tb_creatures.
create index if not exists tb_favorites_creature_idx on public.tb_favorites(creature_id);

alter table public.tb_favorites enable row level security;

drop policy if exists favorites_read_own on public.tb_favorites;
create policy favorites_read_own on public.tb_favorites
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists favorites_insert_own on public.tb_favorites;
create policy favorites_insert_own on public.tb_favorites
  for insert to authenticated with check (user_id = (select auth.uid()));

drop policy if exists favorites_delete_own on public.tb_favorites;
create policy favorites_delete_own on public.tb_favorites
  for delete to authenticated using (user_id = (select auth.uid()));

revoke all on public.tb_favorites from anon, public;
grant select, insert, delete on public.tb_favorites to authenticated;

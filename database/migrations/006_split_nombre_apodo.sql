-- 006: Separa "Nombre (Apodo)" en nombre + apodo.
-- Ejecutar después de 005 y de publicar la app que muestra el apodo.
-- Es seguro volver a ejecutarlo: solo toca nombres que aún tienen paréntesis
-- y apodo vacío.
--
-- Copia de respaldo de los nombres originales en tb_creatures_nombre_backup.
-- Para deshacer:
--   update public.tb_creatures c set nombre = b.nombre, apodo = null
--     from public.tb_creatures_nombre_backup b where b.id = c.id;

begin;

create table if not exists public.tb_creatures_nombre_backup (
  id text primary key,
  nombre text not null,
  saved_at timestamptz not null default now()
);
-- Tabla interna: sin acceso desde la API.
alter table public.tb_creatures_nombre_backup enable row level security;
revoke all on public.tb_creatures_nombre_backup from anon, authenticated;

insert into public.tb_creatures_nombre_backup (id, nombre)
select id, nombre
  from public.tb_creatures
 where apodo is null
   and nombre ~ '^[^()]+\([^()]+\)\s*$'
on conflict (id) do nothing;

update public.tb_creatures
   set nombre = btrim(substring(nombre from '^([^()]+)\(')),
       apodo  = btrim(substring(nombre from '\(([^()]+)\)\s*$'))
 where apodo is null
   and nombre ~ '^[^()]+\([^()]+\)\s*$';

commit;

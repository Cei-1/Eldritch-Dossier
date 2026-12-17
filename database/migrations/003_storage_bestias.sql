-- Bucket público para las imágenes de los expedientes.
-- Ejecutar después de 002_creature_locations.sql. Es seguro volver a ejecutarlo.
--
-- Estructura de archivos dentro del bucket:
--   <creature_id>/<marca_de_tiempo>.webp        imagen principal (~1200 px)
--   <creature_id>/<marca_de_tiempo>-thumb.webp  miniatura (~400 px)
-- La miniatura se deduce del nombre de la principal, así que no hace falta
-- otra columna en tb_creatures.

begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('bestias', 'bestias', true, 3145728, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- La lectura pública se hace por URL pública (bucket público); estas políticas
-- sólo controlan quién puede listar, subir, reemplazar y borrar.
drop policy if exists bestias_staff_select on storage.objects;
create policy bestias_staff_select on storage.objects
  for select to authenticated
  using (bucket_id = 'bestias' and public.current_user_role() in (1, 2));

drop policy if exists bestias_staff_insert on storage.objects;
create policy bestias_staff_insert on storage.objects
  for insert to authenticated
  with check (bucket_id = 'bestias' and public.current_user_role() in (1, 2));

drop policy if exists bestias_staff_update on storage.objects;
create policy bestias_staff_update on storage.objects
  for update to authenticated
  using (bucket_id = 'bestias' and public.current_user_role() in (1, 2))
  with check (bucket_id = 'bestias' and public.current_user_role() in (1, 2));

drop policy if exists bestias_staff_delete on storage.objects;
create policy bestias_staff_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'bestias' and public.current_user_role() in (1, 2));

commit;

-- 004: Los visitantes sin sesión (anon) no deben llamar funciones internas.
-- current_user_role y save_creature siguen disponibles para usuarios con sesión:
-- las políticas de RLS y el editor las necesitan. handle_new_user solo la usa el
-- trigger on_auth_user_created, así que nadie de la API necesita llamarla.

revoke execute on function public.current_user_role() from public, anon;
revoke execute on function public.save_creature(jsonb, boolean) from public, anon;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

grant execute on function public.current_user_role() to authenticated;
grant execute on function public.save_creature(jsonb, boolean) to authenticated;

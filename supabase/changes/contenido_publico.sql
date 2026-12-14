-- Permite mostrar en la web únicamente la dirección pública del estudio.
-- Ejecutar una vez en el SQL Editor del proyecto Supabase.

create or replace function public.obtener_direccion_sitio()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select nullif(btrim(c.valor ->> 'direccion'), '')
  from public.contenido_sitio as c
  where c.clave = 'configuracion_sitio'
  limit 1;
$$;

revoke all on function public.obtener_direccion_sitio() from public;
grant execute on function public.obtener_direccion_sitio() to anon, authenticated;

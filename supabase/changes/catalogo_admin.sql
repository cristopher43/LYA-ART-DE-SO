-- Cambios de catalogo y acceso administrador aplicados al proyecto ali-beauty.
-- Ejecutar una sola vez en SQL Editor de Supabase.

alter table public.servicios
  add column if not exists tarjeta_fidelizacion_id uuid
  references public.tarjetas_fidelizacion(id);

update public.servicios s
set tarjeta_fidelizacion_id = e.tarjeta_fidelizacion_id
from public.especialidades e
where e.id = s.especialidad_id
  and s.tarjeta_fidelizacion_id is null;

create or replace function public.guardar_servicio_admin_v2(
  p_id text,
  p_categoria_slug text,
  p_codigo_tarjeta text,
  p_nombre text,
  p_descripcion text,
  p_beneficios jsonb,
  p_precio_clp integer,
  p_duracion_minutos integer,
  p_ruta_imagen text,
  p_esta_activo boolean
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
  v_especialidad_id uuid;
  v_tarjeta_id uuid;
begin
  if auth.uid() is null or not public.es_admin_actual() then
    raise exception 'No tienes permisos de administración.' using errcode = '42501';
  end if;
  select id into v_especialidad_id from public.especialidades
    where slug = p_categoria_slug and esta_activa limit 1;
  if v_especialidad_id is null then raise exception 'La categoría seleccionada no existe.'; end if;
  if p_codigo_tarjeta is not null then
    select id into v_tarjeta_id from public.tarjetas_fidelizacion
      where codigo = p_codigo_tarjeta and esta_activa limit 1;
    if v_tarjeta_id is null then raise exception 'La tarjeta de fidelización no existe o está inactiva.'; end if;
  end if;
  begin v_id := p_id::uuid; exception when invalid_text_representation then v_id := gen_random_uuid(); end;
  insert into public.servicios (
    id, especialidad_id, tarjeta_fidelizacion_id, nombre, resumen, descripcion,
    beneficios, ruta_imagen, precio_clp, duracion_minutos, esta_publicado, esta_activo, orden
  ) values (
    v_id, v_especialidad_id, v_tarjeta_id, btrim(p_nombre), left(btrim(p_descripcion), 160),
    btrim(p_descripcion), coalesce(p_beneficios, '[]'::jsonb), nullif(btrim(p_ruta_imagen), ''),
    p_precio_clp, p_duracion_minutos, true, p_esta_activo, 99
  ) on conflict (id) do update set
    especialidad_id = excluded.especialidad_id,
    tarjeta_fidelizacion_id = excluded.tarjeta_fidelizacion_id,
    nombre = excluded.nombre, resumen = excluded.resumen, descripcion = excluded.descripcion,
    beneficios = excluded.beneficios, ruta_imagen = excluded.ruta_imagen,
    precio_clp = excluded.precio_clp, duracion_minutos = excluded.duracion_minutos,
    esta_activo = excluded.esta_activo;
  return v_id;
end;
$$;

create or replace function public.guardar_promocion_admin_v2(
  p_id text, p_categoria text, p_titulo text, p_descripcion text,
  p_precio_normal_clp integer, p_precio_oferta_clp integer,
  p_condiciones text, p_comienza_en timestamptz, p_termina_en timestamptz,
  p_esta_publicado boolean
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if auth.uid() is null or not public.es_admin_actual() then
    raise exception 'No tienes permisos de administración.' using errcode = '42501';
  end if;
  if p_precio_normal_clp is not null and p_precio_normal_clp < 0
     or p_precio_oferta_clp is not null and p_precio_oferta_clp < 0
     or p_precio_normal_clp is not null and p_precio_oferta_clp is not null
        and p_precio_oferta_clp >= p_precio_normal_clp then
    raise exception 'Los precios de la promoción no son válidos.';
  end if;
  if p_comienza_en is not null and p_termina_en is not null and p_termina_en < p_comienza_en then
    raise exception 'La fecha de término debe ser posterior a la de inicio.';
  end if;
  begin v_id := p_id::uuid; exception when invalid_text_representation then v_id := gen_random_uuid(); end;
  insert into public.promociones (
    id, categoria, titulo, descripcion, precio_normal_clp, precio_oferta_clp,
    condiciones, comienza_en, termina_en, esta_publicado, orden
  ) values (
    v_id, nullif(btrim(p_categoria), ''), btrim(p_titulo), nullif(btrim(p_descripcion), ''),
    p_precio_normal_clp, p_precio_oferta_clp, nullif(btrim(p_condiciones), ''),
    p_comienza_en, p_termina_en, p_esta_publicado, 1
  ) on conflict (id) do update set
    categoria = excluded.categoria, titulo = excluded.titulo, descripcion = excluded.descripcion,
    precio_normal_clp = excluded.precio_normal_clp, precio_oferta_clp = excluded.precio_oferta_clp,
    condiciones = excluded.condiciones, comienza_en = excluded.comienza_en,
    termina_en = excluded.termina_en, esta_publicado = excluded.esta_publicado;
  return v_id;
end;
$$;

create or replace function public.cambiar_estado_promocion_admin(p_id uuid, p_esta_publicado boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not public.es_admin_actual() then
    raise exception 'No tienes permisos de administración.' using errcode = '42501';
  end if;
  update public.promociones set esta_publicado = p_esta_publicado where id = p_id;
  if not found then raise exception 'Promoción no encontrada.'; end if;
end;
$$;

create or replace function public.eliminar_promocion_admin(p_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not public.es_admin_actual() then
    raise exception 'No tienes permisos de administración.' using errcode = '42501';
  end if;
  delete from public.promociones where id = p_id;
  if not found then raise exception 'Promoción no encontrada.'; end if;
end;
$$;

-- Evita que las RPC antiguas puedan ser llamadas desde cuentas no autenticadas.
create or replace function public.guardar_servicio_admin(
  p_id text, p_categoria_slug text, p_nombre text, p_resumen text, p_descripcion text,
  p_precio_clp integer, p_duracion_minutos integer, p_ruta_imagen text, p_esta_activo boolean
) returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_especialidad_id uuid;
begin
  if auth.uid() is null or not public.es_admin_actual() then
    raise exception 'No tienes permisos de administración.' using errcode = '42501';
  end if;
  select id into v_especialidad_id from public.especialidades where slug = p_categoria_slug limit 1;
  if v_especialidad_id is null then raise exception 'La categoría seleccionada no existe.'; end if;
  begin v_id := p_id::uuid; exception when invalid_text_representation then v_id := gen_random_uuid(); end;
  insert into public.servicios (id, especialidad_id, nombre, resumen, descripcion, beneficios,
    ruta_imagen, precio_clp, duracion_minutos, esta_publicado, esta_activo, orden)
  values (v_id, v_especialidad_id, btrim(p_nombre), p_resumen, p_descripcion, '[]'::jsonb,
    nullif(p_ruta_imagen, ''), p_precio_clp, p_duracion_minutos, true, p_esta_activo, 99)
  on conflict (id) do update set especialidad_id = excluded.especialidad_id,
    nombre = excluded.nombre, resumen = excluded.resumen, descripcion = excluded.descripcion,
    ruta_imagen = excluded.ruta_imagen, precio_clp = excluded.precio_clp,
    duracion_minutos = excluded.duracion_minutos, esta_activo = excluded.esta_activo;
  return v_id;
end;
$$;

create or replace function public.guardar_promocion_admin(
  p_id text, p_categoria text, p_titulo text, p_descripcion text, p_condiciones text,
  p_esta_publicado boolean
) returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  if auth.uid() is null or not public.es_admin_actual() then
    raise exception 'No tienes permisos de administración.' using errcode = '42501';
  end if;
  begin v_id := p_id::uuid; exception when invalid_text_representation then v_id := gen_random_uuid(); end;
  insert into public.promociones (id, categoria, titulo, descripcion, condiciones, esta_publicado, orden)
  values (v_id, p_categoria, btrim(p_titulo), p_descripcion, p_condiciones, p_esta_publicado, 1)
  on conflict (id) do update set categoria = excluded.categoria, titulo = excluded.titulo,
    descripcion = excluded.descripcion, condiciones = excluded.condiciones,
    esta_publicado = excluded.esta_publicado;
  return v_id;
end;
$$;

create or replace function public.registrar_atencion_y_sello_admin(
  p_clienta_id uuid, p_servicio_id uuid,
  p_realizado_en date default current_date, p_notas text default null
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_servicio public.servicios;
  v_tarjeta public.tarjetas_fidelizacion;
  v_ciclo public.ciclos_fidelizacion;
  v_atencion public.atenciones;
  v_sellos integer := 0;
  v_siguiente_ciclo integer;
begin
  if v_uid is null or not public.es_admin_actual() then
    raise exception 'No tienes permisos de administración.' using errcode = '42501';
  end if;
  select * into v_servicio from public.servicios where id = p_servicio_id;
  if not found then raise exception 'Servicio no encontrado.'; end if;
  if v_servicio.tarjeta_fidelizacion_id is not null then
    select * into v_tarjeta from public.tarjetas_fidelizacion
      where id = v_servicio.tarjeta_fidelizacion_id and esta_activa;
    if not found then raise exception 'La tarjeta de fidelización está inactiva.'; end if;
    select * into v_ciclo from public.ciclos_fidelizacion
      where clienta_id = p_clienta_id and tarjeta_fidelizacion_id = v_tarjeta.id and estado = 'active'
      order by numero_ciclo desc limit 1;
    if not found then
      if exists (select 1 from public.ciclos_fidelizacion
        where clienta_id = p_clienta_id and tarjeta_fidelizacion_id = v_tarjeta.id and estado = 'reward_pending') then
        raise exception 'La clienta tiene una recompensa pendiente de canje en esta tarjeta.';
      end if;
      select coalesce(max(numero_ciclo), 0) + 1 into v_siguiente_ciclo
        from public.ciclos_fidelizacion where clienta_id = p_clienta_id and tarjeta_fidelizacion_id = v_tarjeta.id;
      insert into public.ciclos_fidelizacion (clienta_id, tarjeta_fidelizacion_id, numero_ciclo, estado,
        sellos_requeridos_copia, iniciado_en, vence_en, descripcion_recompensa_copia)
      values (p_clienta_id, v_tarjeta.id, v_siguiente_ciclo, 'active', v_tarjeta.sellos_requeridos,
        now(), now() + make_interval(days => v_tarjeta.dias_vigencia), v_tarjeta.descripcion_recompensa)
      returning * into v_ciclo;
    end if;
  end if;
  insert into public.atenciones (clienta_id, servicio_id, especialidad_id, precio_acordado_clp,
    realizado_en, notas, registrado_por)
  values (p_clienta_id, v_servicio.id, v_servicio.especialidad_id,
    coalesce(v_servicio.precio_clp, 0), p_realizado_en,
    nullif(btrim(coalesce(p_notas, '')), ''), v_uid)
  returning * into v_atencion;
  if v_servicio.tarjeta_fidelizacion_id is not null then
    select count(*) into v_sellos from public.sellos_fidelizacion
      where ciclo_id = v_ciclo.id and anulado_en is null;
    insert into public.sellos_fidelizacion (ciclo_id, atencion_id, posicion, creado_por)
      values (v_ciclo.id, v_atencion.id, v_sellos + 1, v_uid);
    v_sellos := v_sellos + 1;
    if v_sellos >= v_ciclo.sellos_requeridos_copia then
      update public.ciclos_fidelizacion set estado = 'reward_pending', completado_en = now()
        where id = v_ciclo.id;
    end if;
  end if;
  insert into public.registros_auditoria (tipo_actor, administrador_id, clienta_id, accion,
    tabla_entidad, entidad_id, datos_nuevos)
  values ('admin', v_uid, p_clienta_id, 'atencion_registrada', 'atenciones', v_atencion.id,
    jsonb_build_object('servicio', v_servicio.nombre, 'tarjeta', v_tarjeta.codigo, 'sellos', v_sellos));
  return jsonb_build_object('atencion_id', v_atencion.id,
    'ciclo_id', v_ciclo.id, 'sellos', v_sellos,
    'requeridos', v_ciclo.sellos_requeridos_copia,
    'completada', coalesce(v_sellos >= v_ciclo.sellos_requeridos_copia, false));
end;
$$;

revoke all on function public.guardar_servicio_admin_v2(text,text,text,text,text,jsonb,integer,integer,text,boolean) from public, anon;
revoke all on function public.guardar_promocion_admin_v2(text,text,text,text,integer,integer,text,timestamptz,timestamptz,boolean) from public, anon;
revoke all on function public.cambiar_estado_promocion_admin(uuid,boolean) from public, anon;
revoke all on function public.guardar_servicio_admin(text,text,text,text,text,integer,integer,text,boolean) from public, anon;
revoke all on function public.guardar_promocion_admin(text,text,text,text,text,boolean) from public, anon;
revoke all on function public.eliminar_promocion_admin(uuid) from public, anon;
revoke all on function public.registrar_atencion_y_sello_admin(uuid,uuid,date,text) from public, anon;
grant execute on function public.guardar_servicio_admin_v2(text,text,text,text,text,jsonb,integer,integer,text,boolean) to authenticated;
grant execute on function public.guardar_promocion_admin_v2(text,text,text,text,integer,integer,text,timestamptz,timestamptz,boolean) to authenticated;
grant execute on function public.cambiar_estado_promocion_admin(uuid,boolean) to authenticated;
grant execute on function public.guardar_servicio_admin(text,text,text,text,text,integer,integer,text,boolean) to authenticated;
grant execute on function public.guardar_promocion_admin(text,text,text,text,text,boolean) to authenticated;
grant execute on function public.eliminar_promocion_admin(uuid) to authenticated;
grant execute on function public.registrar_atencion_y_sello_admin(uuid,uuid,date,text) to authenticated;

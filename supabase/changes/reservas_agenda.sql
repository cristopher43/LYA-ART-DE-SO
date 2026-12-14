-- =====================================================================
-- Reservas y agenda: Supabase como registro oficial
-- Proyecto: scescgipbvagiuspkyso  ·  Migración NO destructiva
--
-- NOTA: esta es la versión corregida para el esquema real (confirmada al
-- ejecutarla). Los bloques A-C se aplicaron tal cual; D y E se corrigieron
-- para calzar con:
--   - reservas.estado = text con CHECK (NO es enum)
--   - perfiles_administradores: id (auth.uid) y esta_activa (no usuario_auth_id/activo)
--   - fechas_bloqueadas: sin columna creado_en
--
-- Ejecutar POR BLOQUES (A, B, C, D, E). Si un bloque falla, no seguir.
-- El bloque A falla si hoy existen reservas solapadas (ver Paso 0).
-- =====================================================================


-- ---------------------------------------------------------------------
-- A) Anti-doble reserva a prueba de concurrencia
--    Una sola profesional atendiendo: ninguna reserva "viva" puede
--    solaparse con otra. Hora de término = inicio de otra => permitido.
-- ---------------------------------------------------------------------
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'reservas_sin_solape') then
    alter table public.reservas
      add constraint reservas_sin_solape
      exclude using gist (tstzrange(comienza_en, termina_en, '[)') with &&)
      where (estado in ('requested', 'awaiting_deposit', 'confirmed'));
  end if;
end
$$;


-- ---------------------------------------------------------------------
-- B) Agenda pública: SOLO rangos ocupados, sin datos personales
-- ---------------------------------------------------------------------
create or replace function public.horas_ocupadas(p_desde timestamptz, p_hasta timestamptz)
returns table (comienza_en timestamptz, termina_en timestamptz)
language sql stable security definer set search_path = '' as $$
  select r.comienza_en, r.termina_en
    from public.reservas r
   where r.estado in ('requested', 'awaiting_deposit', 'confirmed')
     and r.comienza_en < p_hasta and r.termina_en > p_desde
  union all
  select b.comienza_en, b.termina_en
    from public.fechas_bloqueadas b
   where b.comienza_en < p_hasta and b.termina_en > p_desde;
$$;

revoke all on function public.horas_ocupadas(timestamptz, timestamptz) from public;
grant execute on function public.horas_ocupadas(timestamptz, timestamptz) to anon, authenticated;


-- ---------------------------------------------------------------------
-- C) Validación de horario en el servidor (zona America/Santiago)
--    Se llama desde solicitar_reserva_clienta / solicitar_reserva_rapida
--    con:  perform public.validar_horario_reserva(v_inicio, v_fin);
--    (el EXCLUDE del bloque A cubre el doble-booking; esto cubre
--     horario de atención, días cerrados y bloqueos)
--    Supone: horarios_atencion(dia_semana 0=domingo, esta_abierto,
--            abre_a_las time, cierra_a_las time)
-- ---------------------------------------------------------------------
create or replace function public.validar_horario_reserva(p_inicio timestamptz, p_fin timestamptz)
returns void
language plpgsql stable security definer set search_path = '' as $$
declare
  v_ini timestamp := p_inicio at time zone 'America/Santiago';
  v_fin timestamp := p_fin    at time zone 'America/Santiago';
  h record;
begin
  if p_inicio <= now() then
    raise exception 'Selecciona una fecha y hora futuras.' using errcode = '22023';
  end if;

  select * into h from public.horarios_atencion
   where dia_semana = extract(dow from v_ini)::int;

  if not found or not h.esta_abierto or h.abre_a_las is null or h.cierra_a_las is null then
    raise exception 'Ese día no hay atención.' using errcode = '22023';
  end if;

  if v_fin::date <> v_ini::date
     or v_ini::time < h.abre_a_las
     or v_fin::time > h.cierra_a_las then
    raise exception 'Esa hora está fuera del horario de atención.' using errcode = '22023';
  end if;

  if exists (
    select 1 from public.fechas_bloqueadas b
     where b.comienza_en < p_fin and b.termina_en > p_inicio
  ) then
    raise exception 'Esa fecha está bloqueada.' using errcode = '22023';
  end if;
end;
$$;

revoke all on function public.validar_horario_reserva(timestamptz, timestamptz) from public;


-- ---------------------------------------------------------------------
-- D) Cambio de estado de reservas (admin) con transiciones válidas
--    CORREGIDO: reservas.estado es text + CHECK (no enum).
--    Flujo sin pagos: requested -> confirmed -> finished / no_show / cancelled
--    (awaiting_deposit se tolera solo para reservas ya existentes)
-- ---------------------------------------------------------------------
create or replace function public.cambiar_estado_reserva_admin(
  p_id uuid,
  p_estado text,
  p_motivo text default null
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_actual text;
begin
  if auth.uid() is null or not public.es_admin_actual() then
    raise exception 'No tienes permisos de administración.' using errcode = '42501';
  end if;

  select r.estado into v_actual
    from public.reservas r where r.id = p_id for update;
  if not found then
    raise exception 'Reserva no encontrada.';
  end if;

  if not (
       (v_actual = 'requested'        and p_estado in ('awaiting_deposit', 'confirmed', 'cancelled'))
    or (v_actual = 'awaiting_deposit' and p_estado in ('confirmed', 'cancelled'))
    or (v_actual = 'confirmed'        and p_estado in ('finished', 'no_show', 'cancelled'))
  ) then
    raise exception 'Transición no permitida: % -> %', v_actual, p_estado using errcode = '22023';
  end if;

  update public.reservas
     set estado = p_estado,
         confirmado_en      = case when p_estado = 'confirmed' then now() else confirmado_en end,
         confirmado_por     = case when p_estado = 'confirmed' then auth.uid() else confirmado_por end,
         cancelado_en       = case when p_estado = 'cancelled' then now() else cancelado_en end,
         motivo_cancelacion = case when p_estado = 'cancelled' then nullif(btrim(p_motivo), '') else motivo_cancelacion end,
         vence_abono_en     = case when p_estado = 'awaiting_deposit' then now() + interval '2 days' else vence_abono_en end
   where id = p_id;
end;
$$;

revoke all on function public.cambiar_estado_reserva_admin(uuid, text, text) from public;
grant execute on function public.cambiar_estado_reserva_admin(uuid, text, text) to authenticated;


-- ---------------------------------------------------------------------
-- E) Bloqueos de agenda (admin)
--    CORREGIDO: perfiles_administradores usa id/esta_activa; fechas_bloqueadas
--    no tiene creado_en. DROP necesario porque cambió el tipo de retorno.
-- ---------------------------------------------------------------------
drop function if exists public.listar_bloqueos_admin();

create or replace function public.listar_bloqueos_admin()
returns table (id uuid, comienza_en timestamptz, termina_en timestamptz, motivo text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null or not public.es_admin_actual() then
    raise exception 'No tienes permisos de administración.' using errcode = '42501';
  end if;
  return query
    select b.id, b.comienza_en, b.termina_en, b.motivo
      from public.fechas_bloqueadas b
     order by b.comienza_en desc;
end;
$$;

create or replace function public.guardar_bloqueo_admin(
  p_comienza_en timestamptz,
  p_termina_en timestamptz,
  p_motivo text default null
) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
  v_perfil uuid;
begin
  if auth.uid() is null or not public.es_admin_actual() then
    raise exception 'No tienes permisos de administración.' using errcode = '42501';
  end if;
  if p_comienza_en >= p_termina_en then
    raise exception 'El inicio del bloqueo debe ser anterior al término.' using errcode = '22023';
  end if;

  select p.id into v_perfil
    from public.perfiles_administradores p
   where p.id = auth.uid() and p.esta_activa
   limit 1;
  if v_perfil is null then
    raise exception 'Perfil de administración no encontrado.' using errcode = '42501';
  end if;

  insert into public.fechas_bloqueadas (comienza_en, termina_en, motivo, creado_por)
  values (p_comienza_en, p_termina_en, nullif(btrim(p_motivo), ''), v_perfil)
  returning id into v_id;
  return v_id;
end;
$$;

create or replace function public.eliminar_bloqueo_admin(p_id uuid)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or not public.es_admin_actual() then
    raise exception 'No tienes permisos de administración.' using errcode = '42501';
  end if;
  delete from public.fechas_bloqueadas where id = p_id;
  if not found then raise exception 'Bloqueo no encontrado.'; end if;
end;
$$;

revoke all on function public.listar_bloqueos_admin() from public;
revoke all on function public.guardar_bloqueo_admin(timestamptz, timestamptz, text) from public;
revoke all on function public.eliminar_bloqueo_admin(uuid) from public;
grant execute on function public.listar_bloqueos_admin() to authenticated;
grant execute on function public.guardar_bloqueo_admin(timestamptz, timestamptz, text) to authenticated;
grant execute on function public.eliminar_bloqueo_admin(uuid) to authenticated;


-- ---------------------------------------------------------------------
-- F) Cancelaci?n por la propia clienta (sesi?n con cuenta)
--    PENDIENTE DE EJECUTAR en Supabase. La app (Mi cuenta) lo llama.
--    Reservas r?pidas (sin cuenta/sesi?n) no pueden cancelar por RPC: se
--    indican por WhatsApp/contacto.
-- ---------------------------------------------------------------------
create or replace function public.cancelar_mi_reserva(p_id uuid, p_motivo text default null)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_clienta_id uuid;
  v_actual text;
  v_propietaria uuid;
begin
  if auth.uid() is null then
    raise exception 'Debes iniciar sesi?n.' using errcode = '42501';
  end if;

  select c.id into v_clienta_id
    from public.clientas c
   where c.usuario_auth_id = auth.uid()
   limit 1;
  if v_clienta_id is null then
    raise exception 'No se encontr? tu ficha de clienta.' using errcode = '42501';
  end if;

  select r.estado, r.clienta_id into v_actual, v_propietaria
    from public.reservas r where r.id = p_id for update;
  if not found then
    raise exception 'Reserva no encontrada.';
  end if;
  if v_propietaria <> v_clienta_id then
    raise exception 'No puedes cancelar esta reserva.' using errcode = '42501';
  end if;
  if v_actual not in ('requested', 'awaiting_deposit', 'confirmed') then
    raise exception 'Esta reserva ya no se puede cancelar.' using errcode = '22023';
  end if;

  update public.reservas
     set estado = 'cancelled',
         cancelado_en = now(),
         motivo_cancelacion = nullif(btrim(p_motivo), '')
   where id = p_id;
end;
$$;
revoke all on function public.cancelar_mi_reserva(uuid, text) from public;
grant execute on function public.cancelar_mi_reserva(uuid, text) to authenticated;

-- ---------------------------------------------------------------------
-- PENDIENTE (Paso 2, requiere resultado 0.4): reescribir
--   solicitar_reserva_clienta / solicitar_reserva_rapida para que:
--   - calculen duraci?n/precio desde public.servicios (servidor)
--   - llamen perform public.validar_horario_reserva(v_inicio, v_fin)
--   - devuelvan el uuid de la reserva nueva
--   - NO capturen 23P01 (EXCLUDE) para que la app lo traduzca
-- ---------------------------------------------------------------------

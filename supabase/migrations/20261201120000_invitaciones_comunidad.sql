-- ============================================================
-- Invitación por comunidad
-- ============================================================
--
-- Cada comunidad tiene un enlace de invitación único (/unirse/CODIGO) que la
-- junta reparte a los vecinos. Con él, cada vecino elige su casa o piso y se
-- registra con su teléfono o su correo. En cada vivienda pueden registrarse
-- como máximo dos personas (titular y copropietario).
--
-- El registro se hace en el servidor con la clave de servicio: las funciones
-- de esta migración que dan de alta solo las puede ejecutar service_role.

-- ------------------------------------------------------------
-- 1. Código de invitación
-- ------------------------------------------------------------
-- 8 caracteres sin los que se confunden al dictarlos (0/O, 1/I).
create or replace function public.generar_codigo_invitacion()
returns text
language plpgsql
volatile
set search_path = public, extensions, pg_temp
as $$
declare
  v_alfabeto constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_bytes bytea;
  v_codigo text;
  i integer;
begin
  loop
    v_bytes := extensions.gen_random_bytes(8);
    v_codigo := '';
    for i in 0..7 loop
      v_codigo := v_codigo || substr(v_alfabeto, (get_byte(v_bytes, i) % 32) + 1, 1);
    end loop;
    exit when not exists (
      select 1 from public.enlaces_invitacion e where e.codigo = v_codigo
    );
  end loop;
  return v_codigo;
end;
$$;

create table if not exists public.enlaces_invitacion (
  comunidad_id uuid primary key references public.comunidades (id) on delete cascade,
  codigo text not null unique,
  esta_activo boolean not null default true,
  creado_por uuid references public.perfiles (id) on delete set null,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  constraint enlaces_invitacion_codigo_valido check (codigo ~ '^[A-Z0-9]{6,16}$')
);

comment on table public.enlaces_invitacion is
  'Enlace de invitación de cada comunidad (/unirse/CODIGO). Lo ve y lo envía quien gestiona vecinos.';

drop trigger if exists tr_enlaces_invitacion_actualizado on public.enlaces_invitacion;
create trigger tr_enlaces_invitacion_actualizado
  before update on public.enlaces_invitacion
  for each row execute function public.marcar_actualizado_en();

alter table public.enlaces_invitacion enable row level security;

-- El código solo lo ve quien puede dar de alta vecinos (no todos los
-- vecinos), para que la junta decida a quién se lo pasa.
drop policy if exists "enlaces_invitacion_gestion" on public.enlaces_invitacion;
create policy "enlaces_invitacion_gestion" on public.enlaces_invitacion
  for all to authenticated
  using (public.puede_gestionar_vecinos(comunidad_id))
  with check (public.puede_gestionar_vecinos(comunidad_id));

-- Toda comunidad nueva nace con su enlace.
create or replace function public.tr_crear_enlace_invitacion()
returns trigger
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
begin
  insert into public.enlaces_invitacion (comunidad_id, codigo, creado_por)
  values (new.id, public.generar_codigo_invitacion(), auth.uid())
  on conflict (comunidad_id) do nothing;
  return new;
end;
$$;

drop trigger if exists tr_comunidades_enlace_invitacion on public.comunidades;
create trigger tr_comunidades_enlace_invitacion
  after insert on public.comunidades
  for each row execute function public.tr_crear_enlace_invitacion();

-- Las comunidades que ya existen también tienen el suyo.
insert into public.enlaces_invitacion (comunidad_id, codigo)
select c.id, public.generar_codigo_invitacion()
  from public.comunidades c
 where not exists (
   select 1 from public.enlaces_invitacion e where e.comunidad_id = c.id
 );

-- Cambiar el código invalida el enlace anterior.
create or replace function public.renovar_codigo_invitacion(p_comunidad_id uuid)
returns text
language plpgsql
security definer
set search_path = public, extensions, pg_temp
as $$
declare
  v_codigo text;
begin
  if not public.puede_gestionar_vecinos(p_comunidad_id) then
    raise exception 'Sin permiso para cambiar la invitación' using errcode = '42501';
  end if;

  v_codigo := public.generar_codigo_invitacion();

  insert into public.enlaces_invitacion (comunidad_id, codigo, creado_por, esta_activo)
  values (p_comunidad_id, v_codigo, auth.uid(), true)
  on conflict (comunidad_id) do update
    set codigo = excluded.codigo,
        creado_por = excluded.creado_por,
        esta_activo = true;

  return v_codigo;
end;
$$;

revoke all on function public.generar_codigo_invitacion() from public, anon, authenticated;
revoke all on function public.renovar_codigo_invitacion(uuid) from public, anon;
grant execute on function public.renovar_codigo_invitacion(uuid) to authenticated;

-- ------------------------------------------------------------
-- 2. Personas con cuenta en cada vivienda
-- ------------------------------------------------------------
-- Cuenta a quien es titular vigente con cuenta o tiene la vivienda como
-- principal. Es lo que limita a dos personas por casa o piso.
create or replace function public.personas_en_vivienda(
  p_finca_id uuid,
  p_excluir uuid default null
)
returns integer
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select count(distinct u)::integer
    from (
      select t.usuario_id as u
        from public.titulares t
       where t.finca_id = p_finca_id
         and t.usuario_id is not null
         and (t.hasta is null or t.hasta >= current_date)
      union
      select m.usuario_id
        from public.miembros m
       where m.finca_principal_id = p_finca_id
         and m.estado = 'activo'
    ) personas
   where u is distinct from p_excluir;
$$;

revoke all on function public.personas_en_vivienda(uuid, uuid) from public, anon;
grant execute on function public.personas_en_vivienda(uuid, uuid) to authenticated;

-- ------------------------------------------------------------
-- 3. Datos públicos de una invitación (página /unirse/CODIGO)
-- ------------------------------------------------------------
create or replace function public.datos_invitacion(p_codigo text)
returns table (
  comunidad_id uuid,
  nombre text,
  direccion text,
  ciudad text,
  finca_id uuid,
  finca_codigo text,
  finca_tipo text,
  finca_numero integer,
  personas integer
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select c.id,
         c.nombre,
         c.direccion,
         c.ciudad,
         f.id,
         f.codigo,
         f.tipo::text,
         f.numero,
         public.personas_en_vivienda(f.id)
    from public.enlaces_invitacion e
    join public.comunidades c on c.id = e.comunidad_id
    left join public.fincas f
      on f.comunidad_id = c.id
     and f.tipo in ('casa', 'piso', 'vivienda')
   where e.codigo = upper(btrim(p_codigo))
     and e.esta_activo
   order by f.tipo, f.numero nulls last, f.codigo;
$$;

revoke all on function public.datos_invitacion(text) from public, anon, authenticated;
grant execute on function public.datos_invitacion(text) to service_role;

-- ------------------------------------------------------------
-- 4. Unirse a la comunidad con la invitación
-- ------------------------------------------------------------
-- Bloquea la vivienda mientras comprueba las plazas, para que dos vecinos
-- que se registran a la vez no acaben siendo tres en la misma casa.
create or replace function public.unirse_con_invitacion(
  p_codigo text,
  p_finca_id uuid,
  p_usuario_id uuid,
  p_nombre text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_comunidad_id uuid;
  v_finca record;
  v_personas integer;
  v_titular_id uuid;
  v_total integer;
  v_base numeric(5,2);
  v_acumulado numeric(5,2) := 0;
  v_posicion integer := 0;
  v_gestores uuid[];
  r record;
begin
  select e.comunidad_id
    into v_comunidad_id
    from public.enlaces_invitacion e
   where e.codigo = upper(btrim(p_codigo))
     and e.esta_activo;

  if v_comunidad_id is null then
    raise exception 'invitacion_no_valida' using errcode = 'P0001';
  end if;

  select f.id, f.codigo
    into v_finca
    from public.fincas f
   where f.id = p_finca_id
     and f.comunidad_id = v_comunidad_id
     and f.tipo in ('casa', 'piso', 'vivienda')
   for update;

  if not found then
    raise exception 'vivienda_no_valida' using errcode = 'P0001';
  end if;

  if exists (
    select 1 from public.miembros m
     where m.comunidad_id = v_comunidad_id
       and m.usuario_id = p_usuario_id
  ) then
    raise exception 'ya_es_miembro' using errcode = 'P0001';
  end if;

  v_personas := public.personas_en_vivienda(p_finca_id, p_usuario_id);
  if v_personas >= 2 then
    raise exception 'vivienda_completa' using errcode = 'P0001';
  end if;

  insert into public.miembros (comunidad_id, usuario_id, rol, estado, finca_principal_id)
  values (v_comunidad_id, p_usuario_id, 'vecino', 'activo', p_finca_id);

  -- Si la junta ya había apuntado a esta persona como titular sin cuenta
  -- (solo el nombre), se le enlaza en lugar de añadir otro titular.
  select t.id
    into v_titular_id
    from public.titulares t
   where t.finca_id = p_finca_id
     and t.usuario_id is null
     and lower(btrim(t.nombre)) = lower(btrim(p_nombre))
   order by t.creado_en
   limit 1;

  if v_titular_id is not null then
    update public.titulares
       set usuario_id = p_usuario_id
     where id = v_titular_id;
  elsif not exists (
    select 1 from public.titulares t
     where t.finca_id = p_finca_id and t.usuario_id = p_usuario_id
  ) then
    insert into public.titulares (finca_id, usuario_id, nombre, tipo, porcentaje)
    values (p_finca_id, p_usuario_id, btrim(p_nombre), 'propietario', 100);
  end if;

  -- Reparto a partes iguales entre los titulares vigentes de la vivienda.
  select count(*) into v_total
    from public.titulares t
   where t.finca_id = p_finca_id
     and (t.hasta is null or t.hasta >= current_date);

  if v_total > 0 then
    v_base := floor((100.0 / v_total) * 100) / 100;
    for r in
      select t.id
        from public.titulares t
       where t.finca_id = p_finca_id
         and (t.hasta is null or t.hasta >= current_date)
       order by t.creado_en, t.id
    loop
      v_posicion := v_posicion + 1;
      if v_posicion = v_total then
        update public.titulares set porcentaje = 100 - v_acumulado where id = r.id;
      else
        update public.titulares set porcentaje = v_base where id = r.id;
        v_acumulado := v_acumulado + v_base;
      end if;
    end loop;
  end if;

  -- Aviso a quien gestiona los vecinos de la comunidad.
  select coalesce(array_agg(m.usuario_id), '{}')
    into v_gestores
    from public.miembros m
    left join public.roles r2 on r2.clave = m.rol::text
   where m.comunidad_id = v_comunidad_id
     and m.estado = 'activo'
     and m.usuario_id <> p_usuario_id
     and coalesce(r2.gestiona_vecinos, m.rol in ('presidente', 'vicepresidente', 'secretario'));

  perform public.crear_avisos(
    v_comunidad_id,
    v_gestores,
    'vecino',
    btrim(p_nombre) || ' se ha unido a la comunidad',
    'Se ha registrado con la invitación en ' || v_finca.codigo || '.',
    '/vecinos'
  );

  return jsonb_build_object(
    'comunidad_id', v_comunidad_id,
    'finca_codigo', v_finca.codigo,
    'copropietario', v_personas = 1
  );
end;
$$;

revoke all on function public.unirse_con_invitacion(text, uuid, uuid, text) from public, anon, authenticated;
grant execute on function public.unirse_con_invitacion(text, uuid, uuid, text) to service_role;

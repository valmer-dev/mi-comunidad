-- ============================================================
-- Saldo en cuenta visible para todos los miembros
-- ============================================================
-- El Panel muestra la tarjeta "Saldo en cuenta" a todos los roles. Quien no
-- tiene ver_finanzas (por ejemplo, el vocal) no puede leer gastos, ingresos
-- ni pagos, y no debe poder hacerlo. Esta funcion devuelve solo la cifra
-- total, sin el detalle, a cualquier miembro activo de la comunidad.
--
-- Mismo calculo que cargarTesoreria (src/lib/datos-tesoreria.ts):
-- saldo = saldo inicial + cuotas cobradas + otros ingresos - gastos, desde
-- la fecha del saldo inicial.

create or replace function public.saldo_en_cuenta(p_comunidad_id uuid)
returns numeric
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  with c as (
    select saldo_inicial,
           coalesce(saldo_inicial_fecha, date '2000-01-01') as desde
      from public.comunidades
     where id = p_comunidad_id
  )
  select coalesce(c.saldo_inicial, 0)
       + coalesce((
           select sum(p.importe)
             from public.pagos p
             join public.recibos r on r.id = p.recibo_id
            where r.comunidad_id = p_comunidad_id
              and p.fecha >= c.desde
         ), 0)
       + coalesce((
           select sum(i.importe)
             from public.ingresos i
            where i.comunidad_id = p_comunidad_id
              and i.fecha >= c.desde
         ), 0)
       - coalesce((
           select sum(g.total)
             from public.gastos g
            where g.comunidad_id = p_comunidad_id
              and g.fecha >= c.desde
         ), 0)
    from c
   where public.es_miembro(p_comunidad_id) or public.es_admin_plataforma();
$$;

revoke all on function public.saldo_en_cuenta(uuid) from public;
grant execute on function public.saldo_en_cuenta(uuid) to authenticated;

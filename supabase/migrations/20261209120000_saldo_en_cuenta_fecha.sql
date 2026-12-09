-- ============================================================
-- Fecha a la que corresponde el saldo en cuenta
-- ============================================================
-- La tarjeta "Saldo en cuenta" del Panel indica hasta qué fecha llegan los
-- movimientos registrados: la del último cobro, ingreso o gasto que entra en
-- el cálculo del saldo (los mismos que suma saldo_en_cuenta). Sin ningún
-- movimiento, la fecha del saldo inicial. No se cuentan movimientos con fecha
-- futura.
--
-- Igual que saldo_en_cuenta, la puede pedir cualquier miembro activo: devuelve
-- solo una fecha, sin detalle de los movimientos.

create or replace function public.saldo_en_cuenta_fecha(p_comunidad_id uuid)
returns date
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  with c as (
    select saldo_inicial_fecha,
           coalesce(saldo_inicial_fecha, date '2000-01-01') as desde
      from public.comunidades
     where id = p_comunidad_id
  )
  select coalesce(
           greatest(
             (select max(p.fecha)
                from public.pagos p
                join public.recibos r on r.id = p.recibo_id
               where r.comunidad_id = p_comunidad_id
                 and p.fecha >= c.desde
                 and p.fecha <= current_date),
             (select max(i.fecha)
                from public.ingresos i
               where i.comunidad_id = p_comunidad_id
                 and i.fecha >= c.desde
                 and i.fecha <= current_date),
             (select max(g.fecha)
                from public.gastos g
               where g.comunidad_id = p_comunidad_id
                 and g.fecha >= c.desde
                 and g.fecha <= current_date)
           ),
           c.saldo_inicial_fecha
         )
    from c
   where public.es_miembro(p_comunidad_id) or public.es_admin_plataforma();
$$;

revoke all on function public.saldo_en_cuenta_fecha(uuid) from public;
grant execute on function public.saldo_en_cuenta_fecha(uuid) to authenticated;

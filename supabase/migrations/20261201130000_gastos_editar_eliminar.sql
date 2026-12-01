-- ============================================================
-- Editar y eliminar gastos
-- ============================================================
--
-- La app ya deja editar y eliminar gastos a quien puede editar finanzas
-- (politica gastos_escritura, "for all", con puede_editar_finanzas). Hasta
-- ahora ese permiso lo tenian el administrador de plataforma, el presidente y
-- el administrador de fincas. Se anade el vicepresidente, que sustituye al
-- presidente. Se puede quitar desde Plataforma > Roles.

update public.roles
   set edita_finanzas = true
 where clave = 'vicepresidente';

-- La politica de escritura de gastos cubre insertar, editar y eliminar. Se
-- vuelve a crear por si en algun entorno faltara.
drop policy if exists "gastos_escritura" on public.gastos;
create policy "gastos_escritura" on public.gastos
  for all to authenticated
  using (public.puede_editar_finanzas(comunidad_id))
  with check (public.puede_editar_finanzas(comunidad_id));

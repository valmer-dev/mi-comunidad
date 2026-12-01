import { crearClienteServidor } from "@/lib/supabase/servidor";
import { MAXIMO_POR_VIVIENDA, urlApp } from "@/lib/invitaciones";
import { TarjetaInvitacion } from "./TarjetaInvitacion";

/**
 * Enlace de invitación de una comunidad con el resumen de viviendas
 * registradas. Se muestra en Plataforma y en Vecinos a quien gestiona vecinos.
 */
export async function InvitacionComunidad({
  comunidadId,
  nombreComunidad,
}: {
  comunidadId: string;
  nombreComunidad: string;
}) {
  const supabase = await crearClienteServidor();

  const [{ data: enlace }, { data: fincas }, { data: miembros }] = await Promise.all([
    supabase
      .from("enlaces_invitacion")
      .select("codigo, esta_activo")
      .eq("comunidad_id", comunidadId)
      .maybeSingle(),
    supabase
      .from("fincas")
      .select("id")
      .eq("comunidad_id", comunidadId)
      .in("tipo", ["casa", "piso", "vivienda"]),
    supabase
      .from("miembros")
      .select("usuario_id, finca_principal_id")
      .eq("comunidad_id", comunidadId)
      .eq("estado", "activo")
      .not("finca_principal_id", "is", null),
  ]);

  const idsFincas = (fincas ?? []).map((finca) => finca.id);
  const { data: titulares } = idsFincas.length
    ? await supabase
        .from("titulares")
        .select("finca_id, usuario_id")
        .in("finca_id", idsFincas)
        .not("usuario_id", "is", null)
    : { data: [] };

  const personas = new Map<string, Set<string>>();
  const anotar = (fincaId: string | null, usuarioId: string | null) => {
    if (!fincaId || !usuarioId) return;
    const conjunto = personas.get(fincaId) ?? new Set<string>();
    conjunto.add(usuarioId);
    personas.set(fincaId, conjunto);
  };
  for (const fila of miembros ?? []) anotar(fila.finca_principal_id, fila.usuario_id);
  for (const fila of titulares ?? []) anotar(fila.finca_id, fila.usuario_id);

  let conAlguien = 0;
  let completas = 0;
  for (const id of idsFincas) {
    const cantidad = personas.get(id)?.size ?? 0;
    if (cantidad > 0) conAlguien += 1;
    if (cantidad >= MAXIMO_POR_VIVIENDA) completas += 1;
  }

  return (
    <TarjetaInvitacion
      comunidadId={comunidadId}
      nombreComunidad={nombreComunidad}
      codigo={enlace?.codigo ?? null}
      activo={enlace?.esta_activo ?? false}
      urlBase={urlApp()}
      viviendas={{ total: idsFincas.length, conAlguien, completas }}
    />
  );
}

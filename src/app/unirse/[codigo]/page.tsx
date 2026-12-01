import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, ShieldAlert } from "lucide-react";
import { abrirComunidad } from "@/app/acciones/plataforma";
import { cerrarSesion } from "@/app/acciones/autenticacion";
import { obtenerUsuarioActual } from "@/lib/auth";
import { codigoValido, MAXIMO_POR_VIVIENDA, normalizarCodigo } from "@/lib/invitaciones";
import { crearClienteAdmin } from "@/lib/supabase/admin";
import { MarcoUnirse } from "../Marco";
import { FormularioUnirse, type ViviendaInvitacion } from "./FormularioUnirse";

export const metadata: Metadata = { title: "Invitación a la comunidad" };

export default async function PaginaInvitacion({
  params,
}: {
  params: Promise<{ codigo: string }>;
}) {
  const codigo = normalizarCodigo(decodeURIComponent((await params).codigo));
  const admin = crearClienteAdmin();

  const { data: filas } = codigoValido(codigo)
    ? await admin.rpc("datos_invitacion", { p_codigo: codigo })
    : { data: null };

  if (!filas || filas.length === 0) {
    return (
      <MarcoUnirse titulo="Invitación no válida">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 size-5 shrink-0 text-atencion" aria-hidden />
          <p className="text-[15px] leading-relaxed text-suave">
            Este enlace no existe o la comunidad lo ha desactivado. Pide a la junta o al
            administrador el enlace actual.
          </p>
        </div>
        <Link href="/unirse" className="boton boton-borde mt-6 w-full">
          Escribir otro código
        </Link>
      </MarcoUnirse>
    );
  }

  const comunidad = filas[0];
  const viviendas: ViviendaInvitacion[] = filas
    .filter((fila) => fila.finca_id && fila.finca_codigo)
    .map((fila) => ({
      id: fila.finca_id!,
      codigo: fila.finca_codigo!,
      tipo: fila.finca_tipo ?? "vivienda",
      personas: fila.personas ?? 0,
    }));

  const usuario = await obtenerUsuarioActual();
  let nombreSesion: string | null = null;

  if (usuario) {
    const [{ data: miembro }, { data: perfil }] = await Promise.all([
      admin
        .from("miembros")
        .select("id")
        .eq("comunidad_id", comunidad.comunidad_id)
        .eq("usuario_id", usuario.id)
        .maybeSingle(),
      admin.from("perfiles").select("nombre, apellidos").eq("id", usuario.id).maybeSingle(),
    ]);

    if (miembro) {
      return (
        <MarcoUnirse titulo={comunidad.nombre} subtitulo="Ya perteneces a esta comunidad.">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-exito" aria-hidden />
            <p className="text-[15px] leading-relaxed text-suave">
              Tu cuenta ya está dentro de {comunidad.nombre}. No hace falta que te registres
              otra vez.
            </p>
          </div>
          <form action={abrirComunidad} className="mt-6">
            <input type="hidden" name="comunidadId" value={comunidad.comunidad_id} />
            <button type="submit" className="boton boton-principal min-h-12 w-full">
              Ir a la comunidad
            </button>
          </form>
        </MarcoUnirse>
      );
    }

    nombreSesion =
      [perfil?.nombre, perfil?.apellidos].filter(Boolean).join(" ").trim() || "tu cuenta";
  }

  const direccion = [comunidad.direccion, comunidad.ciudad].filter(Boolean).join(", ");

  return (
    <MarcoUnirse
      titulo={`Únete a ${comunidad.nombre}`}
      subtitulo={direccion || "Te han invitado a la app de tu comunidad de vecinos."}
    >
      {viviendas.length === 0 ? (
        <p className="text-[15px] text-suave">
          La comunidad todavía no tiene casas ni pisos dados de alta. Avisa a la junta.
        </p>
      ) : (
        <FormularioUnirse
          codigo={codigo}
          viviendas={viviendas}
          maximo={MAXIMO_POR_VIVIENDA}
          nombreSesion={nombreSesion}
        />
      )}

      {nombreSesion ? (
        <form action={cerrarSesion} className="mt-6 text-center text-sm text-suave">
          ¿No eres {nombreSesion}?{" "}
          <button type="submit" className="font-medium text-principal hover:underline">
            Cerrar sesión
          </button>
        </form>
      ) : (
        <p className="mt-6 text-center text-sm text-suave">
          ¿Ya tienes cuenta en Mi Comunidad?{" "}
          <Link
            href={`/entrar?destino=${encodeURIComponent(`/unirse/${codigo}`)}`}
            className="font-medium text-principal hover:underline"
          >
            Entra primero
          </Link>{" "}
          y vuelve a este enlace.
        </p>
      )}
    </MarcoUnirse>
  );
}

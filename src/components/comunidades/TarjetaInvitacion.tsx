"use client";

import { useActionState, useState } from "react";
import {
  Check,
  Copy,
  Link2,
  Loader2,
  Mail,
  MessageCircle,
  Pause,
  Play,
  RefreshCw,
  Share2,
} from "lucide-react";
import {
  cambiarEstadoInvitacion,
  renovarInvitacion,
  type EstadoGestionInvitacion,
} from "@/app/acciones/invitaciones";
import {
  enlaceInvitacion,
  formatearCodigo,
  MAXIMO_POR_VIVIENDA,
  mensajeInvitacion,
} from "@/lib/invitaciones";

const ESTADO_INICIAL: EstadoGestionInvitacion = {};

export function TarjetaInvitacion({
  comunidadId,
  nombreComunidad,
  codigo,
  activo,
  urlBase,
  viviendas,
}: {
  comunidadId: string;
  nombreComunidad: string;
  codigo: string | null;
  activo: boolean;
  urlBase: string;
  viviendas: { total: number; conAlguien: number; completas: number };
}) {
  const [confirmarRenovar, setConfirmarRenovar] = useState(false);
  const [estadoRenovar, accionRenovar, renovando] = useActionState(
    async (anterior: EstadoGestionInvitacion, datos: FormData) => {
      const resultado = await renovarInvitacion(anterior, datos);
      if (resultado.ok) setConfirmarRenovar(false);
      return resultado;
    },
    ESTADO_INICIAL,
  );
  const [estadoPausa, accionPausa, pausando] = useActionState(
    cambiarEstadoInvitacion,
    ESTADO_INICIAL,
  );
  const [copiado, setCopiado] = useState<"enlace" | "mensaje" | null>(null);

  if (!codigo) {
    return (
      <div className="tarjeta">
        <p className="text-sm text-suave">
          Esta comunidad todavía no tiene enlace de invitación.
        </p>
        <form action={accionRenovar} className="mt-3">
          <input type="hidden" name="comunidadId" value={comunidadId} />
          <button type="submit" className="boton boton-principal" disabled={renovando}>
            {renovando ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <Link2 className="size-4" aria-hidden />
            )}
            Crear enlace de invitación
          </button>
        </form>
        {estadoRenovar.error && <p className="aviso aviso-error mt-3">{estadoRenovar.error}</p>}
      </div>
    );
  }

  const enlace = enlaceInvitacion(codigo, urlBase);
  const mensaje = mensajeInvitacion(nombreComunidad, codigo, urlBase);
  const asunto = `Invitación a ${nombreComunidad} en Mi Comunidad`;

  async function copiar(texto: string, que: "enlace" | "mensaje") {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(que);
      setTimeout(() => setCopiado(null), 2000);
    } catch {
      setCopiado(null);
    }
  }

  async function compartir() {
    if (typeof navigator.share !== "function") {
      await copiar(mensaje, "mensaje");
      return;
    }
    try {
      await navigator.share({ title: asunto, text: mensaje });
    } catch {
      // Se ha cancelado el envío.
    }
  }

  return (
    <div className="tarjeta grid min-w-0 grid-cols-1 gap-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm text-suave">Código de la comunidad</p>
          <p className="font-titulo text-2xl font-semibold tracking-widest break-all">
            {formatearCodigo(codigo)}
          </p>
        </div>
        {activo ? (
          <span className="chip bg-exito-claro text-exito">Activa</span>
        ) : (
          <span className="chip bg-atencion-claro text-atencion">En pausa</span>
        )}
      </div>

      <div className="flex min-w-0 items-center gap-2 rounded-xl bg-hundido py-1.5 pl-3.5 pr-1.5">
        <Link2 className="size-4 shrink-0 text-suave" aria-hidden />
        <span className="min-w-0 flex-1 truncate text-sm" title={enlace}>
          {enlace}
        </span>
        <button
          type="button"
          onClick={() => copiar(enlace, "enlace")}
          className="boton boton-suave shrink-0 px-3 sm:px-4"
          aria-label="Copiar enlace"
        >
          {copiado === "enlace" ? (
            <Check className="size-4" aria-hidden />
          ) : (
            <Copy className="size-4" aria-hidden />
          )}
          <span className="hidden sm:inline">{copiado === "enlace" ? "Copiado" : "Copiar"}</span>
        </button>
      </div>

      {!activo && (
        <p className="aviso aviso-atencion">
          La invitación está en pausa: nadie puede registrarse con el enlace hasta que la
          reactives.
        </p>
      )}

      <div className="grid gap-2 sm:grid-cols-2">
        <a
          href={`https://wa.me/?text=${encodeURIComponent(mensaje)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="boton boton-principal"
        >
          <MessageCircle className="size-4" aria-hidden />
          Enviar por WhatsApp
        </a>
        <a
          href={`mailto:?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(mensaje)}`}
          className="boton boton-borde"
        >
          <Mail className="size-4" aria-hidden />
          Enviar por correo
        </a>
        <button type="button" onClick={compartir} className="boton boton-borde">
          <Share2 className="size-4" aria-hidden />
          Compartir…
        </button>
        <button
          type="button"
          onClick={() => copiar(mensaje, "mensaje")}
          className="boton boton-borde"
        >
          {copiado === "mensaje" ? (
            <Check className="size-4" aria-hidden />
          ) : (
            <Copy className="size-4" aria-hidden />
          )}
          {copiado === "mensaje" ? "Mensaje copiado" : "Copiar mensaje"}
        </button>
      </div>

      <p className="text-sm leading-relaxed text-suave">
        Cada vecino abre el enlace, elige su casa o piso y se registra con su teléfono o su
        correo. Como máximo {MAXIMO_POR_VIVIENDA} personas por vivienda (titular y
        copropietario).
        {viviendas.total > 0 && (
          <>
            {" "}
            <strong className="text-tinta">
              {viviendas.conAlguien} de {viviendas.total}
            </strong>{" "}
            viviendas tienen ya a alguien registrado
            {viviendas.completas > 0 ? ` (${viviendas.completas} completas)` : ""}.
          </>
        )}
      </p>

      <div className="grid grid-cols-1 gap-2 border-t border-borde pt-3 sm:flex sm:flex-wrap">
        <form action={accionPausa} className="grid sm:block">
          <input type="hidden" name="comunidadId" value={comunidadId} />
          <input type="hidden" name="activo" value={activo ? "false" : "true"} />
          <button type="submit" className="boton boton-suave" disabled={pausando}>
            {pausando ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : activo ? (
              <Pause className="size-4" aria-hidden />
            ) : (
              <Play className="size-4" aria-hidden />
            )}
            {activo ? "Pausar invitación" : "Reactivar invitación"}
          </button>
        </form>

        {confirmarRenovar ? (
          <form
            action={accionRenovar}
            className="grid grid-cols-2 items-center gap-2 sm:flex sm:flex-wrap"
          >
            <input type="hidden" name="comunidadId" value={comunidadId} />
            <span className="col-span-2 text-sm text-suave">
              El enlace actual dejará de funcionar.
            </span>
            <button type="submit" className="boton boton-peligro" disabled={renovando}>
              {renovando ? (
                <Loader2 className="size-4 animate-spin" aria-hidden />
              ) : (
                <RefreshCw className="size-4" aria-hidden />
              )}
              Cambiar código
            </button>
            <button
              type="button"
              className="boton boton-suave"
              onClick={() => setConfirmarRenovar(false)}
            >
              Cancelar
            </button>
          </form>
        ) : (
          <button
            type="button"
            className="boton boton-suave"
            onClick={() => setConfirmarRenovar(true)}
          >
            <RefreshCw className="size-4" aria-hidden />
            Cambiar código
          </button>
        )}
      </div>

      {(estadoRenovar.error || estadoPausa.error) && (
        <p className="aviso aviso-error">{estadoRenovar.error ?? estadoPausa.error}</p>
      )}
    </div>
  );
}

"use client";

import { useActionState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import { irAInvitacion, type EstadoIrInvitacion } from "@/app/acciones/invitaciones";

const ESTADO_INICIAL: EstadoIrInvitacion = {};

export function FormularioCodigo() {
  const [estado, accion, pendiente] = useActionState(irAInvitacion, ESTADO_INICIAL);

  return (
    <form action={accion} className="space-y-4">
      <div>
        <label htmlFor="codigo" className="etiqueta">
          Código de la comunidad
        </label>
        <input
          id="codigo"
          name="codigo"
          required
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          placeholder="ABCD-2345"
          className="campo text-center font-titulo text-xl tracking-widest uppercase"
        />
      </div>

      {estado.error && (
        <p role="alert" className="aviso aviso-error">
          {estado.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pendiente}
        className="boton boton-principal min-h-12 w-full py-3 text-base"
      >
        {pendiente ? (
          <Loader2 className="size-5 animate-spin" aria-hidden />
        ) : (
          <ArrowRight className="size-5" aria-hidden />
        )}
        Continuar
      </button>
    </form>
  );
}

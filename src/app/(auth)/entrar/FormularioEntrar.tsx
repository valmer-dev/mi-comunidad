"use client";

import Link from "next/link";
import { useActionState } from "react";
import { Building2, Loader2, LogIn, UserPlus } from "lucide-react";
import { entrar, type EstadoEntrar } from "@/app/acciones/autenticacion";

const ESTADO_INICIAL: EstadoEntrar = {};

export function FormularioEntrar({ destino = "/panel" }: { destino?: string }) {
  const [estado, accion, pendiente] = useActionState(entrar, ESTADO_INICIAL);

  return (
    <form action={accion} className="space-y-4">
      <input type="hidden" name="destino" value={destino} />
      <div>
        <label htmlFor="identificador" className="etiqueta">
          Teléfono o correo
        </label>
        <input
          id="identificador"
          name="identificador"
          type="text"
          autoComplete="username"
          required
          placeholder="600 000 000"
          className="campo"
        />
      </div>

      <div>
        <label htmlFor="contrasena" className="etiqueta">
          Contraseña
        </label>
        <input
          id="contrasena"
          name="contrasena"
          type="password"
          autoComplete="current-password"
          required
          placeholder="••••••••"
          className="campo"
        />
      </div>

      {estado.error && (
        <p
          role="alert"
          className="aviso aviso-error"
        >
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
          <LogIn className="size-5" aria-hidden />
        )}
        {pendiente ? "Entrando…" : "Entrar"}
      </button>

      <div className="rounded-2xl border border-borde bg-hundido p-4">
        <p className="flex items-start gap-2 text-sm leading-relaxed text-suave">
          <Building2 className="mt-0.5 size-4 shrink-0" aria-hidden />
          ¿Es tu primera vez? Regístrate con el enlace o el código de invitación que
          te ha enviado tu comunidad.
        </p>
        <Link href="/unirse" className="boton boton-borde mt-3 w-full">
          <UserPlus className="size-4" aria-hidden />
          Tengo un código de invitación
        </Link>
      </div>
    </form>
  );
}

"use client";

import { useActionState } from "react";
import { Loader2, UserPen } from "lucide-react";
import { guardarMisDatos, type EstadoMisDatos } from "@/app/acciones/cuenta";

const ESTADO_INICIAL: EstadoMisDatos = {};

/**
 * Nombre, apellidos y teléfono de la propia persona. El teléfono también sirve
 * para entrar en la app.
 */
export function MisDatos({
  nombre,
  apellidos,
  telefono,
}: {
  nombre: string;
  apellidos: string;
  telefono: string;
}) {
  const [estado, accion, pendiente] = useActionState(guardarMisDatos, ESTADO_INICIAL);

  return (
    <form action={accion} id="mis-datos" className="mt-5 scroll-mt-24 border-t border-borde pt-5">
      <h3 className="flex items-center gap-2 text-sm font-bold">
        <UserPen className="size-4 text-principal" aria-hidden />
        Mis datos
      </h3>
      <p className="mt-1 text-xs text-suave">
        Así te verán el resto de vecinos y la junta. Con el teléfono también puedes
        entrar en la app.
      </p>

      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="mis-datos-nombre" className="etiqueta">
            Nombre
          </label>
          <input
            id="mis-datos-nombre"
            name="nombre"
            autoComplete="given-name"
            required
            maxLength={100}
            defaultValue={nombre}
            className="campo"
          />
        </div>
        <div>
          <label htmlFor="mis-datos-apellidos" className="etiqueta">
            Apellidos
          </label>
          <input
            id="mis-datos-apellidos"
            name="apellidos"
            autoComplete="family-name"
            maxLength={150}
            defaultValue={apellidos}
            className="campo"
          />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="mis-datos-telefono" className="etiqueta">
            Teléfono móvil
          </label>
          <input
            id="mis-datos-telefono"
            name="telefono"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            defaultValue={telefono}
            placeholder="600 000 000"
            className="campo"
          />
        </div>
      </div>

      {estado.error && <p className="mt-3 aviso aviso-error">{estado.error}</p>}
      {estado.ok && <p className="mt-3 aviso aviso-exito">Datos guardados.</p>}

      <button type="submit" disabled={pendiente} className="boton boton-borde mt-4 w-full">
        {pendiente && <Loader2 className="size-4 animate-spin" aria-hidden />}
        Guardar mis datos
      </button>
    </form>
  );
}

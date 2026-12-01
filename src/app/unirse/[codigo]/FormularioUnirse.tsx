"use client";

import Link from "next/link";
import { useActionState, useMemo, useState } from "react";
import { Home, Loader2, UserPlus } from "lucide-react";
import { unirseConInvitacion, type EstadoUnirse } from "@/app/acciones/invitaciones";

export type ViviendaInvitacion = {
  id: string;
  codigo: string;
  tipo: string;
  personas: number;
};

const ESTADO_INICIAL: EstadoUnirse = {};

const GRUPOS: Record<string, string> = {
  casa: "Casas",
  piso: "Pisos",
  vivienda: "Viviendas",
};

export function FormularioUnirse({
  codigo,
  viviendas,
  maximo,
  nombreSesion,
}: {
  codigo: string;
  viviendas: ViviendaInvitacion[];
  maximo: number;
  /** Si hay sesión iniciada, solo se elige la vivienda. */
  nombreSesion: string | null;
}) {
  const [estado, accion, pendiente] = useActionState(unirseConInvitacion, ESTADO_INICIAL);
  const [fincaId, setFincaId] = useState("");

  const grupos = useMemo(() => {
    const mapa = new Map<string, ViviendaInvitacion[]>();
    for (const vivienda of viviendas) {
      const lista = mapa.get(vivienda.tipo) ?? [];
      lista.push(vivienda);
      mapa.set(vivienda.tipo, lista);
    }
    return [...mapa.entries()];
  }, [viviendas]);

  const elegida = viviendas.find((vivienda) => vivienda.id === fincaId);
  const libres = viviendas.filter((vivienda) => vivienda.personas < maximo).length;

  return (
    <form action={accion} className="space-y-4">
      <input type="hidden" name="codigo" value={codigo} />

      <div>
        <label htmlFor="fincaId" className="etiqueta">
          Tu casa o piso
        </label>
        <select
          id="fincaId"
          name="fincaId"
          required
          value={fincaId}
          onChange={(evento) => setFincaId(evento.target.value)}
          className="campo"
        >
          <option value="" disabled>
            Elige tu vivienda…
          </option>
          {grupos.map(([tipo, lista]) => (
            <optgroup key={tipo} label={GRUPOS[tipo] ?? tipo}>
              {lista.map((vivienda) => {
                const completa = vivienda.personas >= maximo;
                return (
                  <option key={vivienda.id} value={vivienda.id} disabled={completa}>
                    {vivienda.codigo}
                    {completa
                      ? " · completa"
                      : vivienda.personas === 1
                        ? " · ya hay 1 persona"
                        : ""}
                  </option>
                );
              })}
            </optgroup>
          ))}
        </select>
        <p className="mt-1.5 flex items-start gap-1.5 text-xs leading-relaxed text-suave">
          <Home className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          {elegida && elegida.personas === 1
            ? "Ya hay una persona registrada en esta vivienda: entrarás como copropietario."
            : `Pueden registrarse ${maximo} personas por vivienda (titular y copropietario). Quedan ${libres} con sitio.`}
        </p>
      </div>

      {nombreSesion ? (
        <p className="rounded-xl bg-hundido px-3.5 py-2.5 text-sm text-suave">
          Te unirás con tu cuenta de <strong className="text-tinta">{nombreSesion}</strong>.
        </p>
      ) : (
        <div key={estado.intento ?? 0} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="nombre" className="etiqueta">
                Nombre
              </label>
              <input
                id="nombre"
                name="nombre"
                defaultValue={estado.valores?.nombre}
                required
                autoComplete="given-name"
                className="campo"
              />
            </div>
            <div>
              <label htmlFor="apellidos" className="etiqueta">
                Apellidos
              </label>
              <input
                id="apellidos"
                name="apellidos"
                defaultValue={estado.valores?.apellidos}
                autoComplete="family-name"
                className="campo"
              />
            </div>
          </div>

          <div>
            <label htmlFor="contacto" className="etiqueta">
              Teléfono o correo
            </label>
            <input
              id="contacto"
              name="contacto"
              defaultValue={estado.valores?.contacto}
              required
              autoComplete="username"
              placeholder="600 000 000 o nombre@correo.com"
              className="campo"
            />
            <p className="mt-1.5 text-xs text-suave">
              Es lo que usarás para entrar en la app.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="contrasena" className="etiqueta">
                Contraseña
              </label>
              <input
                id="contrasena"
                name="contrasena"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                className="campo"
              />
            </div>
            <div>
              <label htmlFor="repetir" className="etiqueta">
                Repite la contraseña
              </label>
              <input
                id="repetir"
                name="repetir"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                className="campo"
              />
            </div>
          </div>
        </div>
      )}

      {estado.error && (
        <div role="alert" className="aviso aviso-error">
          <p>{estado.error}</p>
          {estado.yaTieneCuenta && (
            <Link
              href={`/entrar?destino=${encodeURIComponent(`/unirse/${codigo}`)}`}
              className="mt-1 inline-block font-semibold underline"
            >
              Entrar con mi cuenta
            </Link>
          )}
        </div>
      )}

      <button
        type="submit"
        disabled={pendiente}
        className="boton boton-principal min-h-12 w-full py-3 text-base"
      >
        {pendiente ? (
          <Loader2 className="size-5 animate-spin" aria-hidden />
        ) : (
          <UserPlus className="size-5" aria-hidden />
        )}
        {pendiente ? "Registrando…" : nombreSesion ? "Unirme a la comunidad" : "Crear mi cuenta"}
      </button>

      <p className="text-xs leading-relaxed text-suave">
        Tus datos solo se usan para la gestión de la comunidad. Puedes consultar la
        información de privacidad y descargar tus datos desde Ajustes.
      </p>
    </form>
  );
}

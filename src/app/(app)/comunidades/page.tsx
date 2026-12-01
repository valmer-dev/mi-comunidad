import Link from "next/link";
import { Building2, Plus } from "lucide-react";
import { abrirComunidad } from "@/app/acciones/plataforma";
import { obtenerContexto } from "@/lib/auth";
import { etiquetaRolPersona } from "@/lib/permisos";
import { CabeceraPagina } from "@/components/ui/CabeceraPagina";
import { NuevaComunidad } from "@/components/comunidades/NuevaComunidad";

export const metadata = { title: "Comunidades" };

/**
 * Mis comunidades: cambiar de una a otra y, para el administrador de la
 * plataforma o un administrador de fincas, crear una nueva.
 */
export default async function PaginaComunidades() {
  const { comunidad, misComunidades, puedeCrearComunidades, esAdminPlataforma, roles } =
    await obtenerContexto();

  return (
    <div>
      <CabeceraPagina
        titulo="Comunidades"
        icono={Building2}
        descripcion={
          puedeCrearComunidades
            ? "Tus comunidades y alta de comunidades nuevas"
            : "Las comunidades a las que perteneces"
        }
      />

      <div className="grid gap-5 lg:grid-cols-[1fr_1.1fr]">
        <section>
          <h2 className="mb-3 text-lg font-semibold">Tus comunidades</h2>
          {misComunidades.length > 0 ? (
            <ul className="grid gap-3">
              {misComunidades.map((fila) => {
                const esActual = fila.id === comunidad?.id;
                return (
                  <li
                    key={fila.id}
                    className="tarjeta flex flex-wrap items-center justify-between gap-3 p-4"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold leading-tight">{fila.nombre}</p>
                      <p className="mt-0.5 text-sm text-suave">
                        {etiquetaRolPersona(fila.rol, false, roles)}
                      </p>
                    </div>
                    {esActual ? (
                      <span className="chip bg-exito-claro text-exito">En uso</span>
                    ) : (
                      <form action={abrirComunidad}>
                        <input type="hidden" name="comunidadId" value={fila.id} />
                        <button type="submit" className="boton boton-borde">
                          Entrar
                        </button>
                      </form>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="rounded-2xl border border-borde bg-superficie px-4 py-8 text-center text-sm text-suave">
              Todavía no perteneces a ninguna comunidad.
            </p>
          )}
          <p className="mt-4 text-sm text-suave">
            ¿Te han invitado a otra comunidad?{" "}
            <Link href="/unirse" className="font-medium text-principal hover:underline">
              Únete con su código
            </Link>
            .
          </p>
        </section>

        {puedeCrearComunidades && (
          <section>
            <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold">
              <Plus className="size-4.5 text-principal" aria-hidden />
              Nueva comunidad
            </h2>
            <NuevaComunidad elegirRol={esAdminPlataforma} />
          </section>
        )}
      </div>
    </div>
  );
}

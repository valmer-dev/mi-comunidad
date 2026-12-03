import { BadgeCheck, Calculator, Download, Receipt, FileSignature, FileText, FolderOpen, Scale, ScrollText } from "lucide-react";
import { eliminarDocumento } from "@/app/acciones/documentos";
import { requerirContexto } from "@/lib/auth";
import {
  CATEGORIAS_DOCUMENTOS,
  type CategoriaDocumento,
  DESCRIPCION_CATEGORIA,
  esCategoriaDocumento,
} from "@/lib/documentos";
import { puedeGestionarDocumentos } from "@/lib/permisos";
import { crearClienteAdmin } from "@/lib/supabase/admin";
import { crearClienteServidor } from "@/lib/supabase/servidor";
import { formatoFechaCorta, formatoTamano } from "@/lib/utilidades";
import { BotonEliminar } from "@/components/ui/BotonEliminar";
import { CabeceraPagina } from "@/components/ui/CabeceraPagina";
import { SubirDocumento } from "./SubirDocumento";

export const metadata = { title: "Documentos" };

const ICONOS = {
  Estatutos: Scale,
  Actas: ScrollText,
  Contratos: FileSignature,
  Certificados: BadgeCheck,
  Presupuestos: Calculator,
  Facturas: Receipt,
} satisfies Record<CategoriaDocumento, typeof FileText>;

export default async function PaginaDocumentos() {
  const { comunidad, permisos } = await requerirContexto();
  const supabase = await crearClienteServidor();

  const { data: documentos } = await supabase
    .from("documentos")
    .select(
      "id, nombre, descripcion, carpeta, ruta_almacenamiento, tamano_bytes, subido_por, creado_en",
    )
    .eq("comunidad_id", comunidad.id)
    .order("creado_en", { ascending: false });

  type Documento = NonNullable<typeof documentos>[number];

  const documentosPorCategoria: Record<CategoriaDocumento, Documento[]> = {
    Estatutos: [],
    Actas: [],
    Contratos: [],
    Certificados: [],
    Presupuestos: [],
    Facturas: [],
  };

  for (const documento of documentos ?? []) {
    const categoria = esCategoriaDocumento(documento.carpeta)
      ? documento.carpeta
      : "Estatutos";
    documentosPorCategoria[categoria].push(documento);
  }

  // Enlaces temporales para abrir los PDF (el bucket es privado).
  const rutas = (documentos ?? [])
    .map((documento) => documento.ruta_almacenamiento)
    .filter((ruta): ruta is string => Boolean(ruta));

  const enlaces = new Map<string, string>();

  if (rutas.length > 0) {
    const admin = crearClienteAdmin();
    const { data: firmadas } = await admin.storage
      .from("documentos")
      .createSignedUrls(rutas, 60 * 60);

    for (const firmada of firmadas ?? []) {
      const url = firmada.signedUrl ?? firmada.signedURL;
      if (firmada.path && url) enlaces.set(firmada.path, url);
    }
  }

  // Quien subio cada documento.
  const idsSubidores = [
    ...new Set(
      (documentos ?? [])
        .map((documento) => documento.subido_por)
        .filter((id): id is string => Boolean(id)),
    ),
  ];

  const { data: perfiles } = idsSubidores.length
    ? await supabase
        .from("perfiles")
        .select("id, nombre, apellidos")
        .in("id", idsSubidores)
    : { data: [] };

  const mapaPerfiles = new Map((perfiles ?? []).map((perfil) => [perfil.id, perfil]));

  function nombreSubidor(id: string | null) {
    if (!id) return null;
    const perfil = mapaPerfiles.get(id);
    return [perfil?.nombre, perfil?.apellidos].filter(Boolean).join(" ") || null;
  }

  const puedeGestionar = puedeGestionarDocumentos(permisos);

  return (
    <div>
      <CabeceraPagina
        titulo="Documentos"
        icono={FolderOpen}
        descripcion="Estatutos, actas, contratos, certificados y presupuestos"
        accion={puedeGestionar ? <SubirDocumento comunidadId={comunidad.id} /> : undefined}
      />

      <div className="space-y-6">
        {CATEGORIAS_DOCUMENTOS.map((categoria) => {
          const Icono = ICONOS[categoria];
          const lista = documentosPorCategoria[categoria];

          return (
            <section key={categoria}>
              <div className="mb-2 flex items-center justify-between gap-3">
                <h2 className="flex items-center gap-2 text-lg font-semibold">
                  <span className="grid size-8 place-items-center rounded-lg bg-principal/10 text-principal">
                    <Icono className="size-4" aria-hidden />
                  </span>
                  {categoria}
                  <span className="rounded-full bg-hundido px-2 py-0.5 text-xs font-semibold text-suave">
                    {lista.length}
                  </span>
                </h2>
              </div>

              {lista.length > 0 ? (
                <ul className="space-y-2">
                  {lista.map((documento) => {
                    const enlace = documento.ruta_almacenamiento
                      ? enlaces.get(documento.ruta_almacenamiento)
                      : undefined;
                    const subidor = nombreSubidor(documento.subido_por);
                    const detalles = [
                      "PDF",
                      formatoTamano(documento.tamano_bytes),
                      formatoFechaCorta(documento.creado_en),
                      subidor ? `Subido por ${subidor}` : null,
                    ]
                      .filter(Boolean)
                      .join(" · ");

                    return (
                      <li
                        key={documento.id}
                        className="flex flex-col gap-3 rounded-xl border border-borde bg-superficie px-4 py-3 sm:flex-row sm:items-center"
                      >
                        {/* En móvil el nombre ocupa todo el ancho y los botones
                            pasan debajo, para que se lea completo. */}
                        <div className="flex min-w-0 flex-1 items-start gap-3 sm:items-center">
                          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-principal/10 text-principal">
                            <FileText className="size-4" aria-hidden />
                          </span>

                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold break-words">
                              {documento.nombre}
                            </p>
                            {documento.descripcion && (
                              <p className="text-xs break-words text-suave">
                                {documento.descripcion}
                              </p>
                            )}
                            <p className="text-xs text-suave">{detalles}</p>
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center gap-2 pl-12 sm:pl-0">
                          {enlace && (
                            <a
                              href={enlace}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="boton boton-borde"
                            >
                              <Download className="size-4" aria-hidden />
                              Ver PDF
                            </a>
                          )}

                          {puedeGestionar && (
                            <BotonEliminar
                              accion={eliminarDocumento}
                              id={documento.id}
                              etiqueta="Eliminar"
                              titulo="Eliminar documento"
                              mensaje={`¿Eliminar «${documento.nombre}»? El PDF también se borrará del almacenamiento.`}
                            />
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="rounded-xl border border-dashed border-borde px-4 py-3 text-sm text-suave">
                  {DESCRIPCION_CATEGORIA[categoria]}. Todavía no hay documentos.
                </p>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}

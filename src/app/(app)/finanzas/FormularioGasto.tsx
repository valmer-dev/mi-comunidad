"use client";

import { useActionState } from "react";
import { Loader2, ReceiptText, X } from "lucide-react";
import { actualizarGasto, crearGasto, type EstadoGasto } from "@/app/acciones/gastos";

export type Opcion = { id: string; nombre: string };

export type GastoEditable = {
  id: string;
  concepto: string;
  total: number;
  fecha: string;
  categoria_id: string | null;
  proveedor_id: string | null;
  factura_documento_id: string | null;
};

const ESTADO_INICIAL: EstadoGasto = {};

/**
 * Formulario de gasto. Sin `gasto` registra uno nuevo; con `gasto` corrige el
 * que ya existe.
 */
export function FormularioGasto({
  gasto,
  categorias,
  proveedores = [],
  facturas = [],
  alCerrar,
}: {
  gasto?: GastoEditable;
  categorias: Opcion[];
  proveedores?: Opcion[];
  facturas?: Opcion[];
  alCerrar: () => void;
}) {
  const editando = Boolean(gasto);
  const [estado, accion, pendiente] = useActionState(
    async (anterior: EstadoGasto, datos: FormData) => {
      const resultado = editando
        ? await actualizarGasto(anterior, datos)
        : await crearGasto(anterior, datos);
      if (resultado.ok) alCerrar();
      return resultado.ok ? ESTADO_INICIAL : resultado;
    },
    ESTADO_INICIAL,
  );

  // Ids únicos por formulario: en la tabla puede haber varios abiertos.
  const sufijo = gasto?.id ?? "nuevo";
  const campo = (nombre: string) => `${nombre}-${sufijo}`;

  // Si el gasto apunta a una factura que ya no sale en la lista (por el
  // límite), se mantiene como opción para no perderla al guardar.
  const listaFacturas =
    gasto?.factura_documento_id && !facturas.some((f) => f.id === gasto.factura_documento_id)
      ? [{ id: gasto.factura_documento_id, nombre: "Factura actual" }, ...facturas]
      : facturas;

  return (
    <div className="tarjeta w-full text-left">
      <div className="flex items-start justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <ReceiptText className="size-4.5 text-principal" aria-hidden />
          {editando ? "Editar gasto" : "Nuevo gasto"}
        </h2>
        <button
          type="button"
          onClick={alCerrar}
          className="grid size-11 place-items-center rounded-full text-suave hover:bg-hundido hover:text-tinta"
          aria-label="Cerrar"
        >
          <X className="size-5" aria-hidden />
        </button>
      </div>

      <form action={accion} className="mt-4 grid gap-4 sm:grid-cols-2">
        {gasto && <input type="hidden" name="id" value={gasto.id} />}

        <div className="sm:col-span-2">
          <label htmlFor={campo("concepto")} className="etiqueta">
            Concepto
          </label>
          <input
            id={campo("concepto")}
            name="concepto"
            required
            className="campo"
            placeholder="Reparación del ascensor"
            defaultValue={gasto?.concepto}
          />
        </div>

        <div>
          <label htmlFor={campo("importe")} className="etiqueta">
            Importe (€)
          </label>
          <input
            id={campo("importe")}
            name="importe"
            type="number"
            step="0.01"
            min="0"
            required
            className="campo"
            placeholder="0,00"
            defaultValue={gasto ? Number(gasto.total).toFixed(2) : undefined}
          />
        </div>

        <div>
          <label htmlFor={campo("fecha")} className="etiqueta">
            Fecha
          </label>
          <input
            id={campo("fecha")}
            name="fecha"
            type="date"
            required
            className="campo"
            defaultValue={gasto?.fecha ?? new Date().toISOString().slice(0, 10)}
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor={campo("categoriaId")} className="etiqueta">
            Categoría (opcional)
          </label>
          <select
            id={campo("categoriaId")}
            name="categoriaId"
            className="campo"
            defaultValue={gasto?.categoria_id ?? ""}
          >
            <option value="">Sin categoría</option>
            {categorias.map((categoria) => (
              <option key={categoria.id} value={categoria.id}>
                {categoria.nombre}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor={campo("proveedorId")} className="etiqueta">
            Proveedor (opcional)
          </label>
          <select
            id={campo("proveedorId")}
            name="proveedorId"
            className="campo"
            defaultValue={gasto?.proveedor_id ?? ""}
          >
            <option value="">Sin proveedor</option>
            {proveedores.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nombre}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor={campo("facturaDocumentoId")} className="etiqueta">
            Factura (opcional)
          </label>
          <select
            id={campo("facturaDocumentoId")}
            name="facturaDocumentoId"
            className="campo"
            defaultValue={gasto?.factura_documento_id ?? ""}
          >
            <option value="">Sin factura</option>
            {listaFacturas.map((f) => (
              <option key={f.id} value={f.id}>
                {f.nombre}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-suave">Sube el PDF en Documentos, carpeta Facturas.</p>
        </div>

        {estado.error && <p className="aviso aviso-error sm:col-span-2">{estado.error}</p>}

        <div className="flex flex-wrap gap-2 sm:col-span-2">
          <button type="submit" disabled={pendiente} className="boton boton-principal">
            {pendiente ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
              <ReceiptText className="size-4" aria-hidden />
            )}
            {pendiente ? "Guardando…" : editando ? "Guardar cambios" : "Guardar gasto"}
          </button>
          {editando && (
            <button type="button" onClick={alCerrar} className="boton boton-borde">
              Cancelar
            </button>
          )}
        </div>
      </form>
    </div>
  );
}

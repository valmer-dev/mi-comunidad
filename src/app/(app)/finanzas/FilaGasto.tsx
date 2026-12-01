"use client";

import { useState, type ReactNode } from "react";
import { Pencil } from "lucide-react";
import { eliminarGasto } from "@/app/acciones/gastos";
import { BotonEliminar } from "@/components/ui/BotonEliminar";
import { FormularioGasto, type GastoEditable, type Opcion } from "./FormularioGasto";

/**
 * Fila de la tabla de gastos. Quien puede editar finanzas ve los botones de
 * editar y eliminar; al editar, el formulario se abre debajo de la fila.
 */
export function FilaGasto({
  gasto,
  detalle,
  categoria,
  fecha,
  importe,
  puedeEditar,
  columnas,
  categorias,
  proveedores,
  facturas,
}: {
  gasto: GastoEditable;
  detalle: ReactNode;
  categoria: string;
  fecha: string;
  importe: string;
  puedeEditar: boolean;
  columnas: number;
  categorias: Opcion[];
  proveedores: Opcion[];
  facturas: Opcion[];
}) {
  const [editando, setEditando] = useState(false);

  return (
    <>
      <tr>
        <td className="px-4 py-2.5">
          <p className="font-medium">{gasto.concepto}</p>
          {detalle}
        </td>
        <td className="hidden px-4 py-2.5 text-suave sm:table-cell">{categoria}</td>
        <td className="px-4 py-2.5 text-suave">{fecha}</td>
        <td className="px-4 py-2.5 text-right tabular-nums">{importe}</td>
        {puedeEditar && (
          <td className="px-4 py-2.5">
            <div className="flex flex-wrap items-start justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditando((valor) => !valor)}
                className="boton boton-borde px-3 py-1.5 text-xs"
                aria-expanded={editando}
                title="Editar gasto"
              >
                <Pencil className="size-3.5" aria-hidden />
                <span className="hidden sm:inline">Editar</span>
              </button>
              <BotonEliminar
                accion={eliminarGasto}
                id={gasto.id}
                etiqueta="Eliminar"
                titulo="Eliminar gasto"
                mensaje={`¿Eliminar el gasto "${gasto.concepto}"? No se puede deshacer.`}
              />
            </div>
          </td>
        )}
      </tr>
      {editando && (
        <tr>
          <td colSpan={columnas} className="bg-hundido p-3 sm:p-4">
            <FormularioGasto
              gasto={gasto}
              categorias={categorias}
              proveedores={proveedores}
              facturas={facturas}
              alCerrar={() => setEditando(false)}
            />
          </td>
        </tr>
      )}
    </>
  );
}

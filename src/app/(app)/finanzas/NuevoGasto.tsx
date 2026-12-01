"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { FormularioGasto, type Opcion } from "./FormularioGasto";

export function NuevoGasto({
  categorias,
  proveedores = [],
  facturas = [],
}: {
  categorias: Opcion[];
  proveedores?: Opcion[];
  facturas?: Opcion[];
}) {
  const [abierto, setAbierto] = useState(false);

  if (!abierto) {
    return (
      <button type="button" onClick={() => setAbierto(true)} className="boton boton-principal">
        <Plus className="size-4" aria-hidden />
        Registrar gasto
      </button>
    );
  }

  return (
    <FormularioGasto
      categorias={categorias}
      proveedores={proveedores}
      facturas={facturas}
      alCerrar={() => setAbierto(false)}
    />
  );
}

import { formatoMoneda } from "@/lib/utilidades";

const FORMATO_MES = new Intl.DateTimeFormat("es-ES", { month: "short" });
const FORMATO_IMPORTE = new Intl.NumberFormat("es-ES", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});
const FORMATO_MILES = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 1 });

// En móvil cada columna mide unos 40 px: "1.234 €" no cabe, así que se
// abrevia a "1,2k €". Las cifras por debajo de mil se muestran completas.
function importeCorto(total: number) {
  if (total < 1000) return FORMATO_IMPORTE.format(total);
  return `${FORMATO_MILES.format(total / 1000)}k €`;
}

export function ResumenMensual({
  anio,
  totales,
}: {
  anio: number;
  totales: number[];
}) {
  const maximo = Math.max(...totales, 0);
  const etiquetas = Array.from({ length: 12 }, (_, indice) =>
    FORMATO_MES.format(new Date(anio, indice, 1)).replace(".", ""),
  );

  return (
    <div className="overflow-x-auto pb-1">
      <div className="flex min-w-[560px] items-end gap-1.5 sm:gap-2">
        {totales.map((total, indice) => {
          const porcentaje = maximo > 0 ? (total / maximo) * 100 : 0;
          const etiqueta = etiquetas[indice] ?? "";

          return (
            <div key={indice} className="flex flex-1 flex-col items-center gap-1.5">
              <span
                className="h-4 whitespace-nowrap text-[11px] font-medium tabular-nums text-suave"
                aria-hidden="true"
              >
                <span className="sm:hidden">{total > 0 ? importeCorto(total) : ""}</span>
                <span className="hidden sm:inline">
                  {total > 0 ? FORMATO_IMPORTE.format(total) : ""}
                </span>
              </span>
              <div
                className="flex h-40 w-full items-end rounded-lg bg-hundido"
                role="img"
                aria-label={`${etiqueta}: ${formatoMoneda(total)}`}
                title={`${etiqueta}: ${formatoMoneda(total)}`}
              >
                <div
                  className="w-full rounded-lg bg-gradient-to-t from-principal-oscuro to-principal transition-[height] duration-500"
                  style={{ height: total > 0 ? `${Math.max(porcentaje, 4)}%` : 0 }}
                />
              </div>
              <span className="text-xs capitalize text-suave">{etiqueta}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

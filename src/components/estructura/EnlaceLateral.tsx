"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utilidades";

type Props = {
  href: string;
  etiqueta: string;
  icono: LucideIcon;
  contador?: number;
};

export function EnlaceLateral({ href, etiqueta, icono: Icono, contador = 0 }: Props) {
  const ruta = usePathname();
  const activo = ruta === href || ruta.startsWith(`${href}/`);

  return (
    <Link
      href={href}
      className={cn(
        "relative flex min-h-11 items-center gap-3 rounded-full px-4 py-2.5 text-[15px] font-medium transition-colors",
        activo
          ? "bg-principal/15 font-semibold text-principal-oscuro shadow-[inset_0_1px_0_var(--brillo)]"
          : "text-suave hover:bg-hundido hover:text-tinta",
      )}
      aria-current={activo ? "page" : undefined}
    >
      <Icono className="size-[18px] shrink-0" aria-hidden />
      {etiqueta}
      {contador > 0 && (
        <span className="ml-auto grid min-w-6 place-items-center rounded-full bg-peligro px-1.5 text-xs font-bold leading-6 text-white">
          {contador > 99 ? "99+" : contador}
          <span className="sr-only"> sin leer</span>
        </span>
      )}
    </Link>
  );
}

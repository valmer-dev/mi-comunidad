import type { Metadata } from "next";
import Link from "next/link";
import { FormularioCodigo } from "./FormularioCodigo";
import { MarcoUnirse } from "./Marco";

export const metadata: Metadata = { title: "Unirme a mi comunidad" };

export default function PaginaUnirse() {
  return (
    <MarcoUnirse
      titulo="Únete a tu comunidad"
      subtitulo="Escribe el código que te ha enviado la junta o el administrador."
    >
      <FormularioCodigo />
      <p className="mt-6 text-center text-sm text-suave">
        ¿Ya tienes cuenta?{" "}
        <Link href="/entrar" className="font-medium text-principal hover:underline">
          Entra aquí
        </Link>
      </p>
    </MarcoUnirse>
  );
}

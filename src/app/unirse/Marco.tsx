import Link from "next/link";
import { Building2 } from "lucide-react";

/** Marco de las páginas públicas de invitación, con el mismo estilo que Entrar. */
export function MarcoUnirse({
  titulo,
  subtitulo,
  children,
}: {
  titulo: string;
  subtitulo?: string;
  children: React.ReactNode;
}) {
  return (
    <main className="min-h-dvh">
      <header className="bg-gradient-to-br from-marca to-marca-oscuro px-4 pb-16 pt-[calc(1.5rem+env(safe-area-inset-top))] text-white">
        <div className="mx-auto w-full max-w-lg">
          <Link href="/entrar" className="inline-flex items-center gap-2.5">
            <span className="grid size-10 place-items-center rounded-2xl bg-white/15">
              <Building2 className="size-5" aria-hidden />
            </span>
            <span className="font-titulo text-lg font-semibold tracking-tight">Mi Comunidad</span>
          </Link>
          <h1 className="mt-6 text-2xl font-semibold leading-tight tracking-tight sm:text-3xl">
            {titulo}
          </h1>
          {subtitulo && <p className="mt-1.5 text-[15px] text-white/80">{subtitulo}</p>}
        </div>
      </header>
      <section className="-mt-10 px-4 pb-10">
        <div className="mx-auto w-full max-w-lg rounded-3xl border border-borde bg-superficie p-5 shadow-flotante sm:p-7">
          {children}
        </div>
      </section>
    </main>
  );
}

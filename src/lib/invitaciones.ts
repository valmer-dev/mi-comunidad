/** Máximo de personas con cuenta por casa o piso (titular y copropietario). */
export const MAXIMO_POR_VIVIENDA = 2;

/** URL pública de la app, sin barra final. */
export function urlApp() {
  return (process.env.NEXT_PUBLIC_URL_APP ?? "https://mi-comunidad-one.vercel.app").replace(
    /\/+$/,
    "",
  );
}

/** Deja el código en mayúsculas y sin espacios ni guiones ("abcd-1234" → "ABCD1234"). */
export function normalizarCodigo(valor: string | null | undefined) {
  return (valor ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function codigoValido(valor: string) {
  return /^[A-Z0-9]{6,16}$/.test(valor);
}

/** "ABCD2345" → "ABCD-2345", más fácil de leer y dictar. */
export function formatearCodigo(codigo: string) {
  return codigo.length === 8 ? `${codigo.slice(0, 4)}-${codigo.slice(4)}` : codigo;
}

export function enlaceInvitacion(codigo: string, base = urlApp()) {
  return `${base}/unirse/${codigo}`;
}

/** Texto que se envía a los vecinos por WhatsApp o correo. */
export function mensajeInvitacion(nombreComunidad: string, codigo: string, base = urlApp()) {
  return [
    `Hola, te invito a unirte a ${nombreComunidad} en Mi Comunidad, la app de nuestra comunidad de vecinos.`,
    "",
    `Abre este enlace: ${enlaceInvitacion(codigo, base)}`,
    "",
    "Elige tu casa o piso y regístrate con tu teléfono o tu correo. Pueden registrarse dos personas por vivienda (titular y copropietario).",
    "",
    `Código de la comunidad: ${formatearCodigo(codigo)}`,
  ].join("\n");
}

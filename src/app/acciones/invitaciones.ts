"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { obtenerContexto, obtenerUsuarioActual } from "@/lib/auth";
import { buscarPerfilPorContacto } from "@/lib/alta-vecinos";
import { codigoValido, MAXIMO_POR_VIVIENDA, normalizarCodigo } from "@/lib/invitaciones";
import {
  correoDesdeTelefono,
  esCorreoInterno,
  normalizarTelefono,
  telefonoValido,
} from "@/lib/telefono";
import { crearClienteAdmin } from "@/lib/supabase/admin";
import { crearClienteServidor } from "@/lib/supabase/servidor";

async function recordarComunidad(comunidadId: string) {
  const almacen = await cookies();
  almacen.set("comunidad_activa", comunidadId, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
    httpOnly: true,
  });
}

// ------------------------------------------------------------
// Gestión del enlace (Plataforma y Vecinos)
// ------------------------------------------------------------

export type EstadoGestionInvitacion = { error?: string; ok?: boolean };

/** Genera un código nuevo: el enlace anterior deja de funcionar. */
export async function renovarInvitacion(
  _estado: EstadoGestionInvitacion,
  datos: FormData,
): Promise<EstadoGestionInvitacion> {
  await obtenerContexto();
  const comunidadId = String(datos.get("comunidadId") ?? "");
  if (!z.string().uuid().safeParse(comunidadId).success) {
    return { error: "Comunidad no válida." };
  }

  const supabase = await crearClienteServidor();
  const { error } = await supabase.rpc("renovar_codigo_invitacion", {
    p_comunidad_id: comunidadId,
  });

  if (error) {
    return { error: "No se pudo cambiar el código. Comprueba que puedes gestionar vecinos." };
  }

  revalidatePath("/plataforma");
  revalidatePath("/vecinos");
  return { ok: true };
}

/** Pausa o reactiva el enlace de invitación de una comunidad. */
export async function cambiarEstadoInvitacion(
  _estado: EstadoGestionInvitacion,
  datos: FormData,
): Promise<EstadoGestionInvitacion> {
  await obtenerContexto();
  const comunidadId = String(datos.get("comunidadId") ?? "");
  if (!z.string().uuid().safeParse(comunidadId).success) {
    return { error: "Comunidad no válida." };
  }
  const activo = datos.get("activo") === "true";

  const supabase = await crearClienteServidor();
  const { data, error } = await supabase
    .from("enlaces_invitacion")
    .update({ esta_activo: activo })
    .eq("comunidad_id", comunidadId)
    .select("comunidad_id")
    .maybeSingle();

  if (error || !data) {
    return { error: "No se pudo cambiar la invitación." };
  }

  revalidatePath("/plataforma");
  revalidatePath("/vecinos");
  return { ok: true };
}

// ------------------------------------------------------------
// Unirse con el código (páginas públicas /unirse)
// ------------------------------------------------------------

export type EstadoIrInvitacion = { error?: string };

/** Desde /unirse: el vecino escribe el código y va a la página de su comunidad. */
export async function irAInvitacion(
  _estado: EstadoIrInvitacion,
  datos: FormData,
): Promise<EstadoIrInvitacion> {
  const codigo = normalizarCodigo(String(datos.get("codigo") ?? ""));
  if (!codigoValido(codigo)) {
    return { error: "Escribe el código que te ha pasado la comunidad (8 letras y números)." };
  }

  const admin = crearClienteAdmin();
  const { data } = await admin.rpc("datos_invitacion", { p_codigo: codigo });
  if (!data || data.length === 0) {
    return { error: "Ese código no existe o la invitación está desactivada." };
  }

  redirect(`/unirse/${codigo}`);
}

export type EstadoUnirse = {
  error?: string;
  /** El teléfono o el correo ya tienen cuenta: hay que entrar primero. */
  yaTieneCuenta?: boolean;
  /** Lo escrito, para no perderlo si hay un error (el formulario se vacía). */
  valores?: { nombre: string; apellidos: string; contacto: string };
  intento?: number;
};

const contactoEsquema = z
  .string()
  .trim()
  .min(1, "Escribe tu teléfono o tu correo.")
  .transform((valor, ctx) => {
    if (valor.includes("@")) {
      const correo = valor.toLowerCase();
      if (!z.string().email().safeParse(correo).success || esCorreoInterno(correo)) {
        ctx.addIssue({ code: "custom", message: "El correo no es válido." });
        return z.NEVER;
      }
      return { correo, telefono: null as string | null };
    }
    if (!telefonoValido(valor)) {
      ctx.addIssue({
        code: "custom",
        message: "Escribe un teléfono español de 9 cifras o un correo.",
      });
      return z.NEVER;
    }
    return { correo: null as string | null, telefono: normalizarTelefono(valor) };
  });

const esquemaRegistro = z
  .object({
    nombre: z.string().trim().min(2, "Escribe tu nombre.").max(80),
    apellidos: z.string().trim().max(120, "Los apellidos son demasiado largos.").optional(),
    contacto: contactoEsquema,
    contrasena: z.string().min(8, "La contraseña debe tener al menos 8 caracteres."),
    repetir: z.string(),
  })
  .refine((valor) => valor.contrasena === valor.repetir, {
    message: "Las contraseñas no coinciden.",
    path: ["repetir"],
  });

const ERRORES_UNIRSE: Record<string, string> = {
  invitacion_no_valida: "La invitación ya no es válida. Pide el enlace nuevo a la comunidad.",
  vivienda_no_valida: "Esa vivienda no pertenece a la comunidad.",
  vivienda_completa: `En esa vivienda ya hay ${MAXIMO_POR_VIVIENDA} personas registradas. Si es un error, habla con la junta.`,
  ya_es_miembro: "Ya perteneces a esta comunidad.",
};

function mensajeError(mensaje: string | undefined) {
  const clave = Object.keys(ERRORES_UNIRSE).find((c) => mensaje?.includes(c));
  return clave ? ERRORES_UNIRSE[clave] : "No se pudo completar el registro. Inténtalo de nuevo.";
}

/**
 * Registro con la invitación. Si ya hay sesión, solo se une a la comunidad
 * con la vivienda elegida; si no, crea la cuenta (teléfono o correo y
 * contraseña elegida por el vecino) y entra directamente.
 */
export async function unirseConInvitacion(
  estado: EstadoUnirse,
  datos: FormData,
): Promise<EstadoUnirse> {
  const resultado = await registrarConInvitacion(datos);
  return {
    ...resultado,
    intento: (estado.intento ?? 0) + 1,
    valores: {
      nombre: String(datos.get("nombre") ?? ""),
      apellidos: String(datos.get("apellidos") ?? ""),
      contacto: String(datos.get("contacto") ?? ""),
    },
  };
}

async function registrarConInvitacion(datos: FormData): Promise<EstadoUnirse> {
  const codigo = normalizarCodigo(String(datos.get("codigo") ?? ""));
  const fincaId = String(datos.get("fincaId") ?? "");

  if (!codigoValido(codigo)) return { error: ERRORES_UNIRSE.invitacion_no_valida };
  if (!z.string().uuid().safeParse(fincaId).success) {
    return { error: "Elige tu casa o piso." };
  }

  const admin = crearClienteAdmin();
  const { data: filas } = await admin.rpc("datos_invitacion", { p_codigo: codigo });
  if (!filas || filas.length === 0) return { error: ERRORES_UNIRSE.invitacion_no_valida };

  const vivienda = filas.find((fila) => fila.finca_id === fincaId);
  if (!vivienda) return { error: ERRORES_UNIRSE.vivienda_no_valida };

  const usuario = await obtenerUsuarioActual();

  // Con sesión iniciada: se une con su cuenta.
  if (usuario) {
    if ((vivienda.personas ?? 0) >= MAXIMO_POR_VIVIENDA) {
      return { error: ERRORES_UNIRSE.vivienda_completa };
    }
    const { data: perfil } = await admin
      .from("perfiles")
      .select("nombre, apellidos")
      .eq("id", usuario.id)
      .maybeSingle();
    const nombreCompleto =
      [perfil?.nombre, perfil?.apellidos].filter(Boolean).join(" ").trim() || "Vecino";

    const { error } = await admin.rpc("unirse_con_invitacion", {
      p_codigo: codigo,
      p_finca_id: fincaId,
      p_usuario_id: usuario.id,
      p_nombre: nombreCompleto,
    });
    if (error && !error.message.includes("ya_es_miembro")) {
      return { error: mensajeError(error.message) };
    }

    await recordarComunidad(vivienda.comunidad_id);
    revalidatePath("/", "layout");
    redirect("/panel");
  }

  const resultado = esquemaRegistro.safeParse({
    nombre: datos.get("nombre"),
    apellidos: datos.get("apellidos") || undefined,
    contacto: datos.get("contacto"),
    contrasena: datos.get("contrasena"),
    repetir: datos.get("repetir"),
  });
  if (!resultado.success) {
    return { error: resultado.error.issues[0]?.message ?? "Revisa los datos." };
  }

  if ((vivienda.personas ?? 0) >= MAXIMO_POR_VIVIENDA) {
    return { error: ERRORES_UNIRSE.vivienda_completa };
  }

  const { nombre, apellidos, contrasena } = resultado.data;
  const { correo, telefono } = resultado.data.contacto;

  const existente = await buscarPerfilPorContacto(admin, telefono, correo);
  if (existente.conflicto || existente.perfil) {
    return {
      error: telefono
        ? "Ya hay una cuenta con ese teléfono. Entra con tu contraseña y vuelve a abrir el enlace."
        : "Ya hay una cuenta con ese correo. Entra con tu contraseña y vuelve a abrir el enlace.",
      yaTieneCuenta: true,
    };
  }

  const correoAuth = correo ?? correoDesdeTelefono(telefono!);
  const { data: creado, error: errorAlta } = await admin.auth.admin.createUser({
    email: correoAuth,
    password: contrasena,
    email_confirm: true,
    user_metadata: { nombre },
  });

  if (errorAlta || !creado.user) {
    const repetido = /already|registered|exists/i.test(errorAlta?.message ?? "");
    return repetido
      ? {
          error: "Ya hay una cuenta con esos datos. Entra con tu contraseña y vuelve a abrir el enlace.",
          yaTieneCuenta: true,
        }
      : { error: "No se pudo crear tu cuenta. Inténtalo de nuevo." };
  }

  const usuarioId = creado.user.id;

  await admin
    .from("perfiles")
    .update({
      nombre,
      apellidos: apellidos || null,
      telefono,
      correo: correoAuth,
    })
    .eq("id", usuarioId);

  const nombreCompleto = [nombre, apellidos].filter(Boolean).join(" ");
  const { error: errorUnion } = await admin.rpc("unirse_con_invitacion", {
    p_codigo: codigo,
    p_finca_id: fincaId,
    p_usuario_id: usuarioId,
    p_nombre: nombreCompleto,
  });

  if (errorUnion) {
    // No dejar cuentas sueltas sin comunidad.
    await admin.auth.admin.deleteUser(usuarioId);
    return { error: mensajeError(errorUnion.message) };
  }

  const supabase = await crearClienteServidor();
  const { error: errorEntrar } = await supabase.auth.signInWithPassword({
    email: correoAuth,
    password: contrasena,
  });

  await recordarComunidad(vivienda.comunidad_id);
  revalidatePath("/", "layout");
  redirect(errorEntrar ? "/entrar" : "/panel");
}

"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { obtenerUsuarioActual } from "@/lib/auth";
import { crearClienteAdmin } from "@/lib/supabase/admin";
import { crearClienteServidor } from "@/lib/supabase/servidor";
import {
  correoDesdeTelefono,
  esCorreoInterno,
  normalizarTelefono,
  telefonoValido,
} from "@/lib/telefono";

const esquema = z
  .object({
    contrasena: z.string().min(8, "La contraseña debe tener al menos 8 caracteres."),
    repetir: z.string(),
  })
  .refine((datos) => datos.contrasena === datos.repetir, {
    message: "Las contraseñas no coinciden.",
    path: ["repetir"],
  });

export type EstadoContrasena = { error?: string; ok?: boolean };

export async function cambiarContrasena(
  _estado: EstadoContrasena,
  datos: FormData,
): Promise<EstadoContrasena> {
  const usuario = await obtenerUsuarioActual();
  if (!usuario) return { error: "Tu sesión ha caducado. Vuelve a entrar." };

  const resultado = esquema.safeParse({
    contrasena: datos.get("contrasena"),
    repetir: datos.get("repetir"),
  });

  if (!resultado.success) {
    return { error: resultado.error.issues[0]?.message ?? "Revisa la contraseña." };
  }

  const supabase = await crearClienteServidor();
  const { error } = await supabase.auth.updateUser({
    password: resultado.data.contrasena,
  });

  if (error) return { error: "No se pudo cambiar la contraseña." };

  return { ok: true };
}

// ------------------------------------------------------------
// Mis datos: nombre, apellidos y telefono
// ------------------------------------------------------------
export type EstadoMisDatos = { error?: string; ok?: boolean };

const esquemaMisDatos = z.object({
  nombre: z.string().trim().min(1, "Escribe tu nombre.").max(100, "El nombre es demasiado largo."),
  apellidos: z.string().trim().max(150, "Los apellidos son demasiado largos."),
  telefono: z
    .string()
    .trim()
    .refine((valor) => valor === "" || telefonoValido(valor), "Escribe un teléfono válido de 9 cifras."),
});

/**
 * Cada vecino edita su nombre y su telefono. Si la cuenta se creo con el
 * telefono (correo interno de Auth), al cambiar el numero tambien se cambia el
 * correo interno, para que pueda seguir entrando con el numero nuevo. Si se
 * creo con un correo real, el telefono queda como segunda forma de entrar.
 */
export async function guardarMisDatos(
  _estado: EstadoMisDatos,
  datos: FormData,
): Promise<EstadoMisDatos> {
  const usuario = await obtenerUsuarioActual();
  if (!usuario) return { error: "Tu sesión ha caducado. Vuelve a entrar." };

  const resultado = esquemaMisDatos.safeParse({
    nombre: datos.get("nombre") ?? "",
    apellidos: datos.get("apellidos") ?? "",
    telefono: datos.get("telefono") ?? "",
  });
  if (!resultado.success) {
    return { error: resultado.error.issues[0]?.message ?? "Revisa los datos." };
  }

  const { nombre, apellidos } = resultado.data;
  const telefono = resultado.data.telefono ? normalizarTelefono(resultado.data.telefono) : null;

  const supabase = await crearClienteServidor();
  const { data: perfil } = await supabase
    .from("perfiles")
    .select("telefono, correo")
    .eq("id", usuario.id)
    .maybeSingle();
  if (!perfil) return { error: "No se encontró tu cuenta." };

  const telefonoActual = perfil.telefono ? normalizarTelefono(perfil.telefono) : null;
  const cambiaTelefono = telefono !== telefonoActual;

  const cambios: { nombre: string; apellidos: string | null; telefono?: string | null; correo?: string } = {
    nombre,
    apellidos: apellidos || null,
  };

  let correoAuth: string | null = null;
  let correoAuthNuevo: string | null = null;

  if (cambiaTelefono) {
    const admin = crearClienteAdmin();
    const { data: datosAuth } = await admin.auth.admin.getUserById(usuario.id);
    correoAuth = datosAuth?.user?.email ?? null;
    const entraConTelefono = esCorreoInterno(correoAuth);

    if (!telefono && entraConTelefono) {
      return {
        error: "Entras en la app con tu teléfono, así que no puedes dejarlo vacío. Puedes cambiarlo por otro.",
      };
    }

    if (telefono) {
      const { data: repetido } = await admin
        .from("perfiles")
        .select("id")
        .eq("telefono", telefono)
        .neq("id", usuario.id)
        .limit(1)
        .maybeSingle();
      if (repetido) return { error: "Ese teléfono ya lo usa otra persona de la app." };
    }

    if (entraConTelefono && telefono) {
      correoAuthNuevo = correoDesdeTelefono(telefono);
      const { error: errorAuth } = await admin.auth.admin.updateUserById(usuario.id, {
        email: correoAuthNuevo,
        email_confirm: true,
      });
      if (errorAuth) return { error: "No se pudo cambiar tu teléfono de acceso. Inténtalo de nuevo." };
      // El perfil guarda el correo interno cuando no hay uno real.
      if (!perfil.correo || esCorreoInterno(perfil.correo)) cambios.correo = correoAuthNuevo;
    }

    cambios.telefono = telefono;
  }

  const { error } = await supabase.from("perfiles").update(cambios).eq("id", usuario.id);

  if (error) {
    if (correoAuthNuevo && correoAuth) {
      // Deja el acceso como estaba para no bloquear la cuenta.
      await crearClienteAdmin().auth.admin.updateUserById(usuario.id, {
        email: correoAuth,
        email_confirm: true,
      });
    }
    return {
      error: error.code === "23505" ? "Ese teléfono ya lo usa otra persona de la app." : "No se pudieron guardar tus datos.",
    };
  }

  revalidatePath("/", "layout");
  return { ok: true };
}

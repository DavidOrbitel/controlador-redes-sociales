"use server";
import { and, eq, ne, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, schema as s } from "@/db";
import { hashClave, problemaClave, verificarClave } from "@/lib/claves";
import { requiereAdmin, requiereUsuario, cerrarSesionesDe, abrirSesion, registrar } from "@/lib/sesion";
import { texto, conErrores, ErrorFormulario, type EstadoFormulario } from "@/lib/formularios";

const ROLES = ["admin", "gestor", "diseno"] as const;
type Rol = (typeof ROLES)[number];

function leerRol(fd: FormData): Rol {
  const r = texto(fd, "rol") as Rol;
  if (!ROLES.includes(r)) throw new ErrorFormulario("Elige un rol.");
  return r;
}

async function emailLibre(email: string, excluirId?: number) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ErrorFormulario("El email no es válido.");
  const conds = [eq(sql`lower(${s.personas.email})`, email)];
  if (excluirId) conds.push(ne(s.personas.id, excluirId));
  const [x] = await db.select({ id: s.personas.id }).from(s.personas).where(and(...conds));
  if (x) throw new ErrorFormulario("Ya hay otra persona con ese email.");
}

function leerClave(fd: FormData, campo = "clave") {
  const clave = String(fd.get(campo) ?? "");
  const p = problemaClave(clave);
  if (p) throw new ErrorFormulario(p);
  return clave;
}

/** ¿Quedaría algún administrador activo con contraseña si quitamos a esta persona? */
async function quedaOtroAdmin(personaId: number) {
  const [x] = await db.select({ id: s.personas.id }).from(s.personas)
    .where(and(eq(s.personas.rol, "admin"), eq(s.personas.activo, true), ne(s.personas.id, personaId), sql`${s.personas.claveHash} is not null`));
  return !!x;
}

export async function crearPersona(_: EstadoFormulario, fd: FormData): Promise<EstadoFormulario> {
  const yo = await requiereAdmin();
  const r = await conErrores(async () => {
    const nombre = texto(fd, "nombre", { obligatorio: "Escribe el nombre.", max: 80 });
    const email = texto(fd, "email", { obligatorio: "Escribe el email.", max: 200 }).toLowerCase();
    await emailLibre(email);
    const claveHash = await hashClave(leerClave(fd));
    await db.insert(s.personas).values({ nombre, email, rol: leerRol(fd), claveHash });
    await registrar(yo.id, "crear usuario", { detalle: email });
    return { ok: `${nombre} ya puede entrar con su email y la contraseña que has puesto.` };
  });
  if (!r.error) revalidatePath("/equipo");
  return r;
}

export async function actualizarPersona(id: number, _: EstadoFormulario, fd: FormData): Promise<EstadoFormulario> {
  const yo = await requiereAdmin();
  const r = await conErrores(async () => {
    const nombre = texto(fd, "nombre", { obligatorio: "Escribe el nombre.", max: 80 });
    const email = texto(fd, "email", { obligatorio: "Escribe el email.", max: 200 }).toLowerCase();
    await emailLibre(email, id);
    const rol = leerRol(fd);
    const activo = fd.get("activo") === "on";
    if ((rol !== "admin" || !activo) && !(await quedaOtroAdmin(id)))
      throw new ErrorFormulario("Tiene que quedar al menos un administrador activo.");
    await db.update(s.personas).set({ nombre, email, rol, activo }).where(eq(s.personas.id, id));
    if (!activo) await cerrarSesionesDe(id);
    await registrar(yo.id, "editar usuario", { detalle: email });
    return { ok: "Guardado." };
  });
  if (!r.error) revalidatePath("/", "layout");
  return r;
}

export async function ponerClave(id: number, _: EstadoFormulario, fd: FormData): Promise<EstadoFormulario> {
  const yo = await requiereAdmin();
  const r = await conErrores(async () => {
    const [p] = await db.select().from(s.personas).where(eq(s.personas.id, id));
    if (!p) throw new ErrorFormulario("Esta persona ya no existe.");
    if (!p.email) throw new ErrorFormulario("Pon primero su email y guarda; es lo que usará para entrar.");
    await db.update(s.personas).set({ claveHash: await hashClave(leerClave(fd)) }).where(eq(s.personas.id, id));
    await cerrarSesionesDe(id);
    if (id === yo.id) await abrirSesion(id);
    await registrar(yo.id, "cambiar contraseña de usuario", { detalle: String(id) });
    return { ok: "Contraseña nueva guardada. Se han cerrado sus sesiones abiertas." };
  });
  return r;
}

export async function cambiarMiClave(_: EstadoFormulario, fd: FormData): Promise<EstadoFormulario> {
  const yo = await requiereUsuario();
  return conErrores(async () => {
    const [p] = await db.select().from(s.personas).where(eq(s.personas.id, yo.id));
    if (!(await verificarClave(String(fd.get("actual") ?? ""), p?.claveHash))) throw new ErrorFormulario("La contraseña actual no es correcta.");
    const nueva = leerClave(fd, "nueva");
    if (nueva !== String(fd.get("nueva2") ?? "")) throw new ErrorFormulario("Las contraseñas nuevas no coinciden.");
    await db.update(s.personas).set({ claveHash: await hashClave(nueva) }).where(eq(s.personas.id, yo.id));
    await cerrarSesionesDe(yo.id);
    await abrirSesion(yo.id);
    await registrar(yo.id, "cambiar su contraseña");
    return { ok: "Contraseña cambiada. Se han cerrado tus sesiones en otros dispositivos." };
  });
}

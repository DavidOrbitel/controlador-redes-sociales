"use server";
import { eq, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { db, schema as s } from "@/db";
import { hashClave, verificarClave, problemaClave } from "@/lib/claves";
import { abrirSesion, cerrarSesion, hayUsuarios, registrar } from "@/lib/sesion";
import { texto, conErrores, ErrorFormulario, type EstadoFormulario } from "@/lib/formularios";

// Límite sencillo de intentos fallidos: 5 cada 15 minutos por email + IP (en memoria del servidor).
const intentos = new Map<string, { n: number; desde: number }>();
const VENTANA = 15 * 60_000, MAXIMO = 5;

async function claveIntento(email: string) {
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "local";
  return `${email}|${ip}`;
}

const rutaSegura = (v: string) => (v.startsWith("/") && !v.startsWith("//") ? v : "/");

export async function entrar(_: EstadoFormulario, fd: FormData): Promise<EstadoFormulario> {
  const r = await conErrores(async () => {
    const email = texto(fd, "email", { obligatorio: "Escribe tu email." }).toLowerCase();
    const clave = String(fd.get("clave") ?? "");
    const k = await claveIntento(email);
    const i = intentos.get(k);
    if (i && Date.now() - i.desde < VENTANA && i.n >= MAXIMO)
      throw new ErrorFormulario("Demasiados intentos fallidos. Espera 15 minutos y vuelve a probar.");
    const [p] = await db.select().from(s.personas).where(eq(sql`lower(${s.personas.email})`, email));
    const ok = await verificarClave(clave, p?.claveHash);
    if (!p || !ok || !p.activo) {
      const prev = i && Date.now() - i.desde < VENTANA ? i : { n: 0, desde: Date.now() };
      intentos.set(k, { n: prev.n + 1, desde: prev.desde });
      throw new ErrorFormulario("Email o contraseña incorrectos.");
    }
    intentos.delete(k);
    await abrirSesion(p.id);
    await registrar(p.id, "entrar");
  });
  if (r.error) return r;
  redirect(rutaSegura(String(fd.get("volver") ?? "/")));
}

export async function salir() {
  await cerrarSesion();
  redirect("/entrar");
}

/** Solo funciona mientras nadie tenga contraseña: crea el primer administrador. */
export async function crearPrimerAdmin(_: EstadoFormulario, fd: FormData): Promise<EstadoFormulario> {
  const r = await conErrores(async () => {
    if (await hayUsuarios()) throw new ErrorFormulario("Ya existe un administrador. Entra con tu cuenta.");
    const nombre = texto(fd, "nombre", { obligatorio: "Escribe tu nombre.", max: 80 });
    const email = texto(fd, "email", { obligatorio: "Escribe tu email.", max: 200 }).toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ErrorFormulario("El email no es válido.");
    const clave = String(fd.get("clave") ?? "");
    const problema = problemaClave(clave);
    if (problema) throw new ErrorFormulario(problema);
    if (clave !== String(fd.get("clave2") ?? "")) throw new ErrorFormulario("Las contraseñas no coinciden.");
    const claveHash = await hashClave(clave);
    const [existente] = await db.select().from(s.personas).where(eq(sql`lower(${s.personas.email})`, email));
    const [p] = existente
      ? await db.update(s.personas).set({ nombre, rol: "admin", claveHash, activo: true }).where(eq(s.personas.id, existente.id)).returning()
      : await db.insert(s.personas).values({ nombre, email, rol: "admin", claveHash }).returning();
    await abrirSesion(p.id);
    await registrar(p.id, "crear primer administrador");
  });
  if (r.error) return r;
  redirect("/equipo?bienvenida=1");
}

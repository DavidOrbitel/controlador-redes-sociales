import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq, gt, lt, isNotNull } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { hashToken, nuevoToken } from "./claves";

export const COOKIE_SESION = "rrss_sesion";
const DURACION_DIAS = 30;

export type Usuario = { id: number; nombre: string; email: string | null; rol: "admin" | "gestor" | "diseno" };

async function esHttps() {
  const h = await headers();
  return h.get("x-forwarded-proto") === "https" || (h.get("origin") ?? "").startsWith("https://");
}

export async function abrirSesion(personaId: number) {
  const token = nuevoToken();
  const expira = new Date(Date.now() + DURACION_DIAS * 864e5);
  await db.insert(s.sesiones).values({ id: hashToken(token), personaId, expira });
  await db.update(s.personas).set({ ultimoAcceso: new Date() }).where(eq(s.personas.id, personaId));
  await db.delete(s.sesiones).where(lt(s.sesiones.expira, new Date())); // limpieza de caducadas
  (await cookies()).set(COOKIE_SESION, token, {
    httpOnly: true, sameSite: "lax", secure: await esHttps(), path: "/", expires: expira,
  });
}

export async function cerrarSesion() {
  const jar = await cookies();
  const token = jar.get(COOKIE_SESION)?.value;
  if (token) await db.delete(s.sesiones).where(eq(s.sesiones.id, hashToken(token)));
  jar.delete(COOKIE_SESION);
}

/** Cierra todas las sesiones de una persona (al cambiar su contraseña o desactivarla). */
export async function cerrarSesionesDe(personaId: number) {
  await db.delete(s.sesiones).where(eq(s.sesiones.personaId, personaId));
}

/** Usuario de la petición actual, o null. Se calcula una vez por petición. */
export const usuarioActual = cache(async (): Promise<Usuario | null> => {
  const token = (await cookies()).get(COOKIE_SESION)?.value;
  if (!token) return null;
  const [fila] = await db.select({ id: s.personas.id, nombre: s.personas.nombre, email: s.personas.email, rol: s.personas.rol })
    .from(s.sesiones).innerJoin(s.personas, eq(s.sesiones.personaId, s.personas.id))
    .where(and(eq(s.sesiones.id, hashToken(token)), gt(s.sesiones.expira, new Date()), eq(s.personas.activo, true)));
  return fila ?? null;
});

/** Para páginas y acciones: sin sesión, manda a la pantalla de entrada. */
export async function requiereUsuario(): Promise<Usuario> {
  const u = await usuarioActual();
  if (!u) redirect("/entrar");
  return u;
}

export async function requiereAdmin(): Promise<Usuario> {
  const u = await requiereUsuario();
  if (u.rol !== "admin") redirect("/");
  return u;
}

/** ¿Hay ya alguien que pueda entrar? Si no, se ofrece crear el primer administrador. */
export async function hayUsuarios(): Promise<boolean> {
  const [x] = await db.select({ id: s.personas.id }).from(s.personas).where(isNotNull(s.personas.claveHash)).limit(1);
  return !!x;
}

export async function registrar(
  personaId: number | null, accion: string,
  extra: { detalle?: string; clienteId?: number | null; publicacionId?: number | null } = {},
) {
  await db.insert(s.actividad).values({
    personaId, accion, detalle: extra.detalle ?? "", clienteId: extra.clienteId ?? null, publicacionId: extra.publicacionId ?? null,
  });
}

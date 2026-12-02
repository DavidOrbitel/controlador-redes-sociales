import "server-only";
import { and, asc, eq } from "drizzle-orm";
import { db, schema as s } from "@/db";

/** Cuentas activas de clientes activos y personas del equipo, para los desplegables. */
export async function opcionesPublicacion() {
  const [cuentas, personas] = await Promise.all([
    db.select({ id: s.cuentas.id, red: s.cuentas.red, cliente: s.clientes.nombre, slug: s.clientes.slug })
      .from(s.cuentas).innerJoin(s.clientes, eq(s.cuentas.clienteId, s.clientes.id))
      .where(and(eq(s.cuentas.activa, true), eq(s.clientes.activo, true)))
      .orderBy(asc(s.clientes.nombre), asc(s.cuentas.id)),
    db.select().from(s.personas).orderBy(asc(s.personas.nombre)),
  ]);
  return { cuentas, personas };
}

export const rutaSegura = (v: string | undefined, porDefecto: string) =>
  v && v.startsWith("/") && !v.startsWith("//") ? v : porDefecto;

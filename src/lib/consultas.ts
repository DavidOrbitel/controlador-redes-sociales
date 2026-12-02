import "server-only";
import { and, asc, gte, lte, eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { hoyISO, sumarDias, diasEntre } from "./fechas";
import { calcularEstadoCuenta, peorSemaforo, type EstadoCuenta } from "./semaforo";
import type { Red, EstadoPublicacion, Semaforo } from "./dominio";

export type PublicacionVista = {
  id: number; fecha: string; estado: EstadoPublicacion; titulo: string; etapa: number;
  red: Red; cuentaId: number; clienteId: number; responsable: string | null;
};
export type CuentaVista = { id: number; red: Red; usuario: string; frecuenciaSemanal: number; estado: EstadoCuenta };
export type ClienteVista = {
  id: number; slug: string; nombre: string; sector: string; color: string; responsable: string | null;
  semaforo: Semaforo; cuentas: CuentaVista[]; mixEmbudo: number[];
};

/** Estado de todos los clientes activos, con las publicaciones de la ventana [hoy-35, hoy+14]. */
export async function cargarPanel(hoy = hoyISO()) {
  const [personas, clientes, cuentas, pubs] = await Promise.all([
    db.select().from(s.personas),
    db.select().from(s.clientes).where(eq(s.clientes.activo, true)).orderBy(asc(s.clientes.nombre)),
    db.select().from(s.cuentas).where(eq(s.cuentas.activa, true)),
    db.select().from(s.publicaciones)
      .where(and(gte(s.publicaciones.fecha, sumarDias(hoy, -35)), lte(s.publicaciones.fecha, sumarDias(hoy, 14))))
      .orderBy(asc(s.publicaciones.fecha)),
  ]);
  const nombre = (id: number | null) => personas.find((p) => p.id === id)?.nombre ?? null;
  const cuentaDe = new Map(cuentas.map((c) => [c.id, c]));

  const publicaciones: PublicacionVista[] = pubs.flatMap((p) => {
    const c = cuentaDe.get(p.cuentaId);
    if (!c) return [];
    return [{ id: p.id, fecha: p.fecha, estado: p.estado, titulo: p.titulo, etapa: p.etapa,
      red: c.red as Red, cuentaId: c.id, clienteId: c.clienteId, responsable: nombre(p.responsableId) }];
  });

  const vista: ClienteVista[] = clientes.map((cl) => {
    const cts: CuentaVista[] = cuentas.filter((c) => c.clienteId === cl.id).map((c) => ({
      id: c.id, red: c.red as Red, usuario: c.usuario, frecuenciaSemanal: c.frecuenciaSemanal,
      estado: calcularEstadoCuenta(c.frecuenciaSemanal, publicaciones.filter((p) => p.cuentaId === c.id), hoy),
    }));
    const ultimos30 = publicaciones.filter((p) => p.clienteId === cl.id && diasEntre(p.fecha, hoy) <= 30 && diasEntre(p.fecha, hoy) >= 0);
    const n = [0, 0, 0, 0];
    ultimos30.forEach((p) => n[p.etapa - 1]++);
    const total = n.reduce((a, b) => a + b, 0) || 1;
    return {
      id: cl.id, slug: cl.slug, nombre: cl.nombre, sector: cl.sector, color: cl.color,
      responsable: nombre(cl.responsableId), cuentas: cts,
      semaforo: peorSemaforo(cts.map((c) => c.estado.color)),
      mixEmbudo: n.map((x) => Math.round((x / total) * 100)),
    };
  });

  return { hoy, clientes: vista, publicaciones };
}

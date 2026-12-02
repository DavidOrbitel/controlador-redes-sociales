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

  return { hoy, clientes: vista, publicaciones, personas };
}

/** Todo lo de un cliente para su ficha. */
export async function cargarFicha(slug: string, hoy = hoyISO()) {
  const panel = await cargarPanel(hoy);
  const cliente = panel.clientes.find((c) => c.slug === slug);
  if (!cliente) return null;
  const id = cliente.id;
  const [marca] = await db.select().from(s.identidadesMarca).where(eq(s.identidadesMarca.clienteId, id));
  const [briefing] = await db.select().from(s.briefings).where(eq(s.briefings.clienteId, id));
  const [archivos, embudo, estrategias] = await Promise.all([
    db.select().from(s.archivos).where(eq(s.archivos.clienteId, id)),
    db.select().from(s.etapasEmbudo).where(eq(s.etapasEmbudo.clienteId, id)).orderBy(asc(s.etapasEmbudo.etapa)),
    db.select().from(s.estrategias).where(and(eq(s.estrategias.clienteId, id), eq(s.estrategias.activa, true))),
  ]);
  const estrategia = estrategias[0] ?? null;
  const objetivos = estrategia
    ? await db.select().from(s.objetivos).where(eq(s.objetivos.estrategiaId, estrategia.id)).orderBy(asc(s.objetivos.id))
    : [];
  const idsCuentas = cliente.cuentas.map((c) => c.id);
  const todasMetricas = idsCuentas.length
    ? await db.select().from(s.metricas).where(gte(s.metricas.fecha, sumarDias(hoy, -90))).orderBy(asc(s.metricas.fecha))
    : [];
  const metricas = new Map(idsCuentas.map((cid) => [cid, todasMetricas.filter((m) => m.cuentaId === cid)]));
  const publicaciones = panel.publicaciones.filter((p) => p.clienteId === id);
  return { hoy, cliente, marca, briefing, archivos, embudo, estrategia, objetivos, metricas, publicaciones, personas: panel.personas };
}

/** Publicaciones entre dos fechas (incluidas), con su cliente. */
export async function cargarPublicaciones(desde: string, hasta: string) {
  const [personas, clientes, filas] = await Promise.all([
    db.select().from(s.personas).orderBy(asc(s.personas.nombre)),
    db.select().from(s.clientes).where(eq(s.clientes.activo, true)).orderBy(asc(s.clientes.nombre)),
    db.select({ p: s.publicaciones, c: s.cuentas }).from(s.publicaciones)
      .innerJoin(s.cuentas, eq(s.publicaciones.cuentaId, s.cuentas.id))
      .where(and(gte(s.publicaciones.fecha, desde), lte(s.publicaciones.fecha, hasta)))
      .orderBy(asc(s.publicaciones.fecha), asc(s.publicaciones.id)),
  ]);
  const nombre = (id: number | null) => personas.find((p) => p.id === id)?.nombre ?? null;
  const publicaciones: PublicacionVista[] = filas.map(({ p, c }) => ({
    id: p.id, fecha: p.fecha, estado: p.estado, titulo: p.titulo, etapa: p.etapa,
    red: c.red as Red, cuentaId: c.id, clienteId: c.clienteId, responsable: nombre(p.responsableId),
  }));
  return { personas, clientes, publicaciones };
}

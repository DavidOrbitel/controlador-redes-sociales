/**
 * Carga datos de EJEMPLO (los mismos del prototipo) si la base de datos está vacía.
 * Las publicaciones y métricas se generan alrededor de la fecha de hoy.
 */
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as s from "./schema";
import datos from "./datos-ejemplo.json";
import { hoyISO, sumarDias } from "../lib/fechas";
import type { EstadoPublicacion } from "../lib/dominio";

const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
const db = drizzle(sql, { schema: s });

const forzar = process.argv.includes("--forzar");
const existentes = await db.select({ id: s.clientes.id }).from(s.clientes).limit(1);
if (existentes.length && !forzar) {
  console.log("La base de datos ya tiene clientes; no se cargan datos de ejemplo (usa --forzar para vaciar y recargar).");
  await sql.end();
  process.exit(0);
}
if (forzar) {
  await sql`TRUNCATE metricas, publicaciones, cuentas, objetivos, estrategias, etapas_embudo, briefings, archivos, identidades_marca, clientes, personas RESTART IDENTITY CASCADE`;
}

let semilla = 7;
const rnd = () => { semilla = (semilla * 16807) % 2147483647; return (semilla - 1) / 2147483646; };
const HOY = hoyISO();

const equipo = await db.insert(s.personas).values(
  [["Laura", "gestor"], ["Marc", "gestor"], ["Ana", "gestor"], ["Javi", "gestor"], ["Sara", "diseno"]]
    .map(([nombre, rol]) => ({ nombre, rol: rol as "gestor" | "diseno" })),
).returning();
const persona = (n: string) => equipo.find((p) => p.nombre === n)!.id;
const sara = persona("Sara");

type Cuenta = { red: string; user: string; freq: number; plan: number; venc: number; aprob: number; seg: number };

for (const c of datos as any[]) {
  const [cli] = await db.insert(s.clientes).values({
    slug: c.id, nombre: c.nombre, sector: c.sector, color: c.color, responsableId: persona(c.resp),
  }).returning();

  await db.insert(s.identidadesMarca).values({
    clienteId: cli.id,
    colores: c.marca.colores.map(([nombre, hex]: string[]) => ({ nombre, hex })),
    tipografias: c.marca.tipos, tonoVoz: c.marca.tono, siHacemos: c.marca.si, noHacemos: c.marca.no,
  });
  if (c.marca.archivos.length)
    await db.insert(s.archivos).values(c.marca.archivos.map((nombre: string) => ({ clienteId: cli.id, nombre })));
  await db.insert(s.briefings).values({
    clienteId: cli.id, publicoObjetivo: c.briefing.publico, propuestaValor: c.briefing.valor,
    competencia: c.briefing.competencia, objetivos: c.briefing.objetivos,
    restricciones: c.briefing.restricciones, contactoAprobacion: c.briefing.contacto,
  });
  await db.insert(s.etapasEmbudo).values(c.embudo.map((e: any, i: number) => ({
    clienteId: cli.id, etapa: i + 1, objetivo: e.obj, kpi: e.kpi, redes: e.redes,
    tiposContenido: e.tipos, repartoObjetivo: e.meta,
  })));
  const [est] = await db.insert(s.estrategias).values({
    clienteId: cli.id, periodo: c.estrategia.trim, pilares: c.estrategia.pilares,
  }).returning();
  await db.insert(s.objetivos).values(c.estrategia.objetivos.map(([nombre, valorActual, meta, unidad]: any[]) => ({
    estrategiaId: est.id, nombre, valorActual, meta, unidad,
  })));

  let ti = 0;
  const tema = () => c.temas[ti++ % c.temas.length] as string;
  const etapa = () => {
    const r = rnd() * 100; let a = 0;
    for (let i = 0; i < 4; i++) { a += c.embudo[i].meta + (i === 0 ? 6 : -2); if (r < a) return i + 1; }
    return 4;
  };
  const resp = persona(c.resp);

  for (const a of c.cuentas as Cuenta[]) {
    const [cta] = await db.insert(s.cuentas).values({
      clienteId: cli.id, red: a.red as any, usuario: a.user, frecuenciaSemanal: a.freq,
    }).returning();
    const pubs: (typeof s.publicaciones.$inferInsert)[] = [];
    const add = (fecha: string, estado: EstadoPublicacion, responsableId: number) =>
      pubs.push({ cuentaId: cta.id, fecha, estado, titulo: tema(), etapa: etapa(), responsableId });
    const gap = 7 / a.freq;
    for (let k = 1; k <= Math.round(a.freq * 3); k++) add(sumarDias(HOY, -Math.ceil(k * gap)), "publicada", k % 3 ? resp : sara);
    for (let k = 0; k < a.venc; k++) add(sumarDias(HOY, -1 - k), "diseno", sara);
    for (let k = 0; k < a.plan; k++) {
      const off = Math.min(6, Math.floor((k * 7) / Math.max(a.plan, 1)));
      let estado: EstadoPublicacion = off <= 1 ? "programada" : off <= 3 ? "revision_cliente" : "diseno";
      if (k < a.aprob) estado = "revision_cliente";
      add(sumarDias(HOY, off), estado, estado === "diseno" ? sara : resp);
    }
    for (let k = 0; k < a.freq; k++) add(sumarDias(HOY, 7 + Math.floor(k * gap)), k % 2 ? "idea" : "redaccion", resp);
    await db.insert(s.publicaciones).values(pubs);

    const mets: (typeof s.metricas.$inferInsert)[] = [];
    let v = a.seg * (0.86 + rnd() * 0.05);
    for (let w = 0; w < 12; w++) {
      v += (a.seg - v) / (12 - w) + (rnd() - 0.4) * a.seg * 0.004;
      mets.push({
        cuentaId: cta.id, fecha: sumarDias(HOY, -(11 - w) * 7), seguidores: Math.round(w === 11 ? a.seg : v),
        alcance: Math.round(a.seg * (0.3 + rnd() * 0.6)), engagement: +(2 + rnd() * 4.5).toFixed(1),
      });
    }
    await db.insert(s.metricas).values(mets);
  }
}
console.log(`Datos de ejemplo cargados: ${datos.length} clientes.`);
await sql.end();

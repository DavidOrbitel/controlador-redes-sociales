import {
  pgTable, pgEnum, serial, integer, smallint, text, date, timestamp, numeric, jsonb, boolean, uniqueIndex, index,
} from "drizzle-orm/pg-core";

export const redEnum = pgEnum("red", ["IG", "FB", "LI", "TT", "YT", "X"]);
export const estadoPublicacionEnum = pgEnum("estado_publicacion", [
  "idea", "redaccion", "diseno", "revision_cliente", "programada", "publicada",
]);
export const rolEnum = pgEnum("rol", ["admin", "gestor", "diseno"]);

/** Personas del equipo de Orbitel. */
export const personas = pgTable("personas", {
  id: serial("id").primaryKey(),
  nombre: text("nombre").notNull(),
  email: text("email").unique(),
  rol: rolEnum("rol").notNull().default("gestor"),
  telegramChatId: text("telegram_chat_id"),
  /** Hash scrypt de la contraseña. Sin contraseña la persona no puede entrar en la app. */
  claveHash: text("clave_hash"),
  activo: boolean("activo").notNull().default(true),
  ultimoAcceso: timestamp("ultimo_acceso", { withTimezone: true }),
});

/** Sesiones abiertas. Se guarda el hash del token, nunca el token. */
export const sesiones = pgTable("sesiones", {
  id: text("id").primaryKey(),
  personaId: integer("persona_id").notNull().references(() => personas.id, { onDelete: "cascade" }),
  expira: timestamp("expira", { withTimezone: true }).notNull(),
  creada: timestamp("creada", { withTimezone: true }).notNull().defaultNow(),
});

/** Registro de quién hizo qué (también servirá para los avisos de Telegram). */
export const actividad = pgTable("actividad", {
  id: serial("id").primaryKey(),
  personaId: integer("persona_id").references(() => personas.id, { onDelete: "set null" }),
  accion: text("accion").notNull(),
  detalle: text("detalle").notNull().default(""),
  clienteId: integer("cliente_id").references(() => clientes.id, { onDelete: "cascade" }),
  publicacionId: integer("publicacion_id"),
  fecha: timestamp("fecha", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("actividad_fecha_idx").on(t.fecha)]);

export const clientes = pgTable("clientes", {
  id: serial("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  nombre: text("nombre").notNull(),
  sector: text("sector").notNull().default(""),
  color: text("color").notNull().default("#0f6e6a"),
  logoUrl: text("logo_url"),
  responsableId: integer("responsable_id").references(() => personas.id),
  activo: boolean("activo").notNull().default(true),
  notas: text("notas"),
  creadoEn: timestamp("creado_en", { withTimezone: true }).notNull().defaultNow(),
});

export type ColorMarca = { nombre: string; hex: string };

export const identidadesMarca = pgTable("identidades_marca", {
  clienteId: integer("cliente_id").primaryKey().references(() => clientes.id, { onDelete: "cascade" }),
  colores: jsonb("colores").$type<ColorMarca[]>().notNull().default([]),
  tipografias: jsonb("tipografias").$type<string[]>().notNull().default([]),
  tonoVoz: text("tono_voz").notNull().default(""),
  siHacemos: jsonb("si_hacemos").$type<string[]>().notNull().default([]),
  noHacemos: jsonb("no_hacemos").$type<string[]>().notNull().default([]),
});

export const archivos = pgTable("archivos", {
  id: serial("id").primaryKey(),
  clienteId: integer("cliente_id").notNull().references(() => clientes.id, { onDelete: "cascade" }),
  nombre: text("nombre").notNull(),
  url: text("url"),
  categoria: text("categoria").notNull().default("marca"),
});

export const briefings = pgTable("briefings", {
  clienteId: integer("cliente_id").primaryKey().references(() => clientes.id, { onDelete: "cascade" }),
  publicoObjetivo: text("publico_objetivo").notNull().default(""),
  propuestaValor: text("propuesta_valor").notNull().default(""),
  competencia: text("competencia").notNull().default(""),
  objetivos: text("objetivos").notNull().default(""),
  restricciones: text("restricciones").notNull().default(""),
  contactoAprobacion: text("contacto_aprobacion").notNull().default(""),
  emailContacto: text("email_contacto"),
});

/** Etapas del embudo: 1 descubrimiento, 2 consideración, 3 conversión, 4 fidelización. */
export const etapasEmbudo = pgTable("etapas_embudo", {
  id: serial("id").primaryKey(),
  clienteId: integer("cliente_id").notNull().references(() => clientes.id, { onDelete: "cascade" }),
  etapa: smallint("etapa").notNull(),
  objetivo: text("objetivo").notNull().default(""),
  kpi: text("kpi").notNull().default(""),
  redes: jsonb("redes").$type<string[]>().notNull().default([]),
  tiposContenido: text("tipos_contenido").notNull().default(""),
  repartoObjetivo: smallint("reparto_objetivo").notNull().default(25),
}, (t) => [uniqueIndex("etapa_cliente_uq").on(t.clienteId, t.etapa)]);

export const estrategias = pgTable("estrategias", {
  id: serial("id").primaryKey(),
  clienteId: integer("cliente_id").notNull().references(() => clientes.id, { onDelete: "cascade" }),
  periodo: text("periodo").notNull(), // p. ej. "T4 2026"
  pilares: jsonb("pilares").$type<string[]>().notNull().default([]),
  activa: boolean("activa").notNull().default(true),
});

export const objetivos = pgTable("objetivos", {
  id: serial("id").primaryKey(),
  estrategiaId: integer("estrategia_id").notNull().references(() => estrategias.id, { onDelete: "cascade" }),
  nombre: text("nombre").notNull(),
  valorActual: numeric("valor_actual", { mode: "number" }).notNull().default(0),
  meta: numeric("meta", { mode: "number" }).notNull(),
  unidad: text("unidad").notNull().default(""),
});

/** Una cuenta = un cliente en una red social. */
export const cuentas = pgTable("cuentas", {
  id: serial("id").primaryKey(),
  clienteId: integer("cliente_id").notNull().references(() => clientes.id, { onDelete: "cascade" }),
  red: redEnum("red").notNull(),
  usuario: text("usuario").notNull(),
  frecuenciaSemanal: smallint("frecuencia_semanal").notNull().default(3),
  idExterno: text("id_externo"), // id de página FB / cuenta IG en Meta (fase 2)
  activa: boolean("activa").notNull().default(true),
}, (t) => [uniqueIndex("cuenta_cliente_red_uq").on(t.clienteId, t.red)]);

export const publicaciones = pgTable("publicaciones", {
  id: serial("id").primaryKey(),
  cuentaId: integer("cuenta_id").notNull().references(() => cuentas.id, { onDelete: "cascade" }),
  fecha: date("fecha", { mode: "string" }).notNull(),
  estado: estadoPublicacionEnum("estado").notNull().default("idea"),
  titulo: text("titulo").notNull(),
  copy: text("copy"),
  etapa: smallint("etapa").notNull().default(1),
  responsableId: integer("responsable_id").references(() => personas.id),
  enlaceCreatividad: text("enlace_creatividad"),
  enlacePublicado: text("enlace_publicado"),
  idExterno: text("id_externo"),
  publicadaEn: timestamp("publicada_en", { withTimezone: true }),
  actualizadaPorId: integer("actualizada_por_id").references(() => personas.id, { onDelete: "set null" }),
  actualizadaEn: timestamp("actualizada_en", { withTimezone: true }),
}, (t) => [index("publicaciones_fecha_idx").on(t.fecha), index("publicaciones_cuenta_idx").on(t.cuentaId)]);

/** Foto de métricas de una cuenta en una fecha (cargada a mano o desde la API de la red). */
export const metricas = pgTable("metricas", {
  id: serial("id").primaryKey(),
  cuentaId: integer("cuenta_id").notNull().references(() => cuentas.id, { onDelete: "cascade" }),
  fecha: date("fecha", { mode: "string" }).notNull(),
  seguidores: integer("seguidores").notNull(),
  alcance: integer("alcance"),
  interacciones: integer("interacciones"),
  engagement: numeric("engagement", { mode: "number" }),
}, (t) => [uniqueIndex("metrica_cuenta_fecha_uq").on(t.cuentaId, t.fecha)]);

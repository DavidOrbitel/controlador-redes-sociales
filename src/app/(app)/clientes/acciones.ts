"use server";
import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { mkdir, writeFile, unlink } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { db, schema as s } from "@/db";
import { REDES, type Red } from "@/lib/dominio";
import {
  texto, opcional, lineas, todos, entero, numero, esColor, aSlug, conErrores, ErrorFormulario, type EstadoFormulario,
} from "@/lib/formularios";
import { CARPETA_ARCHIVOS, TAMANO_MAXIMO } from "@/lib/archivos";
import { requiereUsuario, requiereAdmin, registrar } from "@/lib/sesion";

async function slugLibre(nombre: string, excluirId?: number) {
  const base = aSlug(nombre);
  for (let n = 1; ; n++) {
    const slug = n === 1 ? base : `${base}-${n}`;
    const conds = [eq(s.clientes.slug, slug)];
    if (excluirId) conds.push(ne(s.clientes.id, excluirId));
    const [x] = await db.select({ id: s.clientes.id }).from(s.clientes).where(and(...conds));
    if (!x) return slug;
  }
}

function leerDatosBasicos(fd: FormData) {
  const color = texto(fd, "color") || "#0f6e6a";
  if (!esColor(color)) throw new ErrorFormulario("El color del cliente no es válido.");
  const resp = texto(fd, "responsableId");
  return {
    nombre: texto(fd, "nombre", { obligatorio: "Escribe el nombre del cliente.", max: 120 }),
    sector: texto(fd, "sector", { max: 200 }),
    color,
    responsableId: resp ? Number(resp) : null,
    notas: opcional(fd, "notas"),
  };
}

export async function crearCliente(_: EstadoFormulario, fd: FormData): Promise<EstadoFormulario> {
  const yo = await requiereUsuario();
  let slug = "";
  const r = await conErrores(async () => {
    const datos = leerDatosBasicos(fd);
    slug = await slugLibre(datos.nombre);
    await db.transaction(async (tx) => {
      const [c] = await tx.insert(s.clientes).values({ ...datos, slug }).returning();
      await tx.insert(s.actividad).values({ personaId: yo.id, accion: "crear cliente", detalle: datos.nombre, clienteId: c.id });
      await tx.insert(s.identidadesMarca).values({ clienteId: c.id });
      await tx.insert(s.briefings).values({ clienteId: c.id });
      await tx.insert(s.etapasEmbudo).values([1, 2, 3, 4].map((etapa) => ({ clienteId: c.id, etapa, repartoObjetivo: [35, 30, 25, 10][etapa - 1] })));
    });
  });
  if (r.error) return r;
  revalidatePath("/", "layout");
  redirect(`/clientes/${slug}/editar?creado=1`);
}

/** Guarda la ficha completa: datos básicos, identidad, briefing, embudo y estrategia. */
export async function guardarCliente(id: number, _: EstadoFormulario, fd: FormData): Promise<EstadoFormulario> {
  const yo = await requiereUsuario();
  let slug = "";
  const r = await conErrores(async () => {
    const datos = leerDatosBasicos(fd);
    slug = await slugLibre(datos.nombre, id);

    const colores = todos(fd, "colorNombre").map((nombre, i) => ({ nombre, hex: todos(fd, "colorHex")[i] ?? "" }))
      .filter((c) => c.nombre || c.hex);
    for (const c of colores) if (!esColor(c.hex)) throw new ErrorFormulario(`El color «${c.nombre || c.hex}» no es válido.`);

    const etapas = [1, 2, 3, 4].map((e) => ({
      etapa: e,
      objetivo: texto(fd, `etapa${e}.objetivo`), kpi: texto(fd, `etapa${e}.kpi`),
      redes: fd.getAll(`etapa${e}.redes`).map(String).filter((x) => x in REDES),
      tiposContenido: texto(fd, `etapa${e}.contenido`),
      repartoObjetivo: entero(fd, `etapa${e}.reparto`, { min: 0, max: 100, nombre: `Reparto de la etapa ${e}` }),
    }));
    const sumaReparto = etapas.reduce((a, e) => a + e.repartoObjetivo, 0);
    if (sumaReparto !== 100) throw new ErrorFormulario(`El reparto del embudo suma ${sumaReparto} %; tiene que sumar 100 %.`);

    const objetivos = todos(fd, "objNombre").map((nombre, i) => ({
      nombre, actual: todos(fd, "objActual")[i] ?? "", meta: todos(fd, "objMeta")[i] ?? "", unidad: todos(fd, "objUnidad")[i] ?? "",
    })).filter((o) => o.nombre).map((o) => ({
      nombre: o.nombre, unidad: o.unidad,
      valorActual: o.actual ? numero(o.actual, `Valor actual de «${o.nombre}»`) : 0,
      meta: numero(o.meta || "0", `Meta de «${o.nombre}»`),
    }));
    for (const o of objetivos) if (o.meta <= 0) throw new ErrorFormulario(`Pon una meta mayor que 0 a «${o.nombre}».`);

    await db.transaction(async (tx) => {
      await tx.update(s.clientes).set({ ...datos, slug }).where(eq(s.clientes.id, id));
      await tx.insert(s.identidadesMarca).values({ clienteId: id }).onConflictDoNothing();
      await tx.update(s.identidadesMarca).set({
        colores, tipografias: lineas(fd, "tipografias"), tonoVoz: texto(fd, "tonoVoz"),
        siHacemos: lineas(fd, "siHacemos"), noHacemos: lineas(fd, "noHacemos"),
      }).where(eq(s.identidadesMarca.clienteId, id));

      await tx.insert(s.briefings).values({ clienteId: id }).onConflictDoNothing();
      await tx.update(s.briefings).set({
        publicoObjetivo: texto(fd, "publicoObjetivo"), propuestaValor: texto(fd, "propuestaValor"),
        competencia: texto(fd, "competencia"), objetivos: texto(fd, "objetivosCliente"),
        restricciones: texto(fd, "restricciones"), contactoAprobacion: texto(fd, "contactoAprobacion"),
        emailContacto: opcional(fd, "emailContacto"),
      }).where(eq(s.briefings.clienteId, id));

      for (const e of etapas) {
        await tx.insert(s.etapasEmbudo).values({ clienteId: id, ...e })
          .onConflictDoUpdate({ target: [s.etapasEmbudo.clienteId, s.etapasEmbudo.etapa], set: e });
      }

      const periodo = texto(fd, "periodo") || "Sin periodo";
      const pilares = lineas(fd, "pilares");
      const [est] = await tx.select().from(s.estrategias).where(and(eq(s.estrategias.clienteId, id), eq(s.estrategias.activa, true)));
      const estrategiaId = est
        ? (await tx.update(s.estrategias).set({ periodo, pilares }).where(eq(s.estrategias.id, est.id)).returning())[0].id
        : (await tx.insert(s.estrategias).values({ clienteId: id, periodo, pilares }).returning())[0].id;
      await tx.delete(s.objetivos).where(eq(s.objetivos.estrategiaId, estrategiaId));
      if (objetivos.length) await tx.insert(s.objetivos).values(objetivos.map((o) => ({ ...o, estrategiaId })));
      await tx.insert(s.actividad).values({ personaId: yo.id, accion: "editar ficha", detalle: datos.nombre, clienteId: id });
    });
    return { ok: "Cambios guardados." };
  });
  if (r.error) return r;
  revalidatePath("/", "layout");
  redirect(`/clientes/${slug}/editar?guardado=1`);
}

export async function archivarCliente(id: number) {
  const yo = await requiereAdmin();
  await db.update(s.clientes).set({ activo: false }).where(eq(s.clientes.id, id));
  await registrar(yo.id, "archivar cliente", { clienteId: id });
  revalidatePath("/", "layout");
  redirect("/");
}

// ---------- Cuentas ----------

function leerCuenta(fd: FormData) {
  const red = texto(fd, "red") as Red;
  if (!(red in REDES)) throw new ErrorFormulario("Elige una red social.");
  return {
    red,
    usuario: texto(fd, "usuario", { obligatorio: "Escribe el usuario o nombre de la cuenta.", max: 120 }),
    frecuenciaSemanal: entero(fd, "frecuenciaSemanal", { min: 0, max: 30, nombre: "Publicaciones por semana" }),
  };
}

export async function crearCuenta(clienteId: number, slug: string, _: EstadoFormulario, fd: FormData): Promise<EstadoFormulario> {
  const yo = await requiereUsuario();
  const r = await conErrores(async () => {
    const datos = leerCuenta(fd);
    const [existe] = await db.select().from(s.cuentas).where(and(eq(s.cuentas.clienteId, clienteId), eq(s.cuentas.red, datos.red)));
    if (existe) {
      if (existe.activa) throw new ErrorFormulario(`Este cliente ya tiene una cuenta de ${REDES[datos.red]}.`);
      await db.update(s.cuentas).set({ ...datos, activa: true }).where(eq(s.cuentas.id, existe.id));
    } else {
      await db.insert(s.cuentas).values({ clienteId, ...datos });
    }
    await registrar(yo.id, "añadir red", { clienteId, detalle: `${REDES[datos.red]} ${datos.usuario}` });
    return { ok: `Cuenta de ${REDES[datos.red]} añadida.` };
  });
  if (!r.error) revalidatePath(`/clientes/${slug}`, "layout");
  return r;
}

export async function actualizarCuenta(id: number, slug: string, _: EstadoFormulario, fd: FormData): Promise<EstadoFormulario> {
  const yo = await requiereUsuario();
  const r = await conErrores(async () => {
    const { usuario, frecuenciaSemanal } = leerCuenta(fd);
    await db.update(s.cuentas).set({ usuario, frecuenciaSemanal }).where(eq(s.cuentas.id, id));
    await registrar(yo.id, "editar red", { detalle: `${usuario}, ${frecuenciaSemanal}/semana` });
    return { ok: "Guardado." };
  });
  if (!r.error) revalidatePath("/", "layout");
  return r;
}

/** Desactiva la cuenta (no borra su historial de publicaciones ni métricas). */
export async function desactivarCuenta(id: number) {
  const yo = await requiereUsuario();
  const [cta] = await db.update(s.cuentas).set({ activa: false }).where(eq(s.cuentas.id, id)).returning();
  if (cta) await registrar(yo.id, "quitar red", { clienteId: cta.clienteId, detalle: cta.usuario });
  revalidatePath("/", "layout");
}

// ---------- Archivos ----------

export async function subirArchivo(clienteId: number, _: EstadoFormulario, fd: FormData): Promise<EstadoFormulario> {
  const yo = await requiereUsuario();
  const r = await conErrores(async () => {
    const archivo = fd.get("archivo");
    if (!(archivo instanceof File) || archivo.size === 0) throw new ErrorFormulario("Elige un archivo.");
    if (archivo.size > TAMANO_MAXIMO) throw new ErrorFormulario("El archivo supera los 25 MB.");
    const ext = path.extname(archivo.name).toLowerCase().slice(0, 10);
    const nombreDisco = `${randomUUID()}${ext}`;
    await mkdir(CARPETA_ARCHIVOS, { recursive: true });
    await writeFile(path.join(CARPETA_ARCHIVOS, nombreDisco), Buffer.from(await archivo.arrayBuffer()));
    const [a] = await db.insert(s.archivos).values({
      clienteId, nombre: archivo.name.slice(0, 200), categoria: texto(fd, "categoria") || "marca", url: null,
    }).returning();
    await db.update(s.archivos).set({ url: `/archivos/${a.id}/${nombreDisco}` }).where(eq(s.archivos.id, a.id));
    await registrar(yo.id, "subir archivo", { clienteId, detalle: archivo.name });
    return { ok: `«${archivo.name}» subido.` };
  });
  if (!r.error) revalidatePath("/", "layout");
  return r;
}

export async function borrarArchivo(id: number) {
  const yo = await requiereUsuario();
  const [a] = await db.delete(s.archivos).where(eq(s.archivos.id, id)).returning();
  const nombreDisco = a?.url?.split("/").pop();
  if (a) await registrar(yo.id, "borrar archivo", { clienteId: a.clienteId, detalle: a.nombre });
  if (nombreDisco) await unlink(path.join(CARPETA_ARCHIVOS, path.basename(nombreDisco))).catch(() => {});
  revalidatePath("/", "layout");
}

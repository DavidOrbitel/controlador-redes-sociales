"use server";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, schema as s } from "@/db";
import { ESTADOS, ESTADO_TXT } from "@/lib/dominio";
import { requiereUsuario, registrar } from "@/lib/sesion";

/** Pasa una publicación al siguiente estado del flujo. */
export async function avanzarEstado(id: number) {
  const yo = await requiereUsuario();
  const [p] = await db.select().from(s.publicaciones).where(eq(s.publicaciones.id, id));
  if (!p || p.estado === "publicada") return;
  const siguiente = ESTADOS[ESTADOS.indexOf(p.estado) + 1];
  await db.update(s.publicaciones).set({
    estado: siguiente,
    ...(siguiente === "publicada" ? { publicadaEn: new Date() } : {}),
    actualizadaPorId: yo.id, actualizadaEn: new Date(),
  }).where(eq(s.publicaciones.id, id));
  await registrar(yo.id, "cambiar estado", { publicacionId: id, detalle: `${p.titulo}: ${ESTADO_TXT[p.estado]} → ${ESTADO_TXT[siguiente]}` });
  revalidatePath("/", "layout");
}

"use server";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, schema as s } from "@/db";
import { ESTADOS } from "@/lib/dominio";

/** Pasa una publicación al siguiente estado del flujo. */
export async function avanzarEstado(id: number) {
  const [p] = await db.select().from(s.publicaciones).where(eq(s.publicaciones.id, id));
  if (!p || p.estado === "publicada") return;
  const siguiente = ESTADOS[ESTADOS.indexOf(p.estado) + 1];
  await db.update(s.publicaciones).set({
    estado: siguiente,
    ...(siguiente === "publicada" ? { publicadaEn: new Date() } : {}),
  }).where(eq(s.publicaciones.id, id));
  revalidatePath("/", "layout");
}

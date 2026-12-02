"use server";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db, schema as s } from "@/db";
import { ESTADOS, type EstadoPublicacion } from "@/lib/dominio";
import { texto, opcional, entero, esFecha, conErrores, ErrorFormulario, type EstadoFormulario } from "@/lib/formularios";

function leer(fd: FormData) {
  const fecha = texto(fd, "fecha", { obligatorio: "Elige la fecha de publicación." });
  if (!esFecha(fecha)) throw new ErrorFormulario("La fecha no es válida.");
  const estado = texto(fd, "estado") as EstadoPublicacion;
  if (!ESTADOS.includes(estado)) throw new ErrorFormulario("Elige un estado.");
  const cuenta = texto(fd, "cuentaId", { obligatorio: "Elige la cuenta (cliente y red)." });
  const resp = texto(fd, "responsableId");
  return {
    cuentaId: Number(cuenta), fecha, estado,
    titulo: texto(fd, "titulo", { obligatorio: "Escribe un título para la publicación.", max: 200 }),
    copy: opcional(fd, "copy"),
    etapa: entero(fd, "etapa", { min: 1, max: 4, nombre: "Etapa del embudo" }),
    responsableId: resp ? Number(resp) : null,
    enlaceCreatividad: opcional(fd, "enlaceCreatividad"),
    enlacePublicado: opcional(fd, "enlacePublicado"),
  };
}

const volverA = (fd: FormData) => {
  const v = String(fd.get("volver") ?? "");
  return v.startsWith("/") && !v.startsWith("//") ? v : "/calendario";
};

export async function crearPublicacion(_: EstadoFormulario, fd: FormData): Promise<EstadoFormulario> {
  const r = await conErrores(async () => {
    const d = leer(fd);
    await db.insert(s.publicaciones).values({ ...d, publicadaEn: d.estado === "publicada" ? new Date() : null });
  });
  if (r.error) return r;
  revalidatePath("/", "layout");
  redirect(volverA(fd));
}

export async function guardarPublicacion(id: number, _: EstadoFormulario, fd: FormData): Promise<EstadoFormulario> {
  const r = await conErrores(async () => {
    const d = leer(fd);
    const [antes] = await db.select().from(s.publicaciones).where(eq(s.publicaciones.id, id));
    if (!antes) throw new ErrorFormulario("Esta publicación ya no existe.");
    const publicadaEn = d.estado === "publicada" ? (antes.publicadaEn ?? new Date()) : null;
    await db.update(s.publicaciones).set({ ...d, publicadaEn }).where(eq(s.publicaciones.id, id));
  });
  if (r.error) return r;
  revalidatePath("/", "layout");
  redirect(volverA(fd));
}

export async function borrarPublicacion(id: number, volver: string) {
  await db.delete(s.publicaciones).where(eq(s.publicaciones.id, id));
  revalidatePath("/", "layout");
  redirect(volver.startsWith("/") && !volver.startsWith("//") ? volver : "/calendario");
}

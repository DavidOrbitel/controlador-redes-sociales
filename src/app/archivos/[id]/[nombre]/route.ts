import { eq } from "drizzle-orm";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { db, schema as s } from "@/db";
import { CARPETA_ARCHIVOS, tipoMime } from "@/lib/archivos";
import { usuarioActual } from "@/lib/sesion";

export async function GET(_: Request, { params }: { params: Promise<{ id: string; nombre: string }> }) {
  if (!(await usuarioActual())) return new Response("Inicia sesión para ver este archivo", { status: 401 });
  const { id, nombre } = await params;
  const [a] = await db.select().from(s.archivos).where(eq(s.archivos.id, Number(id)));
  const nombreDisco = path.basename(nombre);
  if (!a || !a.url?.endsWith(`/${nombreDisco}`)) return new Response("No encontrado", { status: 404 });
  try {
    const datos = await readFile(path.join(CARPETA_ARCHIVOS, nombreDisco));
    const tipo = tipoMime(a.nombre);
    const enLinea = tipo === "application/pdf" || (tipo.startsWith("image/") && tipo !== "image/svg+xml");
    return new Response(new Uint8Array(datos), {
      headers: {
        "Content-Type": tipo,
        "Content-Disposition": `${enLinea ? "inline" : "attachment"}; filename*=UTF-8''${encodeURIComponent(a.nombre)}`,
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("El archivo ya no está en el servidor", { status: 404 });
  }
}

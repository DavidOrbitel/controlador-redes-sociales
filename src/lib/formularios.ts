/** Utilidades para leer y validar FormData en las acciones del servidor. */

export class ErrorFormulario extends Error {}

export type EstadoFormulario = { error?: string; ok?: string };

export function texto(fd: FormData, campo: string, opciones: { obligatorio?: string; max?: number } = {}): string {
  const v = String(fd.get(campo) ?? "").trim();
  if (opciones.obligatorio && !v) throw new ErrorFormulario(opciones.obligatorio);
  if (v.length > (opciones.max ?? 5000)) throw new ErrorFormulario(`El campo «${campo}» es demasiado largo.`);
  return v;
}

export const opcional = (fd: FormData, campo: string) => texto(fd, campo) || null;

/** Un elemento por línea, sin líneas vacías. */
export const lineas = (fd: FormData, campo: string) =>
  texto(fd, campo).split("\n").map((l) => l.trim()).filter(Boolean);

/** Todos los valores de un campo repetido (filas de una tabla). */
export const todos = (fd: FormData, campo: string) => fd.getAll(campo).map((v) => String(v).trim());

export function entero(fd: FormData, campo: string, { min = 0, max = 1_000_000, nombre = campo } = {}): number {
  const n = Number(String(fd.get(campo) ?? "").replace(",", "."));
  if (!Number.isFinite(n) || n < min || n > max) throw new ErrorFormulario(`${nombre}: escribe un número entre ${min} y ${max}.`);
  return Math.round(n);
}

export function numero(valor: string, nombre: string): number {
  const n = Number(valor.replace(/\./g, "").replace(",", "."));
  if (!Number.isFinite(n)) throw new ErrorFormulario(`${nombre}: «${valor}» no es un número.`);
  return n;
}

export const esColor = (v: string) => /^#[0-9a-fA-F]{6}$/.test(v);
export const esFecha = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));

export function aSlug(nombre: string): string {
  return nombre.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "cliente";
}

/** Ejecuta una acción y convierte los errores de validación en un mensaje para el formulario. */
export async function conErrores(fn: () => Promise<EstadoFormulario | void>): Promise<EstadoFormulario> {
  try {
    return (await fn()) ?? {};
  } catch (e) {
    if (e instanceof ErrorFormulario) return { error: e.message };
    throw e;
  }
}

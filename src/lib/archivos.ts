import path from "node:path";

/** Carpeta donde se guardan los archivos subidos (en Docker, un volumen). */
export const CARPETA_ARCHIVOS = path.resolve(process.env.CARPETA_ARCHIVOS ?? "./datos/archivos");
export const TAMANO_MAXIMO = 25 * 1024 * 1024;

const TIPOS: Record<string, string> = {
  ".pdf": "application/pdf", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
  ".webp": "image/webp", ".svg": "image/svg+xml", ".gif": "image/gif", ".zip": "application/zip",
  ".txt": "text/plain; charset=utf-8", ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
};
export const tipoMime = (nombre: string) => TIPOS[path.extname(nombre).toLowerCase()] ?? "application/octet-stream";

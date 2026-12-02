/** Contraseñas con scrypt (incluido en Node, sin dependencias) y tokens de sesión. */
import { scrypt, randomBytes, timingSafeEqual, createHash } from "node:crypto";

const N = 16384, R = 8, P = 1, LONGITUD = 64;

function derivar(clave: string, sal: Buffer): Promise<Buffer> {
  return new Promise((ok, mal) => scrypt(clave.normalize("NFKC"), sal, LONGITUD, { N, r: R, p: P }, (e, k) => (e ? mal(e) : ok(k))));
}

export async function hashClave(clave: string): Promise<string> {
  const sal = randomBytes(16);
  const k = await derivar(clave, sal);
  return `scrypt$${N}$${R}$${P}$${sal.toString("base64")}$${k.toString("base64")}`;
}

export async function verificarClave(clave: string, guardado: string | null | undefined): Promise<boolean> {
  if (!guardado) return false;
  const [alg, n, r, p, sal, hash] = guardado.split("$");
  if (alg !== "scrypt" || Number(n) !== N || Number(r) !== R || Number(p) !== P || !sal || !hash) return false;
  const esperado = Buffer.from(hash, "base64");
  const k = await derivar(clave, Buffer.from(sal, "base64"));
  return k.length === esperado.length && timingSafeEqual(k, esperado);
}

/** Requisitos mínimos: 10 caracteres. Devuelve el motivo si no vale. */
export function problemaClave(clave: string): string | null {
  if (clave.length < 10) return "La contraseña debe tener al menos 10 caracteres.";
  if (clave.length > 200) return "La contraseña es demasiado larga.";
  return null;
}

export const nuevoToken = () => randomBytes(32).toString("base64url");
export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

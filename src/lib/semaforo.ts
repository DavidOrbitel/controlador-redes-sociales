import { diasEntre } from "./fechas";
import { ESTADOS, type EstadoPublicacion, type Semaforo, ORDEN_SEMAFORO } from "./dominio";

export type PublicacionParaSemaforo = { fecha: string; estado: EstadoPublicacion };

export type EstadoCuenta = {
  color: Semaforo;
  motivo: string;
  cubiertas: number;
  porcentaje: number;
  vencidas: number;
  pendientesAprobacion: number;
};

const idx = (e: EstadoPublicacion) => ESTADOS.indexOf(e);

export const estaVencida = (p: PublicacionParaSemaforo, hoy: string) =>
  p.estado !== "publicada" && diasEntre(hoy, p.fecha) < 0;

/**
 * Reglas (ver CLAUDE.md):
 * - Rojo: alguna publicación vencida, o menos del 50 % de la frecuencia cubierta en los próximos 7 días.
 * - Ámbar: cobertura 50–99 %, o alguna publicación en revisión del cliente para dentro de ≤ 48 h.
 * - Verde: el resto.
 * Una publicación "cubre" un hueco si está en los próximos 7 días y ha pasado de la fase de idea.
 */
export function calcularEstadoCuenta(
  frecuenciaSemanal: number,
  publicaciones: PublicacionParaSemaforo[],
  hoy: string,
): EstadoCuenta {
  const cubiertas = publicaciones.filter((p) => {
    const d = diasEntre(hoy, p.fecha);
    return d >= 0 && d < 7 && idx(p.estado) >= idx("redaccion");
  }).length;
  const vencidas = publicaciones.filter((p) => estaVencida(p, hoy)).length;
  const pendientesAprobacion = publicaciones.filter((p) => {
    const d = diasEntre(hoy, p.fecha);
    return p.estado === "revision_cliente" && d >= 0 && d <= 2;
  }).length;
  const porcentaje = frecuenciaSemanal > 0 ? Math.round((cubiertas / frecuenciaSemanal) * 100) : 100;

  let color: Semaforo = "verde";
  let motivo = "Al día";
  if (vencidas > 0) {
    color = "rojo";
    motivo = vencidas === 1 ? "1 publicación vencida" : `${vencidas} publicaciones vencidas`;
  } else if (porcentaje < 50) {
    color = "rojo";
    motivo = `Solo ${cubiertas} de ${frecuenciaSemanal} planificadas`;
  } else if (pendientesAprobacion > 0) {
    color = "ambar";
    motivo = "Pendiente de aprobación del cliente";
  } else if (porcentaje < 100) {
    color = "ambar";
    motivo = `${cubiertas} de ${frecuenciaSemanal} planificadas`;
  }
  return { color, motivo, cubiertas, porcentaje, vencidas, pendientesAprobacion };
}

export const peorSemaforo = (colores: Semaforo[]): Semaforo =>
  colores.reduce<Semaforo>((peor, c) => (ORDEN_SEMAFORO[c] < ORDEN_SEMAFORO[peor] ? c : peor), "verde");

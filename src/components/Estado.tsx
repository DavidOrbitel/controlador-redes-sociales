import { SEMAFORO_TXT, ESTADO_TXT, type Semaforo, type EstadoPublicacion } from "@/lib/dominio";
import { diasEntre } from "@/lib/fechas";

export function Semaforo({ color }: { color: Semaforo }) {
  return <span className={`st ${color}`}>{SEMAFORO_TXT[color]}</span>;
}

export function EstadoPublicacionChip({ estado, fecha, hoy }: { estado: EstadoPublicacion; fecha: string; hoy: string }) {
  const vencida = estado !== "publicada" && diasEntre(hoy, fecha) < 0;
  const clase = vencida ? "vencida" : estado === "publicada" ? "publicada" : estado === "programada" ? "programada" : estado === "revision_cliente" ? "revision" : "";
  return <span className={`ps ${clase}`}>{vencida ? `Vencida · ${ESTADO_TXT[estado]}` : ESTADO_TXT[estado]}</span>;
}

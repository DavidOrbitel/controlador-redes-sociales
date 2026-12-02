import type { PublicacionVista } from "@/lib/consultas";
import { ETAPAS } from "@/lib/dominio";
import { fechaCorta } from "@/lib/fechas";
import { EstadoPublicacionChip } from "./Estado";

export function TarjetaPublicacion({ p, cliente, hoy }: { p: PublicacionVista; cliente: { nombre: string; color: string }; hoy: string }) {
  return (
    <div className="post" style={{ borderLeftColor: cliente.color }}>
      <div className="top"><span className="net">{p.red}</span><EstadoPublicacionChip estado={p.estado} fecha={p.fecha} hoy={hoy} /></div>
      <p>{p.titulo}</p>
      <span className="who">{cliente.nombre} · {fechaCorta(p.fecha)} · {p.responsable ?? "sin asignar"} · {ETAPAS[p.etapa - 1]}</span>
    </div>
  );
}

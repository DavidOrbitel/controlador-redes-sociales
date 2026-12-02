import Link from "next/link";
import type { PublicacionVista } from "@/lib/consultas";
import { ETAPAS } from "@/lib/dominio";
import { fechaCorta } from "@/lib/fechas";
import { EstadoPublicacionChip } from "./Estado";

export function TarjetaPublicacion({ p, cliente, hoy, volver }: { p: PublicacionVista; cliente: { nombre: string; color: string }; hoy: string; volver: string }) {
  return (
    <Link className="post" href={`/publicaciones/${p.id}?volver=${encodeURIComponent(volver)}`} style={{ borderLeftColor: cliente.color }}>
      <div className="top"><span className="net">{p.red}</span><EstadoPublicacionChip estado={p.estado} fecha={p.fecha} hoy={hoy} /></div>
      <p>{p.titulo}</p>
      <span className="who">{cliente.nombre} · {fechaCorta(p.fecha)} · {p.responsable ?? "sin asignar"} · {ETAPAS[p.etapa - 1]}</span>
    </Link>
  );
}

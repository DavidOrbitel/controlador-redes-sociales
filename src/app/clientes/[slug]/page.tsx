import { notFound } from "next/navigation";
import { cargarPanel } from "@/lib/consultas";
import { iniciales, REDES } from "@/lib/dominio";
import { Semaforo } from "@/components/Estado";

export default async function FichaCliente({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { clientes } = await cargarPanel();
  const c = clientes.find((x) => x.slug === slug);
  if (!c) notFound();
  return (
    <>
      <div className="client-h">
        <span className="logo" style={{ background: c.color }}>{iniciales(c.nombre)}</span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="eyebrow">Ficha de cliente</div>
          <h1>{c.nombre}</h1>
          <div className="meta"><span>{c.sector}</span><span>Responsable: <b>{c.responsable}</b></span><span>{c.cuentas.map((a) => REDES[a.red]).join(" · ")}</span></div>
        </div>
        <Semaforo color={c.semaforo} />
      </div>
      <p>Siguiente paso: pestañas de identidad de marca, briefing, embudo, estrategia, calendario y métricas.</p>
    </>
  );
}

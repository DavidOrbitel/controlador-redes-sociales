import Link from "next/link";
import { cargarPublicaciones } from "@/lib/consultas";
import { ESTADOS, ESTADO_TXT, ETAPAS, REDES, iniciales } from "@/lib/dominio";
import { hoyISO, sumarDias, diasEntre, fechaCorta } from "@/lib/fechas";
import { EstadoPublicacionChip } from "@/components/Estado";
import { FiltroURL } from "@/components/Filtros";
import { avanzarEstado } from "../acciones";
import { requiereUsuario } from "@/lib/sesion";

export default async function Tareas({ searchParams }: { searchParams: Promise<{ persona?: string }> }) {
  const q = await searchParams;
  const yo = await requiereUsuario();
  const hoy = hoyISO();
  const { personas, clientes, publicaciones } = await cargarPublicaciones(sumarDias(hoy, -60), sumarDias(hoy, 6));
  const persona = q.persona ?? yo.nombre;
  const clientePorId = new Map(clientes.map((c) => [c.id, c]));
  const mias = publicaciones.filter((p) => p.responsable === persona && p.estado !== "publicada" && clientePorId.has(p.clienteId));
  const grupos: [string, typeof mias][] = [
    ["Vencidas", mias.filter((p) => diasEntre(hoy, p.fecha) < 0)],
    ["Hoy", mias.filter((p) => diasEntre(hoy, p.fecha) === 0)],
    ["Próximos 7 días", mias.filter((p) => diasEntre(hoy, p.fecha) > 0)],
  ];

  return (
    <>
      <div className="head">
        <div><div className="eyebrow">{fechaCorta(hoy)}</div><h1>Mis tareas</h1>
          <p>{mias.length} publicaciones a cargo de {persona === yo.nombre ? "ti" : persona} hasta dentro de 7 días</p></div>
        <div className="filters"><label htmlFor="filtro-persona" style={{ color: "var(--fg-2)" }}>Ver como</label>
          <FiltroURL nombre="persona" etiqueta="Elige persona" porDefecto={yo.nombre} opciones={personas.map((p) => [p.nombre, p.nombre])} /></div>
      </div>
      {grupos.map(([titulo, ps]) => (
        <section className="panel" key={titulo}>
          <div className="panel-h"><h2>{titulo}</h2><span className="eyebrow num">{ps.length}</span></div>
          {ps.length ? ps.map((p) => {
            const c = clientePorId.get(p.clienteId)!;
            const n = ESTADOS.indexOf(p.estado);
            return (
              <div className="task" key={p.id}>
                <span className="logo" style={{ background: c.color, width: 32, height: 32, fontSize: ".8rem" }}>{iniciales(c.nombre)}</span>
                <div className="t">
                  <b><Link href={`/publicaciones/${p.id}?volver=${encodeURIComponent(`/tareas?persona=${persona}`)}`} style={{ color: "inherit" }}>{p.titulo}</Link></b>
                  <small>{c.nombre} · {REDES[p.red]} · {fechaCorta(p.fecha)} · {ETAPAS[p.etapa - 1]}</small>
                  <div style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 4 }}>
                    <span className="steps" aria-hidden="true">{ESTADOS.map((e, i) => <i key={e} className={i <= n ? "on" : ""} />)}</span>
                    <EstadoPublicacionChip estado={p.estado} fecha={p.fecha} hoy={hoy} />
                  </div>
                </div>
                <form action={avanzarEstado.bind(null, p.id)}>
                  <button className="btn primary" type="submit">Pasar a {ESTADO_TXT[ESTADOS[n + 1]]}</button>
                </form>
              </div>
            );
          }) : <p className="empty">Nada pendiente.</p>}
        </section>
      ))}
    </>
  );
}

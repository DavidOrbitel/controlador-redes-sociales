import { Fragment } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cargarFicha } from "@/lib/consultas";
import { ETAPAS, ESTADO_TXT, REDES, iniciales, type Red } from "@/lib/dominio";
import { diasEntre, fechaCorta } from "@/lib/fechas";
import { Semaforo, EstadoPublicacionChip } from "@/components/Estado";
import { Sparkline } from "@/components/Sparkline";

type Ficha = NonNullable<Awaited<ReturnType<typeof cargarFicha>>>;

const PESTANAS = [
  ["resumen", "Resumen"], ["marca", "Identidad de marca"], ["briefing", "Briefing"], ["embudo", "Embudo"],
  ["estrategia", "Estrategia"], ["calendario", "Calendario"], ["metricas", "Métricas"],
] as const;
type Pestana = (typeof PESTANAS)[number][0];

const fmt = (n: number) => n.toLocaleString("es-ES");

export default async function FichaCliente({ params, searchParams }: {
  params: Promise<{ slug: string }>; searchParams: Promise<{ tab?: string }>;
}) {
  const { slug } = await params;
  const { tab } = await searchParams;
  const f = await cargarFicha(slug);
  if (!f) notFound();
  const activa: Pestana = PESTANAS.some(([k]) => k === tab) ? (tab as Pestana) : "resumen";
  const c = f.cliente;
  const contenido = { resumen: Resumen, marca: Marca, briefing: Briefing, embudo: Embudo, estrategia: Estrategia, calendario: Calendario, metricas: Metricas }[activa];

  return (
    <>
      <div className="client-h">
        <span className="logo" style={{ background: c.color }}>{iniciales(c.nombre)}</span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="eyebrow">Ficha de cliente</div>
          <h1>{c.nombre}</h1>
          <div className="meta">
            <span>{c.sector}</span><span>Responsable: <b>{c.responsable ?? "sin asignar"}</b></span>
            <span>{c.cuentas.map((a) => REDES[a.red]).join(" · ")}</span>
          </div>
        </div>
        <div className="acciones-cab">
          <Semaforo color={c.semaforo} />
          <Link className="btn" href={`/clientes/${slug}/editar`}>Editar ficha</Link>
          <Link className="btn primary" href={`/publicaciones/nueva?cliente=${slug}&volver=${encodeURIComponent(`/clientes/${slug}?tab=calendario`)}`}>+ Publicación</Link>
        </div>
      </div>
      <nav className="tabs" aria-label="Secciones del cliente">
        {PESTANAS.map(([k, t]) => (
          <Link key={k} href={`/clientes/${slug}${k === "resumen" ? "" : `?tab=${k}`}`} aria-current={k === activa ? "page" : undefined}>{t}</Link>
        ))}
      </nav>
      {contenido(f)}
    </>
  );
}

function Objetivos({ f }: { f: Ficha }) {
  if (!f.objetivos.length) return <p className="empty">Sin objetivos definidos.</p>;
  return <>{f.objetivos.map((o) => {
    const p = Math.min(100, Math.round((o.valorActual / o.meta) * 100));
    return (
      <div className="goal" key={o.id}>
        <div className="row"><span>{o.nombre}</span><b className="num">{fmt(o.valorActual)} / {fmt(o.meta)}{o.unidad === "%" ? " %" : ""}</b></div>
        <div className="bar" role="img" aria-label={`${p}% del objetivo`}><i style={{ width: `${p}%` }} /></div>
      </div>
    );
  })}</>;
}

function Pilares({ f }: { f: Ficha }) {
  return <div className="pillars">{(f.estrategia?.pilares ?? []).map((p) => <span className="pill" key={p}>{p}</span>)}</div>;
}

function Resumen(f: Ficha) {
  return (
    <>
      <div className="tw panel" style={{ padding: "4px 8px" }}>
        <table>
          <thead><tr><th>Red</th><th>Estado</th><th>Próximos 7 días</th><th>Siguiente publicación</th><th>Seguidores</th></tr></thead>
          <tbody>
            {f.cliente.cuentas.map((a) => {
              const sig = f.publicaciones.find((p) => p.cuentaId === a.id && diasEntre(f.hoy, p.fecha) >= 0 && p.estado !== "publicada");
              const m = f.metricas.get(a.id) ?? [];
              return (
                <tr key={a.id}>
                  <td><span className="net">{a.red}</span> {a.usuario}</td>
                  <td><Semaforo color={a.estado.color} /><br /><small style={{ color: "var(--fg-3)" }}>{a.estado.motivo}</small></td>
                  <td className="num">{a.estado.cubiertas} de {a.frecuenciaSemanal}</td>
                  <td>{sig ? <>{sig.titulo}<br /><small style={{ color: "var(--fg-3)" }}>{fechaCorta(sig.fecha)} · {ESTADO_TXT[sig.estado]}</small></> : "—"}</td>
                  <td className="num">{m.length ? fmt(m[m.length - 1].seguidores) : "—"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="grid3">
        <section className="panel"><h2>Objetivos {f.estrategia?.periodo}</h2><Objetivos f={f} /></section>
        <section className="panel"><h2>Tono de voz</h2><p style={{ margin: 0 }}>{f.marca?.tonoVoz || "—"}</p><Pilares f={f} /></section>
        <section className="panel"><h2>Aprobaciones</h2><p style={{ margin: 0 }}>{f.briefing?.contactoAprobacion || "—"}</p><p style={{ margin: 0, color: "var(--fg-2)" }}>{f.briefing?.restricciones}</p></section>
      </div>
    </>
  );
}

function Marca(f: Ficha) {
  const m = f.marca;
  if (!m) return <p className="empty">Falta la identidad de marca. <Link href={`/clientes/${f.cliente.slug}/editar`}>Complétala</Link>.</p>;
  return (
    <>
      <div className="grid3">
        <section className="panel"><h2>Colores</h2>
          <div className="swatches">{m.colores.map((c) => (
            <div className="sw" key={c.hex + c.nombre}><i style={{ background: c.hex }} /><b style={{ color: "var(--fg)" }}>{c.nombre}</b><span className="num">{c.hex}</span></div>
          ))}</div>
        </section>
        <section className="panel"><h2>Tipografías</h2>
          {m.tipografias.map((t) => <p key={t} style={{ margin: 0, fontSize: "1.05rem" }}>{t}</p>)}
          <h2>Tono de voz</h2><p style={{ margin: 0 }}>{m.tonoVoz}</p>
        </section>
        <section className="panel"><h2>Archivos</h2>
          {f.archivos.length ? f.archivos.map((a) => (
            <div className="file" key={a.id}><span className="ext">{a.nombre.split(".").pop()?.toUpperCase()}</span><span>{a.url ? <a href={a.url}>{a.nombre}</a> : a.nombre}</span></div>
          )) : <p className="empty">Sin archivos.</p>}
        </section>
      </div>
      <section className="panel">
        <div className="yesno">
          <div><h2 style={{ color: "var(--good-ink)" }}>✓ Sí hacemos</h2><ul>{m.siHacemos.map((x) => <li key={x}>{x}</li>)}</ul></div>
          <div><h2 style={{ color: "var(--crit-ink)" }}>✕ No hacemos</h2><ul>{m.noHacemos.map((x) => <li key={x}>{x}</li>)}</ul></div>
        </div>
      </section>
    </>
  );
}

function Briefing(f: Ficha) {
  const b = f.briefing;
  if (!b) return <p className="empty">Falta el briefing. <Link href={`/clientes/${f.cliente.slug}/editar`}>Complétalo</Link>.</p>;
  const filas: [string, string][] = [
    ["Sector", f.cliente.sector], ["Público objetivo", b.publicoObjetivo], ["Propuesta de valor", b.propuestaValor],
    ["Competencia", b.competencia], ["Objetivos del cliente", b.objetivos], ["Restricciones", b.restricciones],
    ["Contacto y aprobación", b.contactoAprobacion],
  ];
  return <section className="panel"><dl className="dl">{filas.map(([k, v]) => <Fragment key={k}><dt>{k}</dt><dd>{v || "—"}</dd></Fragment>)}</dl></section>;
}

function Embudo(f: Ficha) {
  const mix = f.cliente.mixEmbudo;
  return (
    <>
      <p style={{ margin: 0, color: "var(--fg-2)" }}>Reparto real de publicaciones de los últimos 30 días frente al reparto objetivo de cada etapa.</p>
      <div className="funnel">
        {f.embudo.map((e, i) => {
          const d = mix[e.etapa - 1] - e.repartoObjetivo;
          return (
            <div className="stage" key={e.id} style={{ borderLeftColor: `var(--f${e.etapa})`, width: `${100 - i * 6}%` }}>
              <div><div className="eyebrow">Etapa {e.etapa}</div><h3>{ETAPAS[e.etapa - 1]}</h3><div className="small">{e.objetivo}</div></div>
              <div className="small">
                <b style={{ color: "var(--fg)" }}>KPI:</b> {e.kpi}<br />
                <b style={{ color: "var(--fg)" }}>Redes:</b> {e.redes.map((r) => REDES[r as Red] ?? r).join(", ")}<br />
                <b style={{ color: "var(--fg)" }}>Contenido:</b> {e.tiposContenido}
              </div>
              <div className="share">
                <b className="num">{mix[e.etapa - 1]}%</b><div className="small num">objetivo {e.repartoObjetivo}%</div>
                {Math.abs(d) >= 10 && <span className={`st ${d > 0 ? "ambar" : "rojo"}`} style={{ marginTop: 4 }}>{d > 0 ? "Exceso" : "Falta"} {Math.abs(d)} pts</span>}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

function Estrategia(f: Ficha) {
  return (
    <div className="grid3">
      <section className="panel"><h2>Objetivos {f.estrategia?.periodo}</h2><Objetivos f={f} /></section>
      <section className="panel"><h2>Pilares de contenido</h2><Pilares f={f} />
        <h2>Frecuencia por red</h2>
        {f.cliente.cuentas.map((a) => (
          <div key={a.id} className="goal row" style={{ display: "flex", justifyContent: "space-between" }}>
            <span><span className="net">{a.red}</span> {REDES[a.red]}</span><b className="num">{a.frecuenciaSemanal} / semana</b>
          </div>
        ))}
      </section>
      <section className="panel"><h2>Objetivos del cliente</h2><p style={{ margin: 0 }}>{f.briefing?.objetivos}</p>
        <h2>Propuesta de valor</h2><p style={{ margin: 0 }}>{f.briefing?.propuestaValor}</p></section>
    </div>
  );
}

function Calendario(f: Ficha) {
  const ps = f.publicaciones.filter((p) => diasEntre(f.hoy, p.fecha) >= -3);
  return (
    <div className="tw panel" style={{ padding: "4px 8px" }}>
      <table>
        <thead><tr><th>Fecha</th><th>Red</th><th>Publicación</th><th>Etapa</th><th>Estado</th><th>Responsable</th></tr></thead>
        <tbody>{ps.map((p) => (
          <tr key={p.id}>
            <td className="num" style={{ whiteSpace: "nowrap" }}>{fechaCorta(p.fecha)}</td><td><span className="net">{p.red}</span></td>
            <td><Link href={`/publicaciones/${p.id}?volver=${encodeURIComponent(`/clientes/${f.cliente.slug}?tab=calendario`)}`}>{p.titulo}</Link></td><td>{ETAPAS[p.etapa - 1]}</td>
            <td><EstadoPublicacionChip estado={p.estado} fecha={p.fecha} hoy={f.hoy} /></td><td>{p.responsable ?? "—"}</td>
          </tr>
        ))}</tbody>
      </table>
    </div>
  );
}

function Metricas(f: Ficha) {
  return (
    <>
      <div className="grid3">
        {f.cliente.cuentas.map((a) => {
          const m = f.metricas.get(a.id) ?? [];
          const ult = m[m.length - 1];
          const hace4 = m[Math.max(0, m.length - 5)];
          const d = ult && hace4 ? ult.seguidores - hace4.seguidores : 0;
          const publicadas = f.publicaciones.filter((p) => p.cuentaId === a.id && p.estado === "publicada" && diasEntre(p.fecha, f.hoy) <= 30).length;
          return (
            <section className="panel metric" key={a.id}>
              <div className="panel-h"><h2>{REDES[a.red]}</h2><span className="net">{a.red}</span></div>
              {ult ? (
                <>
                  <div><div className="eyebrow">Seguidores</div><span className="big num">{fmt(ult.seguidores)}</span>{" "}
                    <span className={`delta ${d >= 0 ? "up" : "down"} num`}>{d >= 0 ? "▲ +" : "▼ "}{fmt(d)} en 4 semanas</span></div>
                  <Sparkline etiqueta={`Seguidores en ${REDES[a.red]}`} serie={m.map((x) => ({ fecha: x.fecha, valor: x.seguidores }))} />
                  <div className="mrow">
                    <span>Alcance<b className="num">{ult.alcance != null ? fmt(ult.alcance) : "—"}</b></span>
                    <span>Engagement<b className="num">{ult.engagement != null ? `${String(ult.engagement).replace(".", ",")}%` : "—"}</b></span>
                    <span>Publicado 30 días<b className="num">{publicadas}</b></span>
                  </div>
                </>
              ) : <p className="empty">Sin métricas todavía.</p>}
            </section>
          );
        })}
      </div>
      <p style={{ margin: 0, color: "var(--fg-3)", fontSize: ".8rem" }}>Seguidores por semana, últimas 12 semanas. Con la conexión a Meta se actualizarán solas.</p>
    </>
  );
}

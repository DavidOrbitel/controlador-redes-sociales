import Link from "next/link";
import { cargarPanel, type ClienteVista, type PublicacionVista } from "@/lib/consultas";
import { ETAPAS, REDES, ORDEN_SEMAFORO, iniciales } from "@/lib/dominio";
import { diasEntre, fechaCorta, semanaISO } from "@/lib/fechas";
import { Semaforo, EstadoPublicacionChip } from "@/components/Estado";

export default async function PanelGeneral() {
  const { hoy, clientes, publicaciones } = await cargarPanel();
  const cuentas = clientes.flatMap((c) => c.cuentas.map((a) => ({ cliente: c, cuenta: a })));
  const n = (k: string) => cuentas.filter((x) => x.cuenta.estado.color === k).length;
  const enSemana = (p: PublicacionVista) => { const d = diasEntre(hoy, p.fecha); return d >= 0 && d < 7; };
  const porCerrar = publicaciones.filter((p) => enSemana(p) && !["programada", "publicada"].includes(p.estado)).length;
  const aprobacion = publicaciones.filter((p) => p.estado === "revision_cliente" && diasEntre(hoy, p.fecha) >= 0).length;
  const vencidas = publicaciones.filter((p) => p.estado !== "publicada" && diasEntre(hoy, p.fecha) < 0).length;
  const avisos = cuentas.filter((x) => x.cuenta.estado.color !== "verde")
    .sort((a, b) => ORDEN_SEMAFORO[a.cuenta.estado.color] - ORDEN_SEMAFORO[b.cuenta.estado.color]);
  const proximas = publicaciones.filter((p) => { const d = diasEntre(hoy, p.fecha); return d >= 0 && d <= 1 && p.estado !== "publicada"; });
  const clientePorId = new Map(clientes.map((c) => [c.id, c]));
  const ordenados = [...clientes].sort((a, b) => ORDEN_SEMAFORO[a.semaforo] - ORDEN_SEMAFORO[b.semaforo]);

  if (!clientes.length) return <p className="vacio">Todavía no hay clientes. Carga los datos de ejemplo con <code>npm run db:seed</code>.</p>;

  return (
    <>
      <div className="head">
        <div>
          <div className="eyebrow">{fechaCorta(hoy)} · semana {semanaISO(hoy)}</div>
          <h1>Panel general</h1>
          <p>{clientes.length} clientes · {cuentas.length} cuentas activas</p>
        </div>
        <div className="legend"><Semaforo color="verde" /><Semaforo color="ambar" /><Semaforo color="rojo" /></div>
      </div>

      <section className="kpis" aria-label="Resumen">
        <Kpi clase="crit" valor={n("rojo")} texto="cuentas requieren acción" />
        <Kpi clase="warn" valor={n("ambar")} texto="cuentas en atención" />
        <Kpi clase="good" valor={n("verde")} texto="cuentas al día" />
        <Kpi valor={porCerrar} texto="publicaciones por cerrar esta semana" />
        <Kpi valor={aprobacion} texto="esperando aprobación del cliente" />
        <Kpi clase={vencidas ? "crit" : ""} valor={vencidas} texto="vencidas sin publicar" />
      </section>

      <div className="two">
        <section className="cards" aria-label="Clientes">{ordenados.map((c) => <TarjetaCliente key={c.id} c={c} />)}</section>
        <div style={{ display: "flex", flexDirection: "column", gap: 20, minWidth: 0 }}>
          <section className="panel">
            <div className="panel-h"><h2>Qué falta</h2><span className="eyebrow num">{avisos.length} avisos</span></div>
            <ul className="alerts">
              {avisos.length ? avisos.map(({ cliente, cuenta }) => (
                <li key={cuenta.id}>
                  <span className={`bar ${cuenta.estado.color}`} />
                  <Link href={`/clientes/${cliente.slug}`}>
                    <b>{cliente.nombre} · {REDES[cuenta.red]}</b> {cuenta.estado.motivo}
                    <small>Responsable: {cliente.responsable ?? "sin asignar"} · objetivo {cuenta.frecuenciaSemanal}/semana</small>
                  </Link>
                </li>
              )) : <li className="empty">Todo al día.</li>}
            </ul>
          </section>
          <section className="panel">
            <div className="panel-h"><h2>Hoy y mañana</h2><span className="eyebrow num">{proximas.length}</span></div>
            {proximas.slice(0, 6).map((p) => <TarjetaPublicacion key={p.id} p={p} c={clientePorId.get(p.clienteId)!} hoy={hoy} />)}
            {!proximas.length && <p className="empty">Nada programado.</p>}
            {proximas.length > 6 && <Link className="btn" style={{ textAlign: "center", textDecoration: "none" }} href="/calendario">Ver las {proximas.length} en el calendario</Link>}
          </section>
        </div>
      </div>

      <div className="legend" aria-label="Etapas del embudo">
        <b style={{ color: "var(--fg)" }}>Mix del embudo (30 días):</b>
        {ETAPAS.map((e, i) => <span key={e}><i className={`f${i + 1}`} />{e}</span>)}
      </div>
    </>
  );
}

function Kpi({ valor, texto, clase = "" }: { valor: number; texto: string; clase?: string }) {
  return <div className={`kpi ${clase}`}><span className="v num">{valor}</span><span className="l">{texto}</span></div>;
}

function TarjetaCliente({ c }: { c: ClienteVista }) {
  return (
    <Link className="card" href={`/clientes/${c.slug}`}>
      <div className="card-h">
        <span className="logo" style={{ background: c.color }}>{iniciales(c.nombre)}</span>
        <div className="t"><b>{c.nombre}</b><small>{c.sector.split(" · ")[0]} · {c.responsable}</small></div>
        <Semaforo color={c.semaforo} />
      </div>
      <div className="nets">
        {c.cuentas.map((a) => (
          <div key={a.id} className="net-row" title={`${REDES[a.red]}: ${a.estado.motivo}`}>
            <span className="net">{a.red}</span>
            <span className="cov" aria-hidden="true"><i className={a.estado.color} style={{ width: `${Math.min(100, a.estado.porcentaje)}%` }} /></span>
            <span className="cov-n num">{a.estado.cubiertas}/{a.frecuenciaSemanal} sem</span>
            <span className={`dot ${a.estado.color}`} />
          </div>
        ))}
      </div>
      <div className="card-f">
        <span>Embudo</span>
        <span className="mix" title={ETAPAS.map((t, i) => `${t} ${c.mixEmbudo[i]}%`).join(" · ")}>
          {c.mixEmbudo.map((m, i) => m > 0 && <i key={i} className={`f${i + 1}`} style={{ width: `${m}%` }} />)}
        </span>
      </div>
    </Link>
  );
}

function TarjetaPublicacion({ p, c, hoy }: { p: PublicacionVista; c: ClienteVista; hoy: string }) {
  return (
    <div className="post" style={{ borderLeftColor: c.color }}>
      <div className="top"><span className="net">{p.red}</span><EstadoPublicacionChip estado={p.estado} fecha={p.fecha} hoy={hoy} /></div>
      <p>{p.titulo}</p>
      <span className="who">{c.nombre} · {fechaCorta(p.fecha)} · {p.responsable} · {ETAPAS[p.etapa - 1]}</span>
    </div>
  );
}

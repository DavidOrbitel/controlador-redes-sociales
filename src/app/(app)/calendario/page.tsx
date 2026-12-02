import Link from "next/link";
import { cargarPublicaciones } from "@/lib/consultas";
import { REDES } from "@/lib/dominio";
import { hoyISO, sumarDias, diasEntre, fechaCorta, semanaISO } from "@/lib/fechas";
import { TarjetaPublicacion } from "@/components/Publicacion";
import { FiltroURL } from "@/components/Filtros";

const DIAS = ["lun", "mar", "mié", "jue", "vie", "sáb", "dom"];

export default async function Calendario({ searchParams }: {
  searchParams: Promise<{ semana?: string; cliente?: string; red?: string; persona?: string }>;
}) {
  const q = await searchParams;
  const hoy = hoyISO();
  const desplazamiento = Number.parseInt(q.semana ?? "0", 10) || 0;
  const diaSemana = (new Date(hoy + "T12:00:00Z").getUTCDay() + 6) % 7;
  const lunes = sumarDias(hoy, -diaSemana + desplazamiento * 7);
  const dias = Array.from({ length: 7 }, (_, i) => sumarDias(lunes, i));
  const { personas, clientes, publicaciones } = await cargarPublicaciones(dias[0], dias[6]);
  const clientePorId = new Map(clientes.map((c) => [c.id, c]));
  const filtradas = publicaciones.filter((p) =>
    clientePorId.has(p.clienteId) &&
    (!q.cliente || clientePorId.get(p.clienteId)?.slug === q.cliente) &&
    (!q.red || p.red === q.red) &&
    (!q.persona || p.responsable === q.persona));

  const enlaceSemana = (n: number) => {
    const u = new URLSearchParams(Object.entries(q).filter(([, v]) => v) as [string, string][]);
    if (n) u.set("semana", String(n)); else u.delete("semana");
    return `/calendario?${u.toString()}`;
  };

  return (
    <>
      <div className="head">
        <div>
          <div className="eyebrow">Semana {semanaISO(lunes)}</div>
          <h1>Calendario</h1>
          <p>{fechaCorta(dias[0])} – {fechaCorta(dias[6])} · {filtradas.length} publicaciones</p>
        </div>
        <div className="filters">
          <Link className="btn" href={enlaceSemana(desplazamiento - 1)} aria-label="Semana anterior">←</Link>
          <Link className="btn" href={enlaceSemana(0)}>Hoy</Link>
          <Link className="btn" href={enlaceSemana(desplazamiento + 1)} aria-label="Semana siguiente">→</Link>
          <Link className="btn primary" href={`/publicaciones/nueva?${new URLSearchParams({ ...(q.cliente ? { cliente: q.cliente } : {}), fecha: diasEntre(hoy, lunes) > 0 ? lunes : hoy, volver: enlaceSemana(desplazamiento) })}`}>+ Nueva publicación</Link>
        </div>
      </div>
      <div className="filters">
        <FiltroURL nombre="cliente" etiqueta="Todos los clientes" opciones={clientes.map((c) => [c.slug, c.nombre])} />
        <FiltroURL nombre="red" etiqueta="Todas las redes" opciones={Object.entries(REDES)} />
        <FiltroURL nombre="persona" etiqueta="Todo el equipo" opciones={personas.map((p) => [p.nombre, p.nombre])} />
      </div>
      <div className="week">
        {dias.map((d, i) => {
          const ps = filtradas.filter((p) => p.fecha === d);
          return (
            <section key={d} className={`day ${diasEntre(hoy, d) === 0 ? "today" : ""}`}>
              <div className="day-h"><small>{DIAS[i]}</small><b className="num">{Number(d.slice(8))}</b></div>
              <div className="day-b">
                {ps.length ? ps.map((p) => <TarjetaPublicacion key={p.id} p={p} cliente={clientePorId.get(p.clienteId)!} hoy={hoy} volver={enlaceSemana(desplazamiento)} />)
                  : <span className="empty">Sin publicaciones</span>}
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}

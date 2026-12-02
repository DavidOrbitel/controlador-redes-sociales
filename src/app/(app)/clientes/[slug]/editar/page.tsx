import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { requiereUsuario } from "@/lib/sesion";
import { ETAPAS, REDES } from "@/lib/dominio";
import { Formulario, FilasRepetibles, BotonConfirmar } from "@/components/Formulario";
import { CamposBasicos } from "@/components/CamposCliente";
import {
  guardarCliente, crearCuenta, actualizarCuenta, desactivarCuenta, subirArchivo, borrarArchivo, archivarCliente,
} from "../../acciones";

export default async function EditarCliente({ params, searchParams }: {
  params: Promise<{ slug: string }>; searchParams: Promise<{ creado?: string; guardado?: string }>;
}) {
  const { slug } = await params;
  const q = await searchParams;
  const yo = await requiereUsuario();
  const [c] = await db.select().from(s.clientes).where(and(eq(s.clientes.slug, slug), eq(s.clientes.activo, true)));
  if (!c) notFound();
  const [personas, [marca], [briefing], embudo, [estrategia], cuentas, archivos] = await Promise.all([
    db.select().from(s.personas).orderBy(asc(s.personas.nombre)),
    db.select().from(s.identidadesMarca).where(eq(s.identidadesMarca.clienteId, c.id)),
    db.select().from(s.briefings).where(eq(s.briefings.clienteId, c.id)),
    db.select().from(s.etapasEmbudo).where(eq(s.etapasEmbudo.clienteId, c.id)),
    db.select().from(s.estrategias).where(and(eq(s.estrategias.clienteId, c.id), eq(s.estrategias.activa, true))),
    db.select().from(s.cuentas).where(and(eq(s.cuentas.clienteId, c.id), eq(s.cuentas.activa, true))).orderBy(asc(s.cuentas.id)),
    db.select().from(s.archivos).where(eq(s.archivos.clienteId, c.id)).orderBy(asc(s.archivos.id)),
  ]);
  const objetivos = estrategia
    ? await db.select().from(s.objetivos).where(eq(s.objetivos.estrategiaId, estrategia.id)).orderBy(asc(s.objetivos.id)) : [];
  const etapa = (n: number) => embudo.find((e) => e.etapa === n);
  const aviso = q.creado ? "Cliente creado. Completa ahora su ficha." : q.guardado ? "Cambios guardados." : undefined;
  const area = (name: string, etiqueta: string, valor: string | undefined, ayuda?: string) => (
    <label className="campo"><span>{etiqueta}</span><textarea name={name} defaultValue={valor ?? ""} />{ayuda && <small>{ayuda}</small>}</label>
  );

  return (
    <>
      <div className="head">
        <div><div className="eyebrow">Editar ficha</div><h1>{c.nombre}</h1></div>
        <div className="acciones-cab"><Link className="btn" href={`/clientes/${c.slug}`}>Ver ficha</Link></div>
      </div>

      <Formulario accion={guardarCliente.bind(null, c.id)} boton="Guardar ficha" aviso={aviso}>
        <CamposBasicos personas={personas} valores={c} />

        <fieldset>
          <legend>Identidad de marca</legend>
          <div className="campo ancho"><span>Colores</span>
            <FilasRepetibles textoAnadir="Añadir color" columnas={[{ nombre: "colorNombre", etiqueta: "Nombre" }, { nombre: "colorHex", etiqueta: "Color", tipo: "color" }]}
              filas={(marca?.colores ?? []).map((x) => ({ colorNombre: x.nombre, colorHex: x.hex }))} />
          </div>
          {area("tipografias", "Tipografías", marca?.tipografias.join("\n"), "Una por línea, p. ej. «Recoleta (titulares)».")}
          {area("tonoVoz", "Tono de voz", marca?.tonoVoz)}
          {area("siHacemos", "Sí hacemos", marca?.siHacemos.join("\n"), "Una idea por línea.")}
          {area("noHacemos", "No hacemos", marca?.noHacemos.join("\n"), "Una idea por línea.")}
        </fieldset>

        <fieldset>
          <legend>Briefing</legend>
          {area("publicoObjetivo", "Público objetivo", briefing?.publicoObjetivo)}
          {area("propuestaValor", "Propuesta de valor", briefing?.propuestaValor)}
          {area("competencia", "Competencia", briefing?.competencia)}
          {area("objetivosCliente", "Objetivos del cliente", briefing?.objetivos)}
          {area("restricciones", "Restricciones", briefing?.restricciones)}
          {area("contactoAprobacion", "Contacto y aprobación", briefing?.contactoAprobacion, "Quién aprueba y en cuánto tiempo.")}
          <label className="campo"><span>Email del contacto</span><input type="email" name="emailContacto" defaultValue={briefing?.emailContacto ?? ""} /><small>Para enviarle los informes.</small></label>
        </fieldset>

        <fieldset>
          <legend>Embudo</legend>
          {[1, 2, 3, 4].map((n) => {
            const e = etapa(n);
            return (
              <div className="etapa-form" key={n} style={{ borderLeftColor: `var(--f${n})` }}>
                <h3>{n}. {ETAPAS[n - 1]}</h3>
                <label className="campo"><span>Objetivo</span><input name={`etapa${n}.objetivo`} defaultValue={e?.objetivo} /></label>
                <label className="campo"><span>KPI</span><input name={`etapa${n}.kpi`} defaultValue={e?.kpi} /></label>
                <label className="campo"><span>Tipo de contenido</span><input name={`etapa${n}.contenido`} defaultValue={e?.tiposContenido} /></label>
                <label className="campo"><span>Reparto objetivo (%)</span><input type="number" min={0} max={100} name={`etapa${n}.reparto`} defaultValue={e?.repartoObjetivo ?? 25} /></label>
                <div className="campo"><span>Redes</span><div className="checks">
                  {Object.entries(REDES).map(([k, v]) => (
                    <label key={k}><input type="checkbox" name={`etapa${n}.redes`} value={k} defaultChecked={e?.redes.includes(k)} />{v}</label>
                  ))}
                </div></div>
              </div>
            );
          })}
          <p className="ancho" style={{ margin: 0, color: "var(--fg-3)", fontSize: ".8rem" }}>El reparto de las cuatro etapas tiene que sumar 100 %.</p>
        </fieldset>

        <fieldset>
          <legend>Estrategia</legend>
          <label className="campo"><span>Periodo</span><input name="periodo" defaultValue={estrategia?.periodo ?? ""} placeholder="Ej.: T1 2027" /></label>
          {area("pilares", "Pilares de contenido", estrategia?.pilares.join("\n"), "Uno por línea.")}
          <div className="campo ancho"><span>Objetivos del periodo</span>
            <FilasRepetibles textoAnadir="Añadir objetivo"
              columnas={[{ nombre: "objNombre", etiqueta: "Objetivo", ancho: "2fr" }, { nombre: "objActual", etiqueta: "Valor actual" }, { nombre: "objMeta", etiqueta: "Meta" }, { nombre: "objUnidad", etiqueta: "Unidad" }]}
              filas={objetivos.map((o) => ({ objNombre: o.nombre, objActual: String(o.valorActual).replace(".", ","), objMeta: String(o.meta).replace(".", ","), objUnidad: o.unidad }))} />
          </div>
        </fieldset>
      </Formulario>

      <section className="panel">
        <h2>Redes sociales</h2>
        {cuentas.map((a) => (
          <Formulario key={a.id} accion={actualizarCuenta.bind(null, a.id, c.slug)} className="cuenta-form" boton="Guardar">
            <input type="hidden" name="red" value={a.red} />
            <div className="campo"><span>Red</span><b>{REDES[a.red as keyof typeof REDES]}</b></div>
            <label className="campo"><span>Usuario o página</span><input name="usuario" required defaultValue={a.usuario} /></label>
            <label className="campo"><span>Posts por semana</span><input type="number" name="frecuenciaSemanal" min={0} max={30} defaultValue={a.frecuenciaSemanal} /></label>
          </Formulario>
        ))}
        {cuentas.length > 0 && (
          <div className="acciones-cab">
            {cuentas.map((a) => <BotonConfirmar key={a.id} accion={desactivarCuenta.bind(null, a.id)} texto={`Quitar ${REDES[a.red as keyof typeof REDES]}`}
              pregunta="Deja de aparecer en el panel; se conserva su historial." />)}
          </div>
        )}
        <h3>Añadir red</h3>
        <Formulario accion={crearCuenta.bind(null, c.id, c.slug)} className="cuenta-form" boton="Añadir red" limpiar>
          <label className="campo"><span>Red</span><select name="red" required defaultValue="">
            <option value="" disabled>Elige</option>
            {Object.entries(REDES).filter(([k]) => !cuentas.some((a) => a.red === k)).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select></label>
          <label className="campo"><span>Usuario o página</span><input name="usuario" required placeholder="@usuario" /></label>
          <label className="campo"><span>Posts por semana</span><input type="number" name="frecuenciaSemanal" min={0} max={30} defaultValue={3} /></label>
        </Formulario>
      </section>

      <section className="panel">
        <h2>Archivos</h2>
        {archivos.map((a) => (
          <div className="file" key={a.id}>
            <span className="ext">{a.nombre.split(".").pop()?.toUpperCase()}</span>
            <span style={{ flex: 1, minWidth: 0, overflowWrap: "anywhere" }}>{a.url ? <a href={a.url} target="_blank" rel="noopener">{a.nombre}</a> : a.nombre}</span>
            <BotonConfirmar accion={borrarArchivo.bind(null, a.id)} texto="Borrar" pregunta="¿Borrar el archivo?" />
          </div>
        ))}
        <Formulario accion={subirArchivo.bind(null, c.id)} className="cuenta-form" boton="Subir archivo" limpiar>
          <label className="campo" style={{ gridColumn: "span 2" }}><span>Archivo (máx. 25 MB)</span><input type="file" name="archivo" required /></label>
          <label className="campo"><span>Tipo</span><select name="categoria" defaultValue="marca">
            <option value="marca">Marca</option><option value="briefing">Briefing</option><option value="otro">Otro</option>
          </select></label>
        </Formulario>
      </section>

      {yo.rol === "admin" && (
        <section className="panel">
          <h2>Archivar cliente</h2>
          <p style={{ margin: 0, color: "var(--fg-2)" }}>Desaparece del panel y del calendario. Sus datos se conservan.</p>
          <div><BotonConfirmar accion={archivarCliente.bind(null, c.id)} texto="Archivar" pregunta={`¿Archivar ${c.nombre}?`} /></div>
        </section>
      )}
    </>
  );
}

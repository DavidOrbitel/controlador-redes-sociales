"use client";
import { useActionState, useEffect, useRef, useState, startTransition } from "react";
import type { EstadoFormulario } from "@/lib/formularios";

type Accion = (estado: EstadoFormulario, fd: FormData) => Promise<EstadoFormulario>;

/**
 * Formulario con mensaje de error/éxito y botón que se desactiva mientras guarda.
 * Se envía con startTransition para que React no vacíe los campos si hay un error.
 * Con `limpiar`, el formulario se vacía después de guardar bien (p. ej. «Añadir red»).
 */
export function Formulario({ accion, children, boton = "Guardar", className = "form", aviso, limpiar }: {
  accion: Accion; children: React.ReactNode; boton?: string; className?: string; aviso?: string; limpiar?: boolean;
}) {
  const [estado, enviar, pendiente] = useActionState(accion, aviso ? { ok: aviso } : {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => { if (limpiar && estado.ok) ref.current?.reset(); }, [estado, limpiar]);
  return (
    <form ref={ref} className={className} onSubmit={(e) => {
      e.preventDefault();
      const fd = new FormData(e.currentTarget);
      startTransition(() => enviar(fd));
    }}>
      {children}
      <div className="form-pie">
        <button className="btn primary" type="submit" disabled={pendiente}>{pendiente ? "Guardando…" : boton}</button>
        {estado.error && <p className="msg error" role="alert">{estado.error}</p>}
        {estado.ok && !estado.error && !pendiente && <p className="msg ok" role="status">{estado.ok}</p>}
      </div>
    </form>
  );
}

/** Botón que pide confirmación en la propia página antes de ejecutar una acción destructiva. */
export function BotonConfirmar({ accion, texto, pregunta }: { accion: () => Promise<void>; texto: string; pregunta: string }) {
  const [abierto, setAbierto] = useState(false);
  if (!abierto) return <button type="button" className="btn peligro" onClick={() => setAbierto(true)}>{texto}</button>;
  return (
    <span className="confirmar">
      <span>{pregunta}</span>
      <button type="button" className="btn peligro" onClick={() => accion()}>Sí, {texto.toLowerCase()}</button>
      <button type="button" className="btn" onClick={() => setAbierto(false)}>Cancelar</button>
    </span>
  );
}

/** Filas que se pueden añadir y quitar (colores, objetivos…). Cada columna se envía como campo repetido. */
export function FilasRepetibles({ columnas, filas: iniciales, textoAnadir }: {
  columnas: { nombre: string; etiqueta: string; tipo?: "text" | "color"; ancho?: string }[];
  filas: Record<string, string>[]; textoAnadir: string;
}) {
  const vacia = (): Record<string, string> => Object.fromEntries(columnas.map((c) => [c.nombre, c.tipo === "color" ? "#888888" : ""]));
  const [filas, setFilas] = useState<Record<string, string>[]>(() => (iniciales.length ? iniciales : [vacia()]).map((f, i) => ({ ...f, _k: String(i) })));
  return (
    <div className="repetible">
      <div className="rep-fila rep-cab" style={{ gridTemplateColumns: columnas.map((c) => c.ancho ?? "1fr").join(" ") + " 36px" }}>
        {columnas.map((c) => <span key={c.nombre}>{c.etiqueta}</span>)}<span />
      </div>
      {filas.map((f, i) => (
        <div className="rep-fila" key={f._k} style={{ gridTemplateColumns: columnas.map((c) => c.ancho ?? "1fr").join(" ") + " 36px" }}>
          {columnas.map((c) => c.tipo === "color" ? (
            <span key={c.nombre} className="color-campo">
              <input type="color" aria-label={c.etiqueta} value={f[c.nombre]}
                onChange={(e) => setFilas(filas.map((x, j) => j === i ? { ...x, [c.nombre]: e.target.value } : x))} />
              <input name={c.nombre} aria-label={`${c.etiqueta} (hex)`} value={f[c.nombre]}
                onChange={(e) => setFilas(filas.map((x, j) => j === i ? { ...x, [c.nombre]: e.target.value } : x))} />
            </span>
          ) : (
            <input key={c.nombre} name={c.nombre} aria-label={c.etiqueta} defaultValue={f[c.nombre]} />
          ))}
          <button type="button" className="btn icono" aria-label="Quitar fila" onClick={() => setFilas(filas.filter((_, j) => j !== i))}>✕</button>
        </div>
      ))}
      <button type="button" className="btn" onClick={() => setFilas([...filas, { ...vacia(), _k: crypto.randomUUID() }])}>+ {textoAnadir}</button>
    </div>
  );
}

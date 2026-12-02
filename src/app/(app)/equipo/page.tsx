import { asc } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { requiereAdmin } from "@/lib/sesion";
import { Formulario } from "@/components/Formulario";
import { crearPersona, actualizarPersona, ponerClave } from "./acciones";

const ROLES: [string, string, string][] = [
  ["admin", "Administrador", "Todo, incluida la gestión del equipo"],
  ["gestor", "Gestor de cuentas", "Clientes, publicaciones y tareas"],
  ["diseno", "Diseño", "Clientes, publicaciones y tareas"],
];

function SelectorRol({ valor }: { valor?: string }) {
  return (
    <label className="campo"><span>Rol</span>
      <select name="rol" defaultValue={valor ?? "gestor"}>{ROLES.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select>
    </label>
  );
}

export default async function Equipo({ searchParams }: { searchParams: Promise<{ bienvenida?: string }> }) {
  const yo = await requiereAdmin();
  const q = await searchParams;
  const personas = await db.select().from(s.personas).orderBy(asc(s.personas.nombre));
  const fecha = (d: Date | null) => d ? d.toLocaleString("es-ES", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Madrid" }) : "nunca";
  return (
    <>
      <div className="head"><div><div className="eyebrow">Administración</div><h1>Equipo</h1>
        <p>Quién puede entrar en la app y con qué permisos. {ROLES.map(([, t, d]) => `${t}: ${d.toLowerCase()}`).join(" · ")}.</p></div></div>
      {q.bienvenida && <p className="msg ok">Ya eres administrador. Ahora da acceso al resto del equipo.</p>}

      <section className="panel">
        <h2>Dar acceso a una persona</h2>
        <Formulario accion={crearPersona} className="form" boton="Crear usuario" limpiar>
          <fieldset>
            <label className="campo"><span>Nombre</span><input name="nombre" required /></label>
            <label className="campo"><span>Email</span><input type="email" name="email" required autoComplete="off" /></label>
            <SelectorRol />
            <label className="campo"><span>Contraseña inicial</span><input type="text" name="clave" required minLength={10} autoComplete="new-password" />
              <small>Mínimo 10 caracteres. Pásasela por un canal privado; podrá cambiarla en «Mi perfil».</small></label>
          </fieldset>
        </Formulario>
      </section>

      {personas.map((p) => (
        <section className="panel" key={p.id}>
          <div className="panel-h">
            <h2>{p.nombre}{p.id === yo.id && " (tú)"}</h2>
            <span className="tag">{!p.activo ? "Desactivado" : p.claveHash ? `Último acceso: ${fecha(p.ultimoAcceso)}` : "Sin acceso todavía"}</span>
          </div>
          <Formulario accion={actualizarPersona.bind(null, p.id)} className="form" boton="Guardar">
            <fieldset>
              <label className="campo"><span>Nombre</span><input name="nombre" required defaultValue={p.nombre} /></label>
              <label className="campo"><span>Email</span><input type="email" name="email" required defaultValue={p.email ?? ""} /></label>
              <SelectorRol valor={p.rol} />
              <label className="campo"><span>Acceso</span><span className="checks"><label><input type="checkbox" name="activo" defaultChecked={p.activo} /> Puede entrar</label></span></label>
            </fieldset>
          </Formulario>
          <Formulario accion={ponerClave.bind(null, p.id)} className="cuenta-form" boton={p.claveHash ? "Poner contraseña nueva" : "Dar acceso"} limpiar>
            <label className="campo" style={{ gridColumn: "span 3" }}><span>{p.claveHash ? "Contraseña nueva" : "Contraseña inicial"}</span>
              <input type="text" name="clave" required minLength={10} autoComplete="new-password" /></label>
          </Formulario>
        </section>
      ))}
    </>
  );
}

import { requiereUsuario } from "@/lib/sesion";
import { Formulario } from "@/components/Formulario";
import { cambiarMiClave } from "../equipo/acciones";

const ROL_TXT = { admin: "Administrador", gestor: "Gestor de cuentas", diseno: "Diseño" };

export default async function Perfil() {
  const yo = await requiereUsuario();
  return (
    <>
      <div className="head"><div><div className="eyebrow">Mi perfil</div><h1>{yo.nombre}</h1><p>{yo.email} · {ROL_TXT[yo.rol]}</p></div></div>
      <section className="panel" style={{ maxWidth: 560 }}>
        <h2>Cambiar contraseña</h2>
        <Formulario accion={cambiarMiClave} boton="Cambiar contraseña" limpiar>
          <fieldset style={{ gridTemplateColumns: "minmax(0,1fr)" }}>
            <label className="campo"><span>Contraseña actual</span><input type="password" name="actual" required autoComplete="current-password" /></label>
            <label className="campo"><span>Contraseña nueva</span><input type="password" name="nueva" required minLength={10} autoComplete="new-password" /><small>Mínimo 10 caracteres.</small></label>
            <label className="campo"><span>Repite la nueva</span><input type="password" name="nueva2" required minLength={10} autoComplete="new-password" /></label>
          </fieldset>
        </Formulario>
      </section>
    </>
  );
}

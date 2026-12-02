import { redirect } from "next/navigation";
import { Formulario } from "@/components/Formulario";
import { hayUsuarios } from "@/lib/sesion";
import { crearPrimerAdmin } from "../acciones";

export const dynamic = "force-dynamic";

export default async function ConfiguracionInicial() {
  if (await hayUsuarios()) redirect("/entrar");
  return (
    <div className="entrada">
      <div className="caja">
        <div><div className="eyebrow">Primera vez</div><h1>Crea la cuenta de administrador</h1>
          <p style={{ color: "var(--fg-2)" }}>Esta pantalla solo aparece mientras no exista ningún usuario. Después podrás invitar al resto del equipo desde «Equipo».</p></div>
        <Formulario accion={crearPrimerAdmin} boton="Crear y entrar">
          <fieldset>
            <legend>Administrador</legend>
            <label className="campo"><span>Nombre</span><input name="nombre" required autoComplete="name" /></label>
            <label className="campo"><span>Email</span><input type="email" name="email" required autoComplete="username" /></label>
            <label className="campo"><span>Contraseña</span><input type="password" name="clave" required minLength={10} autoComplete="new-password" /><small>Mínimo 10 caracteres.</small></label>
            <label className="campo"><span>Repite la contraseña</span><input type="password" name="clave2" required minLength={10} autoComplete="new-password" /></label>
          </fieldset>
        </Formulario>
      </div>
    </div>
  );
}

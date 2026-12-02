import { redirect } from "next/navigation";
import { Formulario } from "@/components/Formulario";
import { hayUsuarios, usuarioActual } from "@/lib/sesion";
import { entrar } from "../acciones";

export const dynamic = "force-dynamic";

export default async function Entrar({ searchParams }: { searchParams: Promise<{ volver?: string }> }) {
  if (!(await hayUsuarios())) redirect("/configuracion-inicial");
  if (await usuarioActual()) redirect("/");
  const { volver } = await searchParams;
  return (
    <div className="entrada">
      <div className="caja">
        <div><div className="eyebrow">Orbitel</div><h1>Controlador de Redes Sociales</h1></div>
        <Formulario accion={entrar} boton="Entrar">
          <fieldset>
            <legend>Entrar</legend>
            <input type="hidden" name="volver" value={volver ?? "/"} />
            <label className="campo"><span>Email</span><input type="email" name="email" autoComplete="username" required autoFocus /></label>
            <label className="campo"><span>Contraseña</span><input type="password" name="clave" autoComplete="current-password" required /></label>
          </fieldset>
        </Formulario>
        <p style={{ margin: 0, color: "var(--fg-3)", fontSize: ".85rem" }}>¿Has olvidado la contraseña? Pide a un administrador que te ponga una nueva desde «Equipo».</p>
      </div>
    </div>
  );
}

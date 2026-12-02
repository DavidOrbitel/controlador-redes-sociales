import { asc } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { Formulario } from "@/components/Formulario";
import { CamposBasicos } from "@/components/CamposCliente";
import { crearCliente } from "../acciones";

export default async function NuevoCliente() {
  const personas = await db.select().from(s.personas).orderBy(asc(s.personas.nombre));
  return (
    <>
      <div className="head"><div><div className="eyebrow">Clientes</div><h1>Nuevo cliente</h1>
        <p>Empieza por los datos básicos. Después podrás completar identidad de marca, briefing, embudo, estrategia y redes.</p></div></div>
      <Formulario accion={crearCliente} boton="Crear cliente"><CamposBasicos personas={personas} /></Formulario>
    </>
  );
}

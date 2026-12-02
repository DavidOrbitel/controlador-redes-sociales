import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { Formulario, BotonConfirmar } from "@/components/Formulario";
import { CamposPublicacion } from "@/components/CamposPublicacion";
import { opcionesPublicacion, rutaSegura } from "@/lib/opciones";
import { guardarPublicacion, borrarPublicacion } from "../acciones";

export default async function EditarPublicacion({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ volver?: string }>;
}) {
  const { id } = await params;
  const q = await searchParams;
  const n = Number(id);
  if (!Number.isInteger(n)) notFound();
  const [p] = await db.select().from(s.publicaciones).where(eq(s.publicaciones.id, n));
  if (!p) notFound();
  const { cuentas, personas } = await opcionesPublicacion();
  const volver = rutaSegura(q.volver, "/calendario");
  return (
    <>
      <div className="head"><div><div className="eyebrow">Publicación</div><h1>{p.titulo}</h1></div>
        <BotonConfirmar accion={borrarPublicacion.bind(null, p.id, volver)} texto="Borrar" pregunta="¿Borrar esta publicación?" /></div>
      <Formulario accion={guardarPublicacion.bind(null, p.id)} boton="Guardar cambios">
        <CamposPublicacion cuentas={cuentas} personas={personas} volver={volver} valores={p} />
      </Formulario>
    </>
  );
}

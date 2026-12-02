import { Formulario } from "@/components/Formulario";
import { CamposPublicacion } from "@/components/CamposPublicacion";
import { opcionesPublicacion, rutaSegura } from "@/lib/opciones";
import { hoyISO } from "@/lib/fechas";
import { crearPublicacion } from "../acciones";

export default async function NuevaPublicacion({ searchParams }: { searchParams: Promise<{ cliente?: string; fecha?: string; volver?: string }> }) {
  const q = await searchParams;
  const { cuentas, personas } = await opcionesPublicacion();
  const primera = q.cliente ? cuentas.find((c) => c.slug === q.cliente) : undefined;
  return (
    <>
      <div className="head"><div><div className="eyebrow">Calendario</div><h1>Nueva publicación</h1></div></div>
      {cuentas.length === 0
        ? <p className="vacio">Primero añade al menos una red social a un cliente.</p>
        : <Formulario accion={crearPublicacion} boton="Crear publicación">
            <CamposPublicacion cuentas={cuentas} personas={personas} volver={rutaSegura(q.volver, "/calendario")}
              valores={{ cuentaId: primera?.id, fecha: q.fecha ?? hoyISO() }} />
          </Formulario>}
    </>
  );
}

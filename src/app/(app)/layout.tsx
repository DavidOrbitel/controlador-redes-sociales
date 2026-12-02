import { BarraLateral } from "@/components/BarraLateral";
import { cargarPanel } from "@/lib/consultas";
import { requiereUsuario } from "@/lib/sesion";

export const dynamic = "force-dynamic";

export default async function LayoutApp({ children }: { children: React.ReactNode }) {
  const usuario = await requiereUsuario();
  const { clientes } = await cargarPanel();
  const cuentasEnRojo = clientes.flatMap((c) => c.cuentas).filter((c) => c.estado.color === "rojo").length;
  return (
    <div className="app">
      <BarraLateral usuario={usuario} cuentasEnRojo={cuentasEnRojo}
        clientes={clientes.map(({ slug, nombre, semaforo }) => ({ slug, nombre, semaforo }))} />
      <main>{children}</main>
    </div>
  );
}

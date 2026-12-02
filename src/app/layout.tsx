import type { Metadata } from "next";
import "./globals.css";
import { BarraLateral } from "@/components/BarraLateral";
import { cargarPanel } from "@/lib/consultas";

export const metadata: Metadata = { title: "Controlador de Redes Sociales" };
export const dynamic = "force-dynamic";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const { clientes } = await cargarPanel();
  const cuentasEnRojo = clientes.flatMap((c) => c.cuentas).filter((c) => c.estado.color === "rojo").length;
  return (
    <html lang="es">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,700&family=Manrope:wght@400;500;600;700&display=swap" />
      </head>
      <body>
        <div className="app">
          <BarraLateral clientes={clientes.map(({ slug, nombre, semaforo }) => ({ slug, nombre, semaforo }))} cuentasEnRojo={cuentasEnRojo} />
          <main>{children}</main>
        </div>
      </body>
    </html>
  );
}

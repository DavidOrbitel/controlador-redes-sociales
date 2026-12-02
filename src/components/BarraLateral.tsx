"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Semaforo } from "@/lib/dominio";
import { SEMAFORO_TXT } from "@/lib/dominio";
import { salir } from "@/app/(publico)/acciones";

type Props = {
  clientes: { slug: string; nombre: string; semaforo: Semaforo }[];
  cuentasEnRojo: number;
  usuario: { nombre: string; rol: string };
};

export function BarraLateral({ clientes, cuentasEnRojo, usuario }: Props) {
  const ruta = usePathname();
  const enlace = (href: string, texto: string, contador = 0) => (
    <Link href={href} className={ruta === href ? "activo" : undefined} aria-current={ruta === href ? "page" : undefined}>
      <span>{texto}</span>
      {contador > 0 && <span className="count num">{contador}</span>}
    </Link>
  );
  return (
    <aside className="side">
      <div className="brand"><b>Controlador RRSS</b><span>Orbitel · equipo de social media</span></div>
      <nav className="nav" aria-label="Secciones">
        {enlace("/", "Panel general", cuentasEnRojo)}
        {enlace("/calendario", "Calendario")}
        {enlace("/tareas", "Mis tareas")}
        {usuario.rol === "admin" && enlace("/equipo", "Equipo")}
      </nav>
      <div className="clients-wrap">
        <div className="side-label">Clientes</div>
        <nav className="nav clients-nav" aria-label="Clientes">
          {clientes.map((c) => {
            const href = `/clientes/${c.slug}`;
            return (
              <Link key={c.slug} href={href} className={ruta?.startsWith(href) ? "activo" : undefined}>
                <span>{c.nombre}</span><span className={`dot ${c.semaforo}`} title={SEMAFORO_TXT[c.semaforo]} />
              </Link>
            );
          })}
        </nav>
        <Link href="/clientes/nuevo" className="btn" style={{ marginTop: 8, width: "100%" }}>+ Nuevo cliente</Link>
      </div>
      <div className="usuario">
        <Link href="/perfil" className={ruta === "/perfil" ? "activo" : undefined}>{usuario.nombre}</Link>
        <form action={salir}><button className="btn" type="submit">Salir</button></form>
      </div>
    </aside>
  );
}

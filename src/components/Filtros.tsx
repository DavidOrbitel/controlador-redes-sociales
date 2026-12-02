"use client";
import { useRouter, useSearchParams } from "next/navigation";

type Opcion = [valor: string, texto: string];

/** Desplegable que guarda su valor en la URL (?nombre=valor). */
export function FiltroURL({ nombre, etiqueta, opciones, porDefecto = "" }: { nombre: string; etiqueta: string; opciones: Opcion[]; porDefecto?: string }) {
  const router = useRouter();
  const params = useSearchParams();
  return (
    <select id={`filtro-${nombre}`} aria-label={etiqueta} value={params.get(nombre) ?? porDefecto}
      onChange={(e) => {
        const q = new URLSearchParams(params.toString());
        if (e.target.value) q.set(nombre, e.target.value); else q.delete(nombre);
        router.push(`?${q.toString()}`);
      }}>
      <option value="">{etiqueta}</option>
      {opciones.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
    </select>
  );
}

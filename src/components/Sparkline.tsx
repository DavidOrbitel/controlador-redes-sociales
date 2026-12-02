"use client";
import { useState } from "react";

/** Línea de seguidores por semana con cursor y tooltip. */
export function Sparkline({ serie, etiqueta }: { serie: { fecha: string; valor: number }[]; etiqueta: string }) {
  const [i, setI] = useState<number | null>(null);
  if (serie.length < 2) return <p className="empty">Sin datos suficientes.</p>;
  const W = 300, H = 64, P = 6;
  const vals = serie.map((x) => x.valor);
  const mn = Math.min(...vals), mx = Math.max(...vals), r = mx - mn || 1;
  const X = (k: number) => P + (k * (W - 2 * P)) / (serie.length - 1);
  const Y = (v: number) => H - P - ((v - mn) / r) * (H - 2 * P);
  const pts = serie.map((x, k) => `${X(k)},${Y(x.valor)}`).join(" ");
  return (
    <div className="spark"
      onPointerMove={(e) => {
        const b = e.currentTarget.getBoundingClientRect();
        setI(Math.max(0, Math.min(serie.length - 1, Math.round(((e.clientX - b.left) / b.width) * (serie.length - 1)))));
      }}
      onPointerLeave={() => setI(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img"
        aria-label={`${etiqueta}: de ${vals[0].toLocaleString("es-ES")} a ${vals[vals.length - 1].toLocaleString("es-ES")}`}>
        <line x1={P} x2={W - P} y1={H - P} y2={H - P} stroke="var(--line)" strokeWidth={1} />
        <polygon points={`${X(0)},${H - P} ${pts} ${X(serie.length - 1)},${H - P}`} fill="var(--accent)" fillOpacity={0.1} />
        <polyline points={pts} fill="none" stroke="var(--accent)" strokeWidth={2} vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
        {i !== null && <line x1={X(i)} x2={X(i)} y1={P} y2={H - P} stroke="var(--fg-3)" strokeWidth={1} vectorEffect="non-scaling-stroke" />}
      </svg>
      {i !== null && (
        <span className="tip" style={{ left: `${(X(i) / W) * 100}%` }}>
          {serie[i].fecha.split("-").reverse().slice(0, 2).join("/")}: {serie[i].valor.toLocaleString("es-ES")}
        </span>
      )}
    </div>
  );
}

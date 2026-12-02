import { ESTADOS, ESTADO_TXT, ETAPAS, REDES, type Red } from "@/lib/dominio";

type Cuenta = { id: number; red: string; cliente: string };

export function CamposPublicacion({ cuentas, personas, volver, valores }: {
  cuentas: Cuenta[]; personas: { id: number; nombre: string }[]; volver: string;
  valores: Partial<{ cuentaId: number; fecha: string; estado: string; titulo: string; copy: string | null; etapa: number;
    responsableId: number | null; enlaceCreatividad: string | null; enlacePublicado: string | null }>;
}) {
  const porCliente = Map.groupBy(cuentas, (c) => c.cliente);
  return (
    <fieldset>
      <legend>Publicación</legend>
      <input type="hidden" name="volver" value={volver} />
      <label className="campo ancho"><span>Título *</span><input name="titulo" required maxLength={200} defaultValue={valores.titulo} placeholder="Ej.: Roscón de Reyes: abrimos reservas" /></label>
      <label className="campo"><span>Cliente y red *</span>
        <select name="cuentaId" required defaultValue={valores.cuentaId ?? ""}>
          <option value="" disabled>Elige</option>
          {[...porCliente].map(([cliente, cs]) => (
            <optgroup key={cliente} label={cliente}>
              {cs.map((c) => <option key={c.id} value={c.id}>{cliente} · {REDES[c.red as Red] ?? c.red}</option>)}
            </optgroup>
          ))}
        </select>
      </label>
      <label className="campo"><span>Fecha *</span><input type="date" name="fecha" required defaultValue={valores.fecha} /></label>
      <label className="campo"><span>Estado</span>
        <select name="estado" defaultValue={valores.estado ?? "idea"}>{ESTADOS.map((e) => <option key={e} value={e}>{ESTADO_TXT[e]}</option>)}</select>
      </label>
      <label className="campo"><span>Etapa del embudo</span>
        <select name="etapa" defaultValue={valores.etapa ?? 1}>{ETAPAS.map((e, i) => <option key={e} value={i + 1}>{i + 1}. {e}</option>)}</select>
      </label>
      <label className="campo"><span>Responsable</span>
        <select name="responsableId" defaultValue={valores.responsableId ?? ""}>
          <option value="">Sin asignar</option>{personas.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
        </select>
      </label>
      <label className="campo ancho"><span>Copy</span><textarea name="copy" rows={6} defaultValue={valores.copy ?? ""} /></label>
      <label className="campo"><span>Enlace a la creatividad</span><input type="url" name="enlaceCreatividad" defaultValue={valores.enlaceCreatividad ?? ""} placeholder="https://drive…, Canva, Figma…" /></label>
      <label className="campo"><span>Enlace publicado</span><input type="url" name="enlacePublicado" defaultValue={valores.enlacePublicado ?? ""} placeholder="https://instagram.com/p/…" /></label>
    </fieldset>
  );
}

/** Campos básicos de un cliente (nombre, sector, color, responsable, notas). */
export function CamposBasicos({ personas, valores }: {
  personas: { id: number; nombre: string }[];
  valores?: { nombre: string; sector: string; color: string; responsableId: number | null; notas: string | null };
}) {
  return (
    <fieldset>
      <legend>Datos del cliente</legend>
      <label className="campo"><span>Nombre *</span><input name="nombre" required maxLength={120} defaultValue={valores?.nombre} /></label>
      <label className="campo"><span>Sector</span><input name="sector" maxLength={200} defaultValue={valores?.sector} placeholder="Ej.: Panadería artesana · Valencia" /></label>
      <label className="campo"><span>Responsable de cuenta</span>
        <select name="responsableId" defaultValue={valores?.responsableId ?? ""}>
          <option value="">Sin asignar</option>
          {personas.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
        </select>
      </label>
      <label className="campo"><span>Color en el panel</span><input type="color" name="color" defaultValue={valores?.color ?? "#0f6e6a"} /></label>
      <label className="campo ancho"><span>Notas internas</span><textarea name="notas" defaultValue={valores?.notas ?? ""} /></label>
    </fieldset>
  );
}

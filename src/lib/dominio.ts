export const REDES = { IG: "Instagram", FB: "Facebook", LI: "LinkedIn", TT: "TikTok", YT: "YouTube", X: "X" } as const;
export type Red = keyof typeof REDES;

export const ESTADOS = ["idea", "redaccion", "diseno", "revision_cliente", "programada", "publicada"] as const;
export type EstadoPublicacion = (typeof ESTADOS)[number];
export const ESTADO_TXT: Record<EstadoPublicacion, string> = {
  idea: "idea", redaccion: "redacción", diseno: "diseño",
  revision_cliente: "revisión cliente", programada: "programada", publicada: "publicada",
};

export const ETAPAS = ["Descubrimiento", "Consideración", "Conversión", "Fidelización"] as const;

export type Semaforo = "rojo" | "ambar" | "verde";
export const SEMAFORO_TXT: Record<Semaforo, string> = { rojo: "Requiere acción", ambar: "Atención", verde: "Al día" };
export const ORDEN_SEMAFORO: Record<Semaforo, number> = { rojo: 0, ambar: 1, verde: 2 };

export const iniciales = (nombre: string) =>
  nombre.split(" ").filter((w) => w.length > 2).map((w) => w[0].toUpperCase()).slice(0, 2).join("");

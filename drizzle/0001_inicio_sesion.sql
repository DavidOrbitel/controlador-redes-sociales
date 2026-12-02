CREATE TABLE "actividad" (
	"id" serial PRIMARY KEY NOT NULL,
	"persona_id" integer,
	"accion" text NOT NULL,
	"detalle" text DEFAULT '' NOT NULL,
	"cliente_id" integer,
	"publicacion_id" integer,
	"fecha" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sesiones" (
	"id" text PRIMARY KEY NOT NULL,
	"persona_id" integer NOT NULL,
	"expira" timestamp with time zone NOT NULL,
	"creada" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "personas" ADD COLUMN "clave_hash" text;--> statement-breakpoint
ALTER TABLE "personas" ADD COLUMN "activo" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "personas" ADD COLUMN "ultimo_acceso" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "publicaciones" ADD COLUMN "actualizada_por_id" integer;--> statement-breakpoint
ALTER TABLE "publicaciones" ADD COLUMN "actualizada_en" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "actividad" ADD CONSTRAINT "actividad_persona_id_personas_id_fk" FOREIGN KEY ("persona_id") REFERENCES "public"."personas"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "actividad" ADD CONSTRAINT "actividad_cliente_id_clientes_id_fk" FOREIGN KEY ("cliente_id") REFERENCES "public"."clientes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sesiones" ADD CONSTRAINT "sesiones_persona_id_personas_id_fk" FOREIGN KEY ("persona_id") REFERENCES "public"."personas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "actividad_fecha_idx" ON "actividad" USING btree ("fecha");--> statement-breakpoint
ALTER TABLE "publicaciones" ADD CONSTRAINT "publicaciones_actualizada_por_id_personas_id_fk" FOREIGN KEY ("actualizada_por_id") REFERENCES "public"."personas"("id") ON DELETE set null ON UPDATE no action;
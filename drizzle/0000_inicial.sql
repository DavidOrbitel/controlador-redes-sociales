CREATE TYPE "public"."estado_publicacion" AS ENUM('idea', 'redaccion', 'diseno', 'revision_cliente', 'programada', 'publicada');--> statement-breakpoint
CREATE TYPE "public"."red" AS ENUM('IG', 'FB', 'LI', 'TT', 'YT', 'X');--> statement-breakpoint
CREATE TYPE "public"."rol" AS ENUM('admin', 'gestor', 'diseno');--> statement-breakpoint
CREATE TABLE "archivos" (
	"id" serial PRIMARY KEY NOT NULL,
	"cliente_id" integer NOT NULL,
	"nombre" text NOT NULL,
	"url" text,
	"categoria" text DEFAULT 'marca' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "briefings" (
	"cliente_id" integer PRIMARY KEY NOT NULL,
	"publico_objetivo" text DEFAULT '' NOT NULL,
	"propuesta_valor" text DEFAULT '' NOT NULL,
	"competencia" text DEFAULT '' NOT NULL,
	"objetivos" text DEFAULT '' NOT NULL,
	"restricciones" text DEFAULT '' NOT NULL,
	"contacto_aprobacion" text DEFAULT '' NOT NULL,
	"email_contacto" text
);
--> statement-breakpoint
CREATE TABLE "clientes" (
	"id" serial PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"nombre" text NOT NULL,
	"sector" text DEFAULT '' NOT NULL,
	"color" text DEFAULT '#0f6e6a' NOT NULL,
	"logo_url" text,
	"responsable_id" integer,
	"activo" boolean DEFAULT true NOT NULL,
	"notas" text,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "clientes_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "cuentas" (
	"id" serial PRIMARY KEY NOT NULL,
	"cliente_id" integer NOT NULL,
	"red" "red" NOT NULL,
	"usuario" text NOT NULL,
	"frecuencia_semanal" smallint DEFAULT 3 NOT NULL,
	"id_externo" text,
	"activa" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "estrategias" (
	"id" serial PRIMARY KEY NOT NULL,
	"cliente_id" integer NOT NULL,
	"periodo" text NOT NULL,
	"pilares" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"activa" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "etapas_embudo" (
	"id" serial PRIMARY KEY NOT NULL,
	"cliente_id" integer NOT NULL,
	"etapa" smallint NOT NULL,
	"objetivo" text DEFAULT '' NOT NULL,
	"kpi" text DEFAULT '' NOT NULL,
	"redes" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"tipos_contenido" text DEFAULT '' NOT NULL,
	"reparto_objetivo" smallint DEFAULT 25 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "identidades_marca" (
	"cliente_id" integer PRIMARY KEY NOT NULL,
	"colores" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"tipografias" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"tono_voz" text DEFAULT '' NOT NULL,
	"si_hacemos" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"no_hacemos" jsonb DEFAULT '[]'::jsonb NOT NULL
);
--> statement-breakpoint
CREATE TABLE "metricas" (
	"id" serial PRIMARY KEY NOT NULL,
	"cuenta_id" integer NOT NULL,
	"fecha" date NOT NULL,
	"seguidores" integer NOT NULL,
	"alcance" integer,
	"interacciones" integer,
	"engagement" numeric
);
--> statement-breakpoint
CREATE TABLE "objetivos" (
	"id" serial PRIMARY KEY NOT NULL,
	"estrategia_id" integer NOT NULL,
	"nombre" text NOT NULL,
	"valor_actual" numeric DEFAULT 0 NOT NULL,
	"meta" numeric NOT NULL,
	"unidad" text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "personas" (
	"id" serial PRIMARY KEY NOT NULL,
	"nombre" text NOT NULL,
	"email" text,
	"rol" "rol" DEFAULT 'gestor' NOT NULL,
	"telegram_chat_id" text,
	CONSTRAINT "personas_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "publicaciones" (
	"id" serial PRIMARY KEY NOT NULL,
	"cuenta_id" integer NOT NULL,
	"fecha" date NOT NULL,
	"estado" "estado_publicacion" DEFAULT 'idea' NOT NULL,
	"titulo" text NOT NULL,
	"copy" text,
	"etapa" smallint DEFAULT 1 NOT NULL,
	"responsable_id" integer,
	"enlace_creatividad" text,
	"enlace_publicado" text,
	"id_externo" text,
	"publicada_en" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "archivos" ADD CONSTRAINT "archivos_cliente_id_clientes_id_fk" FOREIGN KEY ("cliente_id") REFERENCES "public"."clientes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "briefings" ADD CONSTRAINT "briefings_cliente_id_clientes_id_fk" FOREIGN KEY ("cliente_id") REFERENCES "public"."clientes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "clientes" ADD CONSTRAINT "clientes_responsable_id_personas_id_fk" FOREIGN KEY ("responsable_id") REFERENCES "public"."personas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "cuentas" ADD CONSTRAINT "cuentas_cliente_id_clientes_id_fk" FOREIGN KEY ("cliente_id") REFERENCES "public"."clientes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "estrategias" ADD CONSTRAINT "estrategias_cliente_id_clientes_id_fk" FOREIGN KEY ("cliente_id") REFERENCES "public"."clientes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "etapas_embudo" ADD CONSTRAINT "etapas_embudo_cliente_id_clientes_id_fk" FOREIGN KEY ("cliente_id") REFERENCES "public"."clientes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "identidades_marca" ADD CONSTRAINT "identidades_marca_cliente_id_clientes_id_fk" FOREIGN KEY ("cliente_id") REFERENCES "public"."clientes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "metricas" ADD CONSTRAINT "metricas_cuenta_id_cuentas_id_fk" FOREIGN KEY ("cuenta_id") REFERENCES "public"."cuentas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "objetivos" ADD CONSTRAINT "objetivos_estrategia_id_estrategias_id_fk" FOREIGN KEY ("estrategia_id") REFERENCES "public"."estrategias"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "publicaciones" ADD CONSTRAINT "publicaciones_cuenta_id_cuentas_id_fk" FOREIGN KEY ("cuenta_id") REFERENCES "public"."cuentas"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "publicaciones" ADD CONSTRAINT "publicaciones_responsable_id_personas_id_fk" FOREIGN KEY ("responsable_id") REFERENCES "public"."personas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "cuenta_cliente_red_uq" ON "cuentas" USING btree ("cliente_id","red");--> statement-breakpoint
CREATE UNIQUE INDEX "etapa_cliente_uq" ON "etapas_embudo" USING btree ("cliente_id","etapa");--> statement-breakpoint
CREATE UNIQUE INDEX "metrica_cuenta_fecha_uq" ON "metricas" USING btree ("cuenta_id","fecha");--> statement-breakpoint
CREATE INDEX "publicaciones_fecha_idx" ON "publicaciones" USING btree ("fecha");--> statement-breakpoint
CREATE INDEX "publicaciones_cuenta_idx" ON "publicaciones" USING btree ("cuenta_id");
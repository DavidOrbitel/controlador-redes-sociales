/** Arranque en Docker: aplica migraciones y, si CARGAR_EJEMPLO=si, carga los datos de ejemplo. */
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";

const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
await migrate(drizzle(sql), { migrationsFolder: "./drizzle" });
await sql.end();
console.log("Migraciones aplicadas");

if (process.env.CARGAR_EJEMPLO === "si") {
  await import("./seed");
} else {
  console.log("Sin datos de ejemplo (CARGAR_EJEMPLO no es «si»).");
}

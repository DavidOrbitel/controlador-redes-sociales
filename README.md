# Controlador de Redes Sociales

Panel interno de Orbitel para controlar el estado, calendario y estrategia de las redes sociales de cada cliente.
Contexto completo en `CLAUDE.md`, decisiones en `docs/decisiones.md` y plan en `docs/hoja-de-ruta.md`.

## Arrancar con Docker (recomendado)

Requisitos: Docker Desktop (o Docker Engine + Compose).

```bash
cp .env.example .env      # y cambia POSTGRES_PASSWORD
docker compose up -d --build
```

Abre http://localhost:3000. La primera vez se crean las tablas y la app te pide **crear la cuenta de administrador**. Desde «Equipo» das acceso al resto.

Para probar con clientes de ejemplo, pon `CARGAR_EJEMPLO=si` en `.env` antes del primer arranque.

> Crea el administrador en cuanto arranques en un servidor: mientras no exista, esa pantalla está abierta a cualquiera que tenga la dirección.

## Desarrollo en local (sin Docker para la app)

```bash
docker compose up -d db
npm install
export DATABASE_URL=postgres://rrss:<tu-clave>@localhost:5432/rrss
npm run db:migrate && npm run db:seed
npm run dev   # http://localhost:3000 → crea el administrador
```

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | App en modo desarrollo en http://localhost:3000 |
| `npm test` | Pruebas (semáforo, formularios, contraseñas) |
| `npm run db:generate` | Crea una migración tras cambiar `src/db/schema.ts` |
| `npm run db:migrate` | Aplica migraciones |
| `npm run db:preparar` | Migraciones + datos de ejemplo si `CARGAR_EJEMPLO=si` (lo usa Docker) |
| `npm run db:seed` | Carga datos de ejemplo si la base está vacía (`-- --forzar` para recargar) |

## Estructura

- `src/db/` · esquema, migraciones y datos de ejemplo
- `src/lib/semaforo.ts` · reglas del semáforo (con pruebas)
- `src/lib/sesion.ts`, `src/lib/claves.ts` · inicio de sesión (contraseñas con scrypt, sesiones en base de datos)
- `src/app/(app)/` · pantallas que requieren sesión · `src/app/(publico)/` · entrar y configuración inicial
- `src/app/` · pantallas y acciones de guardado (`acciones.ts`)
- `datos/archivos/` · archivos subidos en local (en Docker, volumen `archivos`)
- `prototipo/` · prototipo de diseño original (HTML estático)

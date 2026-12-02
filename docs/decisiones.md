# Decisiones técnicas

| # | Decisión | Motivo | Estado |
|---|----------|--------|--------|
| 1 | App web con **Next.js** + **PostgreSQL** (Drizzle ORM), todo en **Docker Compose**; código en GitHub | Mismo entorno en local y en el servidor; Chromium para PDF, tareas programadas y bot de Telegram sin límites de plataformas serverless; un solo `docker compose up` para desplegar | Aceptada |
| 2 | **Meta Graph API** con token de *usuario del sistema* del portfolio comercial | Conexión estable, sin caducar cada pocas semanas; todos los clientes ya están en el portfolio | Aceptada |
| 3 | Meta en **solo lectura** en la fase 1 | Menos permisos y revisión de Meta más sencilla; publicar se valora después | Propuesta |
| 4 | Sincronización programada (servicio `worker` en Docker) cada pocas horas + comprobación a la hora de cada publicación prevista | Métricas y semáforo al día; detectar publicaciones que no salieron | Propuesta |
| 5 | **Informes PDF** generados en servidor a partir de una plantilla HTML con la marca del cliente (Chromium sin interfaz o `@react-pdf/renderer`) | Mismo diseño que la app, rango de fechas libre | Propuesta |
| 7 | Inicio de sesión propio: email + contraseña (scrypt), sesiones en base de datos con cookie `httpOnly`, límite de 5 intentos fallidos / 15 min; primer administrador desde la propia app | Sin servicios externos ni dependencias; suficiente para un equipo interno | Aceptada |
| 6 | **Bot de Telegram** (Bot API, webhook en la propia app) | Avisos en tiempo real al equipo y consultas rápidas | Aceptada |

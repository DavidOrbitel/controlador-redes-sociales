# Decisiones técnicas

| # | Decisión | Motivo | Estado |
|---|----------|--------|--------|
| 1 | App web con **Next.js** + **Supabase** (Postgres, login del equipo, almacenamiento de archivos), desplegada en **Vercel** | Equipo accede desde navegador y móvil; necesita servidor para Meta, PDF y Telegram | Propuesta |
| 2 | **Meta Graph API** con token de *usuario del sistema* del portfolio comercial | Conexión estable, sin caducar cada pocas semanas; todos los clientes ya están en el portfolio | Aceptada |
| 3 | Meta en **solo lectura** en la fase 1 | Menos permisos y revisión de Meta más sencilla; publicar se valora después | Propuesta |
| 4 | Sincronización programada (cron) cada pocas horas + comprobación a la hora de cada publicación prevista | Métricas y semáforo al día; detectar publicaciones que no salieron | Propuesta |
| 5 | **Informes PDF** generados en servidor a partir de una plantilla HTML con la marca del cliente (Chromium sin interfaz o `@react-pdf/renderer`) | Mismo diseño que la app, rango de fechas libre | Propuesta |
| 6 | **Bot de Telegram** (Bot API, webhook en la propia app) | Avisos en tiempo real al equipo y consultas rápidas | Aceptada |

# Hoja de ruta

## Fase 0 · Prototipo de interfaz ✅
Prototipo navegable con datos de ejemplo (`prototipo/index.html`). Pendiente de validar con el equipo.

## Fase 1 · Base de la aplicación (en curso)
- ✅ Next.js + PostgreSQL + Docker Compose, modelo de datos completo, migraciones y datos de ejemplo.
- ✅ Reglas del semáforo con pruebas automáticas.
- ✅ Panel general leyendo de la base de datos.
- ✅ Calendario semanal con filtros, ficha de cliente (7 pestañas) y "Mis tareas" con cambio de estado.
- ✅ Formularios: alta y edición de clientes (marca, briefing, embudo, estrategia), redes sociales, publicaciones y subida de archivos.
- ✅ Inicio de sesión con email y contraseña, roles (admin / gestor / diseño), gestión del equipo, perfil y registro de actividad.
- Modelo de datos: clientes, cuentas, publicaciones, identidad de marca, briefing, embudo, estrategia, métricas.
- Panel general, calendario, ficha de cliente y "Mis tareas" con datos reales introducidos a mano.
- Importar los clientes actuales (briefings, manuales de marca, embudos).

## Fase 2 · Conexión con Meta
- App de Meta en el portfolio comercial + usuario del sistema.
- Sincronizar cuentas de Facebook e Instagram de cada cliente.
- Cargar métricas y publicaciones automáticamente; marcar como "publicada" al detectarla.

## Fase 3 · Informes PDF
- Plantilla de informe por cliente (portada, resumen, métricas, mejores publicaciones, embudo, próximos pasos).
- Rango de fechas libre: semanal, mensual o personalizado.
- Histórico de informes generados y (opcional) envío por email al contacto del cliente.

## Fase 4 · Bot de Telegram
- Avisos: publicación confirmada, publicación no detectada a su hora, vencidas, aprobación pendiente, semáforo en rojo.
- Resumen diario a primera hora.
- Comandos: `/hoy`, `/estado <cliente>`, `/informe <cliente> <fechas>`.

## Fase 5 · Más redes y publicación
- LinkedIn, TikTok, YouTube.
- Publicar/programar desde la app (si se decide).

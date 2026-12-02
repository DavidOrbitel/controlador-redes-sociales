# Controlador de Redes Sociales — Contexto del proyecto

## Qué es
Herramienta interna de Orbitel para que todo el equipo vea **de un vistazo** el estado
de las redes sociales que gestionamos para cada cliente.

## Preguntas que la app debe responder en < 5 segundos
1. ¿Qué cliente/red va bien y cuál va mal? (semáforo verde/ámbar/rojo)
2. ¿Qué falta por publicar esta semana y quién es responsable?
3. ¿Cuál es la estrategia y los objetivos de cada cliente/red?
4. ¿Cómo evolucionan las métricas clave (seguidores, alcance, engagement)?

## Modelo de datos (borrador)
- **Cliente**: nombre, logo, responsable de cuenta, estado, notas.
- **Cuenta** (cliente × red): red (Instagram, Facebook, LinkedIn, TikTok, X, YouTube…),
  usuario, frecuencia objetivo (p. ej. 3 posts/semana), objetivos, estrategia.
- **Publicación**: cuenta, fecha prevista, estado
  (idea → redacción → diseño → revisión cliente → programada → publicada),
  responsable, copy, enlace a creatividad, enlace publicado.
- **Estrategia**: por cliente: objetivos trimestrales, pilares de contenido, tono, KPIs.
- **Métricas** (snapshot semanal/mensual): seguidores, alcance, interacciones, engagement %.

## Vistas principales
- **Panel general**: tarjeta por cliente con semáforo por red, % del calendario cubierto,
  próximas publicaciones y alertas (retrasos, huecos, pendientes de aprobación).
- **Calendario**: semana/mes, filtrable por cliente, red y responsable.
- **Ficha de cliente**: estrategia, cuentas, métricas y publicaciones.
- **Mis tareas**: lo que me toca a mí hoy/esta semana.

## Reglas del semáforo (a validar)
- Verde: calendario cubierto ≥ 100 % de la frecuencia objetivo los próximos 7 días y sin retrasos.
- Ámbar: cubierto 50–99 % o algún post pendiente de aprobación a < 48 h.
- Rojo: cubierto < 50 % o alguna publicación vencida sin publicar.

## Convenciones
- Idioma de la interfaz y del código de dominio: español.
- Decisiones técnicas: ver `docs/decisiones.md` (pendiente).

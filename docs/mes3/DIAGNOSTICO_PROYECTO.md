# Diagnóstico del proyecto

Fecha: 2026-12-01. PlaneaDoc es una aplicación local Next.js 16/App Router, React 19, TypeScript y SQLite mediante `better-sqlite3`. Usa Server Components, Server Actions y Route Handlers; PDFKit genera los PDF. No se encontró repositorio Git ni memorias, rúbrica, protocolo, tarjeta de prueba, observación o consentimiento dentro de la entrega.

La versión recibida ya registraba actividades, generaba por reglas locales un checklist único, permitía editarlo hasta aprobar, aplicarlo, consultar resultados y descargar/imprimir PDF. Problemas encontrados: no había edición/duplicación/archivo; una edición posterior podía comprometer la lectura histórica; no existía módulo experimental, exportación, pruebas automatizadas, PWA ni modo sin conexión. SQLite, Server Actions, PDF y rutas dinámicas hacen incompatible GitHub Pages sin reescribir persistencia y generación; se recomienda servidor Node o contenedor con volumen persistente.

La generación no usa IA ni Mago de Oz: son plantillas deterministas según tipo de evidencia, objetivo, evidencia y apoyos visuales detectados. El panel experimental es local y no tiene autenticación; debe permanecer bajo control de la bina.

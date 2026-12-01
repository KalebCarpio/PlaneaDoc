# Matriz de pruebas técnicas

Los estados se actualizan con resultados reales; “Pendiente manual” no equivale a aprobado.

| Código | Resultado esperado | Resultado obtenido | Estado | Evidencia |
|---|---|---|---|---|
| PT-01–PT-10 | Actividades, checklist, duplicación e histórico | Cubierto por implementación; recorrido visual pendiente | Pendiente manual | rutas `/actividades/**` |
| PT-11–PT-17 | Sesión, eventos y clasificación correcta | Reglas implementadas; recorrido visual pendiente | Pendiente manual | `/experimento` y `lib/db.ts` |
| PT-18–PT-19 | CSV/XLSX y fórmulas | Generadores implementados; descarga pendiente de prueba E2E | Pendiente manual | `lib/export.ts` |
| PT-20 | Persistencia | SQLite en disco; reinicio pendiente | Pendiente manual | `data/planeadoc.db` |
| PT-21–PT-22 | Responsive, PDF e impresión | Existentes; regresión manual pendiente | Pendiente manual | CSS y rutas PDF |
| PT-23–PT-25 | Faltantes, ayuda, datos insuficientes | Reglas implementadas | Pendiente manual | `experimentSummary` y panel |

Verificación ejecutada el 2026-12-01: `npm run typecheck`, `npm run lint` y `npm run build` aprobaron. En servidor de producción sobre puerto 3100 respondieron HTTP 200 `/`, `/experimento`, CSV y XLSX; el XLSX tuvo tipo MIME correcto y 10 745 bytes. El puerto 3000 ya estaba ocupado, por lo que se usó 3100 sin cerrar procesos ajenos. Las pruebas PT que requieren interacción visual o datos controlados continúan pendientes y no se declaran aprobadas.

# PlaneaDoc

Aplicación local para registrar actividades de primaria, convertirlas en listas de cotejo, evaluar en pantalla y generar formatos PDF para clase.

## Arranque

```bash
npm install
npm run db:init
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000). Los datos se guardan en `data/planeadoc.db` y se conservan al reiniciar la aplicación.

`npm run db:init` también ejecuta la migración compatible: agrega los datos escolares y la tabla de aplicaciones sin borrar actividades o instrumentos anteriores. Los registros antiguos permiten completar escuela, grupo y docente desde su detalle.

## Flujo de evaluación y PDF

1. Registra una actividad con escuela, grado y grupo.
2. Genera, edita y aprueba la lista de cotejo.
3. Usa **Aplicar lista** para evaluar a un alumno o equipo; todas las respuestas son obligatorias y cada aplicación se guarda de forma independiente.
4. Descarga un **PDF en blanco** desde la lista aprobada, o un **PDF con resultados** desde una aplicación guardada. La acción **Imprimir** abre una vista limpia tamaño Carta.

## Generador

El generador es local y determinista: selecciona una plantilla según el tipo de evidencia y la adapta con el objetivo y la descripción capturados. Solo agrega criterios sobre apoyos visuales cuando el docente los menciona. La restricción única en la base de datos garantiza un instrumento por actividad y evita sobrescribir ediciones existentes.

## Comprobaciones

```bash
npm run typecheck
npm run lint
npm run build
npm start
```

## Experimento H2

Abra `http://localhost:3000/experimento`. El panel es una herramienta local de la bina y no tiene autenticación; no debe mostrarse al participante ni exponerse en una red pública. Inicie una sesión con código anónimo, ejecute el recorrido y registre la comprobación humana de comprensión. CSV y Excel se descargan desde el panel; no se crean sesiones ficticias.

Las migraciones se ejecutan de forma idempotente al iniciar la aplicación y conservan los registros existentes. Antes de actualizar, respalde `data/planeadoc.db`, `-wal` y `-shm` con la aplicación detenida.

La aplicación necesita un servidor Node y almacenamiento SQLite persistente. No es compatible directamente con GitHub Pages, no es PWA y no ofrece funcionamiento sin conexión. Consulte `docs/mes3/` para protocolo, trazabilidad y guía de evidencias.

# Diccionario de datos

| Variable | Tipo | Valores / fuente | Faltante |
|---|---|---|---|
| participant_code | texto | `DOC-##`, observador | no permitido |
| mode | catálogo | ensayo, demostración, experimental | no permitido |
| profile_confirmed / consent_confirmed | booleano | verificación del observador | no permitido al iniciar experimental |
| task_completed / help_received / comprehension_confirmed | booleano | cierre del observador | pendiente hasta cierre |
| eligible / interpretable | booleano | protocolo/observador | pendiente hasta cierre |
| comprehension_response | texto anonimizado | pregunta posterior | pendiente |
| event_type | catálogo | acciones técnicas y del observador | no permitido |
| occurred_at | fecha ISO | reloj del servidor | no permitido |
| detail | texto anonimizado | observador/sistema | opcional |

Una sesión favorable se deriva; no se captura manualmente. Las aplicaciones escolares permanecen en tablas separadas.

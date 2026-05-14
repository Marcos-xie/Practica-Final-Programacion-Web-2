## Qué detecté

El bug principal estaba en `src/middleware/error-handler.js`. La función `logToSlack` estaba importada y configurada correctamente, pero el flujo del middleware hacía que nunca se ejecutara para errores 5XX operacionales. El bloque `if (err.isOperational)` en la línea 35 hacía un `return res.status(...).json(...)` antes de llegar a la llamada a `logToSlack` que estaba en la línea 42. Es decir, un error como `AppError.internal('algo')` (que tiene `isOperational = true` y `statusCode = 500`) entraba por el bloque operacional y salía con el `return`, sin pasar nunca por `logToSlack`. Solo los errores no capturados (los del bloque genérico de abajo) llegaban a Slack, pero esos son los menos comunes.

Adicionalmente, el controlador `deleteDeliveryNote` devolvía un `400 Bad Request` al intentar borrar un albarán firmado, cuando semánticamente lo correcto es un `409 Conflict` porque el problema no es que la petición esté mal formada, sino que el recurso está en un estado que impide la operación.

También encontré que el rate limiter estaba bloqueando los tests: al tener ya 14 tests en la suite de delivery notes (cada uno haciendo 6+ peticiones HTTP), superábamos el límite de 100 requests/hora y los últimos tests fallaban con 429.

## Cómo lo arreglé

En `error-handler.js`, moví la comprobación de `statusCode >= 500` y la llamada a `logToSlack` **antes** del bloque `if (err.isOperational)`. Así, independientemente de si el error es operacional o programático, si su código es 500 o superior, primero se notifica a Slack y luego se decide qué respuesta enviar al cliente.

En `deliverynote.controller.js`, cambié `AppError.badRequest(...)` por `AppError.conflict(...)` en la línea del delete de albarán firmado, para que devuelva 409 en lugar de 400.

En `app.js`, añadí una condición para no aplicar el rate limiter en entorno de test (`NODE_ENV=test`), evitando que los tests fallen por alcanzar el límite de peticiones.

## Por qué mi solución es correcta

Mover `logToSlack` antes del `return` del bloque operacional es correcto porque `logToSlack` es asíncrona y no bloquea la respuesta al cliente — se dispara en background sin `await` (fire-and-forget). Además, la lógica queda más clara: primero loguear el error grave, después responder al usuario. El orden de los bloques sigue siendo coherente: primero se gestionan errores de validación (Zod, duplicados, JWT) que son 4XX y no necesitan Slack, luego se comprueba si es 5XX para notificar, y finalmente se responde según si es operacional o genérico.

El cambio de 400 a 409 es semánticamente más preciso. Un 400 indica que la petición del cliente está mal formada (faltan campos, formato incorrecto), mientras que un 409 indica un conflicto con el estado actual del recurso. Borrar un albarán firmado no es un error de formato: la petición está bien construida, pero el recurso no permite esa operación porque ya está firmado.

## Respuestas a las preguntas socráticas

1. Si el 95% de los albaranes tienen `signed: false`, el índice `{ company: 1, signed: 1 }` tendría muy poca selectividad para esa consulta concreta. Cuando MongoDB usa un índice, busca reducir el conjunto de resultados rápidamente, pero si casi todos los documentos cumplen `signed: false`, el índice apenas filtra nada y termina recorriendo casi toda la colección igualmente. En ese escenario sería más útil un índice parcial (`partialFilterExpression: { signed: true }`) que solo indexe los firmados, que son la minoría, o simplemente confiar en el índice de `company` solo y filtrar `signed` en memoria, que con pocos documentos por compañía es suficiente.

2. Un error de validación Zod lo clasifico como operacional porque lo capturo explícitamente en el middleware de errores: compruebo si `err.name === 'ZodError'` y devuelvo un 400 con los detalles de los campos que fallaron. Devuelvo 400 y no 500 porque el error es del cliente (envió datos que no cumplen el esquema), no del servidor. Si un ZodError llegara al middleware sin capturar, aún así entraría por ese bloque porque chequeo el nombre del constructor. El 400 es correcto porque los errores de validación de entrada siempre son responsabilidad del cliente, y el formato de respuesta con el array de `errors` ayuda al frontend a saber exactamente qué campos corregir.

3. Sí, mi sistema lo rechaza. En `deliverynote.controller.js`, en la función `getDeliveryNote` (línea 107-109), el `findOne` filtra por `_id: req.params.id` **y** por `company: req.user.company`. Es decir, aunque el usuario de la compañía A conozca el ObjectId de un albarán de la compañía B, la query no va a devolver nada porque el campo `company` del albarán no coincide con el `company` del usuario autenticado. El resultado será `null`, y en la línea 115-117 se devuelve un 404 Not Found. Es la misma lógica en todos los controladores (client, project, deliverynote): siempre filtramos por la compañía del token, nunca exponemos datos cross-tenant.

4. La diferencia más relevante entre Node 20 y Node 22 para este proyecto es el soporte estable de `--watch`. En Node 20, `--watch` existe pero es experimental y tiene bugs con ESM, mientras que en Node 22 es estable y funciona bien para desarrollo. También está el `--env-file`: aunque existe desde Node 20.6+, en Node 22 es más robusto y soporta múltiples archivos `.env`. Aún así, nosotros usamos `dotenv` como paquete externo, que es más portable y no depende de la versión de Node. Otra diferencia es que Node 22 tiene mejor rendimiento del motor V8 y soporte nativo de `fetch` más completo, pero a nivel funcional para este proyecto la diferencia más práctica sería el `--watch` estable.

5. El test de `DELETE /signed` es un problema de cobertura de ramas y no solo de líneas porque en `deleteDeliveryNote` hay un `if (deliveryNote.signed)` que crea dos caminos de ejecución (branches): uno donde el albarán está firmado y otro donde no lo está. Sin ese test, la rama del `if` que devuelve el 409 nunca se ejecutaba, aunque la línea del `if` sí se visitaba (porque se evaluaba la condición, resultaba `false`, y se seguía adelante). La herramienta de Jest que muestra esto es `--coverage`, que genera un informe con columnas separadas para `% Stmts` (líneas), `% Branch` (ramas), `% Funcs` y `% Lines`. Antes de añadir el test, la cobertura de ramas del controlador estaría por debajo del 100% en ese bloque concreto aunque las líneas circundantes sí estuvieran cubiertas, porque esa rama del `if (signed)` jamás se tomaba.

## Proceso
Tiempo total invertido: 1.5 horas
Herramientas usadas: VS Code con Antigravity (IA integrada), terminal con npm test
Prompts a IA (si aplica, copia literal):
- "vale al final la defensa es un reto, el cual tendrás que hacer en una nueva branch en el proyecto de github..."
- Le pasé el enunciado completo del reto y le pedí que implementara los cambios

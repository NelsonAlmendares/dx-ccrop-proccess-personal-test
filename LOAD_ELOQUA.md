1. Crear Definición de Importación
   Este paso le dice a Eloqua qué datos vas a enviar, cómo se mapean y a dónde van.

Endpoint: POST /api/bulk/2.0/imports

Propósito: Creas una plantilla de importación reutilizable.

Cuerpo (Payload) JSON de ejemplo:

JSON

{
"name": "Mi Importacion de CDO de Clientes",
"updateRule": "always", // Opciones: "always", "ifNew", "ifExisting", "reject"
"dataRetentionDuration": "P1D", // Guarda datos en staging 1 día
"destination": "/customObjects/123", // ¡Importante! Este es el URI de tu CDO
"identifierFieldName": "EmailAddress", // El campo que Eloqua usa como llave única
"fields": {
"EmailAddress": "{{CustomObject[123].Field[456]}}",
"FirstName": "{{CustomObject[123].Field[457]}}",
"Company": "{{CustomObject[123].Field[458]}}"
},
"syncActions": [ // Opcional: Define acciones post-carga
{
"action": "setOnImport"
}
]
}
Resultado: Eloqua te devuelve una respuesta con un uri para esta definición (ej. /imports/55). Guarda este URI, es vital para el siguiente paso.

2. Cargar Datos a esa Definición (Staging)
   Ahora que tienes la plantilla (/imports/55), envías tus datos a esa plantilla. Los datos no van al CDO todavía, van a un área de "staging" (preparación) temporal.

Endpoint: POST /api/bulk/2.0{uri_de_la_definicion}/data

(Ejemplo: POST /api/bulk/2.0/imports/55/data)

Propósito: Subir el lote de datos que quieres importar.

Cuerpo (Payload) JSON de ejemplo:

Nota: Los nombres de campo (EmailAddress, FirstName) deben coincidir con lo que definiste en el mapeo fields del paso 1.

JSON

[
{
"EmailAddress": "juan.perez@email.com",
"FirstName": "Juan",
"Company": "Empresa A"
},
{
"EmailAddress": "maria.gomez@email.com",
"FirstName": "Maria",
"Company": "Empresa B"
}
]
Resultado: Eloqua responde con un 204 No Content si acepta los datos en el staging.

3. Sincronizar Datos (Ejecutar la Carga)
   Los datos están en staging. Ahora le das a Eloqua la orden de tomarlos y moverlos al CDO real, usando las reglas de la definición.

Endpoint: POST /api/bulk/2.0/syncs

Propósito: Iniciar el trabajo (job) que mueve los datos del staging al CDO.

Cuerpo (Payload) JSON de ejemplo:

JSON

{
"syncedInstanceUri": "/imports/55" // El URI de tu Definición de Importación (Paso 1)
}
Resultado: Eloqua crea el trabajo de sincronización y te devuelve una respuesta con un uri para este trabajo específico (ej. /syncs/88). Guarda este URI.

4. Monitorear Carga
   Ahora usas el URI del trabajo de sincronización (del Paso 3) para ver si terminó, si falló o si sigue en proceso.

Endpoint: GET /api/bulk/2.0{uri_del_sync}

(Ejemplo: GET /api/bulk/2.0/syncs/88)

Propósito: Consultar el estado del trabajo.

Respuesta JSON de ejemplo (Estado: Éxito):

JSON

{
"syncedInstanceUri": "/imports/55",
"status": "success", // Estados comunes: "pending", "active", "success", "warning", "error"
"totalRecords": 2,
"successfullySyncedRecords": 2,
"failedSyncedRecords": 0,
"createdAt": "2025-11-12T20:45:00.000Z",
"syncedAt": "2025-11-12T20:45:30.000Z"
}
Si el estado es warning o error: Debes hacer una llamada adicional para ver qué salió mal:

Endpoint de Logs: GET /api/bulk/2.0/syncs/88/logs

Esto te devolverá un detalle de los registros que fallaron y la razón (ej. "Invalid data type", "Field length exceeded").
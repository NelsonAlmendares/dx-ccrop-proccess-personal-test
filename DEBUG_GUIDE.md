# Guía de Debug - Comandos cURL

Esta guía explica cómo usar los comandos cURL que se muestran en los logs para hacer debug de las peticiones HTTP a Eloqua.

## 🔍 Logs de Debug

Cuando ejecutes el proceso de carga, verás logs con comandos cURL equivalentes para cada petición HTTP:

```
[DEBUG] curl -X GET 'https://secure.p01.eloqua.com/API/REST/2.0/api/bulk/2.0/customObjects/850/fields' \
  -H 'Authorization: Basic base64credentials'
```

## 📋 Tipos de Peticiones

### 1. GET Custom Object Fields

**Obtiene los campos del Custom Object**

```bash
curl -X GET 'https://secure.p01.eloqua.com/API/REST/2.0/api/bulk/2.0/customObjects/850/fields' \
  -H 'Authorization: Basic YmFzZTY0Y3JlZGVudGlhbHM='
```

**Respuesta esperada:**
```json
{
  "items": [
    {
      "name": "Email1",
      "internalName": "Email1",
      "dataType": "text",
      "uri": "/customObjects/850/fields/1001"
    },
    ...
  ]
}
```

### 2. POST Create Import Definition

**Crea la definición de importación**

```bash
curl -X POST 'https://secure.p01.eloqua.com/API/REST/2.0/api/bulk/2.0/customObjects/850/imports' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Basic YmFzZTY0Y3JlZGVudGlhbHM=' \
  -d '{
    "name": "CCROP_FHA_Import_1234567890",
    "fields": {
      "Email1": "{{CustomObject[850].Field[1001]}}",
      "Creditos1": "{{CustomObject[850].Field[1002]}}"
    },
    "identifierFieldName": "Email1",
    "updateRule": "always",
    "dataRetentionDuration": "P1D",
    "isSyncTriggeredOnImport": false
  }'
```

**Respuesta esperada:**
```json
{
  "uri": "/customObjects/850/imports/12345",
  "name": "CCROP_FHA_Import_1234567890",
  "createdAt": "2025-11-12T20:00:00.000Z"
}
```

### 3. POST Upload Data

**Sube los datos al staging**

```bash
curl -X POST 'https://secure.p01.eloqua.com/API/REST/2.0/api/bulk/2.0/customObjects/850/imports/12345/data' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Basic YmFzZTY0Y3JlZGVudGlhbHM=' \
  -d '[
    {
      "Email1": "test@test.com",
      "Creditos1": "AFUL-66",
      "Deudor1": "Juan Perez"
    }
  ]'
```

**Respuesta esperada:** `204 No Content`

### 4. POST Start Sync

**Inicia la sincronización**

```bash
curl -X POST 'https://secure.p01.eloqua.com/API/REST/2.0/api/bulk/2.0/syncs' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Basic YmFzZTY0Y3JlZGVudGlhbHM=' \
  -d '{
    "syncedInstanceUri": "/customObjects/850/imports/12345"
  }'
```

**Respuesta esperada:**
```json
{
  "uri": "/syncs/67890",
  "status": "pending",
  "syncedInstanceUri": "/customObjects/850/imports/12345",
  "createdAt": "2025-11-12T20:01:00.000Z"
}
```

### 5. GET Monitor Sync

**Monitorea el estado de la sincronización**

```bash
curl -X GET 'https://secure.p01.eloqua.com/API/REST/2.0/api/bulk/2.0/syncs/67890' \
  -H 'Authorization: Basic YmFzZTY0Y3JlZGVudGlhbHM='
```

**Respuesta esperada:**
```json
{
  "uri": "/syncs/67890",
  "status": "success",
  "totalRecords": 25,
  "successfullySyncedRecords": 25,
  "failedSyncedRecords": 0,
  "syncedAt": "2025-11-12T20:01:30.000Z"
}
```

## 🔐 Credenciales

Las credenciales en los logs están en formato Base64. Para decodificarlas:

```bash
echo "YmFzZTY0Y3JlZGVudGlhbHM=" | base64 -d
```

Para generar nuevas credenciales:

```bash
echo -n "USUARIO:PASSWORD" | base64
```

## 🐛 Troubleshooting

### Error 401 Unauthorized

**Problema:** Credenciales incorrectas o servidor incorrecto

**Solución:**
1. Verifica tu `ELOQUA_BASE_URL` en `.env`
2. Verifica `ELOQUA_USER` y `ELOQUA_PASSWORD`
3. Asegúrate de usar el servidor correcto (p01, p04, etc.)

**Cómo verificar:**
```bash
# Copia el curl del log y ejecútalo manualmente
curl -X GET 'https://secure.p01.eloqua.com/API/REST/2.0/api/bulk/2.0/customObjects/850/fields' \
  -H 'Authorization: Basic TU9DSUFMX0NSRURFTlRJQUxT' \
  -v
```

### Error 404 Not Found

**Problema:** Custom Object ID incorrecto o no existe

**Solución:**
1. Verifica que el Custom Object existe en Eloqua
2. Verifica el ID en `.env` (850 para FHA, 851 para Hipoteca)

**Cómo listar Custom Objects:**
```bash
curl -X GET 'https://secure.p01.eloqua.com/API/REST/2.0/assets/customObjects' \
  -H 'Authorization: Basic TU9DSUFMX0NSRURFTlRJQUxT'
```

### Error 400 Bad Request

**Problema:** Formato de datos incorrecto en el payload

**Solución:**
1. Revisa el payload JSON en el log
2. Verifica que el mapeo de campos sea correcto
3. Asegúrate de que los Field IDs existan

**Cómo verificar campos:**
```bash
curl -X GET 'https://secure.p01.eloqua.com/API/REST/2.0/api/bulk/2.0/customObjects/850/fields' \
  -H 'Authorization: Basic TU9DSUFMX0NSRURFTlRJQUxT'
```

### Sync Status = "error"

**Problema:** Error durante la sincronización

**Solución:**
1. Revisa los logs del sync:
```bash
curl -X GET 'https://secure.p01.eloqua.com/API/REST/2.0/api/bulk/2.0/syncs/67890/logs' \
  -H 'Authorization: Basic TU9DSUFMX0NSRURFTlRJQUxT'
```

2. Los logs te dirán qué registros fallaron y por qué

## 📊 Ejemplo Completo de Debug

```bash
# 1. Ejecutar el proceso
npm run load:fha 850

# 2. Si hay error, copiar el curl del log y ejecutarlo manualmente
curl -X GET 'https://secure.p01.eloqua.com/API/REST/2.0/api/bulk/2.0/customObjects/850/fields' \
  -H 'Authorization: Basic BASE64CREDS' \
  -v

# 3. Revisar la respuesta completa con -v (verbose)
# Esto mostrará headers, status code, y body completo

# 4. Si el status code es correcto pero el body tiene error,
# el problema está en el servidor de Eloqua

# 5. Si el status code es 401/403, el problema son las credenciales

# 6. Si el status code es 404, el problema es el endpoint o ID
```

## 💡 Tips

1. **Usa `-v` (verbose)** para ver todos los detalles de la petición:
   ```bash
   curl -v -X GET '...'
   ```

2. **Usa `jq` para formatear JSON**:
   ```bash
   curl ... | jq '.'
   ```

3. **Guarda la respuesta en un archivo**:
   ```bash
   curl ... > response.json
   ```

4. **Revisa headers de respuesta**:
   ```bash
   curl -I ...
   ```

5. **Timeout personalizado**:
   ```bash
   curl --max-time 30 ...
   ```

## 🔍 Variables de Entorno

Para facilitar el debug, puedes exportar variables:

```bash
# Exportar credenciales
export ELOQUA_CREDS=$(echo -n "USER:PASS" | base64)
export ELOQUA_BASE="https://secure.p01.eloqua.com/API/REST/2.0"
export CDO_ID="850"

# Usar en curl
curl -X GET "$ELOQUA_BASE/api/bulk/2.0/customObjects/$CDO_ID/fields" \
  -H "Authorization: Basic $ELOQUA_CREDS"
```

## 📝 Niveles de Log

- **ERROR** - Errores críticos
- **WARN** - Advertencias
- **LOG** - Información general
- **DEBUG** - Comandos cURL y detalles técnicos
- **VERBOSE** - Logs muy detallados (monitoreo repetitivo)

Para ver todos los logs, ejecuta con el logger configurado (ya está habilitado por defecto).

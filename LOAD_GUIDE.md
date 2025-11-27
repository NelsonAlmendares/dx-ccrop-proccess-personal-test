# Guía Rápida: Cargar Datos a Eloqua

Esta guía explica cómo ejecutar el proceso completo de descarga de APEX y carga a Eloqua.

## 🚀 Configuración

Los Custom Object IDs ya están configurados en `.env`:
- **FHA**: 850
- **HIPOTECA**: 851

## 📊 Proceso Automático

El sistema ejecuta automáticamente:
1. ✅ Descarga pool de APEX (estado 0)
2. ✅ **Actualiza estado a 1** (para evitar duplicados)
3. ✅ Mapea datos al formato Eloqua
4. ✅ Crea definición de importación
5. ✅ Sube datos a staging
6. ✅ Inicia sincronización
7. ✅ Monitorea progreso (cada 2s, máx 60s)
8. ✅ **Actualiza estado a 2** (solo si es exitoso o warning)

### Estados de Procesamiento

- **Estado 0**: Registros nuevos, listos para procesar
- **Estado 1**: Registros obtenidos/en proceso (evita duplicados)
- **Estado 2**: Registros procesados exitosamente en Eloqua

**Nota importante:** Si el sync falla, los registros quedan en estado 1 para poder reintentarlo.

## 🔥 Opción 1: Endpoints HTTP (Recomendado para Producción)

### Iniciar el servidor:
```bash
npm run start:dev
```

### Cargar solo FHA:
```bash
curl -X POST http://localhost:3000/integration/load/fha
```

### Cargar solo Hipoteca:
```bash
curl -X POST http://localhost:3000/integration/load/hipoteca
```

### Cargar ambos pools:
```bash
curl -X POST http://localhost:3000/integration/load/all
```

## ⚡ Opción 2: CLI (Recomendado para Testing)

### Cargar solo FHA:
```bash
npm run load:fha 850
```

### Cargar solo Hipoteca:
```bash
npm run load:hipoteca 851
```

### Cargar ambos pools:
```bash
npm run load:all 850 851
```

## 📈 Respuesta Exitosa

```json
{
  "poolType": "fha",
  "recordsProcessed": 25,
  "importDefinitionUri": "/customObjects/850/imports/12345",
  "syncJobUri": "/syncs/67890",
  "syncStatus": {
    "uri": "/syncs/67890",
    "status": "success",
    "totalRecords": 25,
    "successfullySyncedRecords": 25,
    "failedSyncedRecords": 0
  }
}
```

## ❌ Manejo de Errores

### Si no hay datos en el pool:
```json
{
  "poolType": "fha",
  "recordsProcessed": 0,
  "importDefinitionUri": null,
  "syncJobUri": null,
  "syncStatus": null
}
```

### Si falla la sincronización:
- ✅ El estado se actualiza a 1 (datos obtenidos)
- ❌ El estado NO se actualiza a 2 (no procesados)
- ❌ Se lanza un error con detalles
- ✅ Los datos quedan en estado 1 para poder reintentarlo

### Si hay advertencias (warning):
- ✅ El estado se actualiza a 2 (procesado)
- ⚠️ Se muestra log con registros exitosos y fallidos
- ✅ El proceso se considera exitoso

## 🔁 Carga Paralela (Ambos Pools)

Respuesta con ambos pools:
```json
{
  "fha": {
    "poolType": "fha",
    "recordsProcessed": 25,
    "syncStatus": { "status": "success" }
  },
  "hipoteca": {
    "poolType": "hipoteca",
    "recordsProcessed": 30,
    "syncStatus": { "status": "success" }
  }
}
```

Si un pool falla:
```json
{
  "fha": {
    "poolType": "fha",
    "recordsProcessed": 25,
    "syncStatus": { "status": "success" }
  },
  "hipoteca": {
    "error": "Sync failed with status: error"
  }
}
```

## 🛠️ Troubleshooting

### Error: No hay datos para procesar
- ✅ Verifica que existan registros con estado 0 en APEX
- ✅ Verifica que los registros tengan email válido

### Error: Sync failed
- ✅ Revisa los logs de Eloqua para ver detalles
- ✅ Verifica que el Custom Object ID sea correcto
- ✅ Verifica credenciales de Eloqua en `.env`

### Error: Timeout
- ✅ El sync está tardando más de 60 segundos
- ✅ Revisa el estado manualmente en Eloqua
- ✅ Considera aumentar `maxAttempts` en `integration.service.ts:406`

## 📝 Logs

El sistema genera logs detallados:
```
[IntegrationService] Iniciando proceso completo para fha -> Eloqua CDO 850
[IntegrationService] Creando definición de importación: CCROP_FHA_Import_1234567890
[IntegrationService] Definición creada: /customObjects/850/imports/12345
[IntegrationService] Subiendo 25 registros a /customObjects/850/imports/12345
[IntegrationService] Datos subidos exitosamente a staging
[IntegrationService] Iniciando sincronización para /customObjects/850/imports/12345
[IntegrationService] Sync job creado: /syncs/67890
[IntegrationService] Monitoreando sync: /syncs/67890
[IntegrationService] Estado del sync: success
[PoolService] Actualizando estado a 1 para 25 registros de fha
```

## 🔐 Variables de Entorno Requeridas

```env
# Eloqua
ELOQUA_USER=BANCOGTCONTINENTAL\\luis.cifuentes
ELOQUA_PASSWORD=S*$Y+$*3NG3rdak
ELOQUA_BASE_URL=https://secure.p01.eloqua.com/API/REST/2.0
ELOQUA_CUSTOM_OBJECT_FHA=850
ELOQUA_CUSTOM_OBJECT_HIPOTECA=851

# CCROP API
CCROP_BASE_URL=https://g2c0586b3c2559e-gtc.adb.us-ashburn-1.oraclecloudapps.com
CCROP_POOL_FHA_PATH=/ords/ccrop/pool/fha
CCROP_POOL_HIPOTECA_PATH=/ords/ccrop/pool/hipoteca
CCROP_STATE_FHA_PATH=/ords/ccrop/state/fha
CCROP_STATE_HIPOTECA_PATH=/ords/ccrop/state/hipoteca
```

## 🎯 Uso Recomendado

### En Desarrollo/Testing:
```bash
npm run load:fha 850
```

### En Producción (API):
```bash
curl -X POST http://localhost:3000/integration/load/fha
```

### Con Cron Job Automatizado (Recomendado para Producción):
```bash
# El cron job está integrado en la aplicación y se ejecuta cada 30 segundos
npm run start:prod
```

Configuración en `.env`:
```env
CRON_ENABLED=true
CRON_POOL_FHA_ENABLED=true
CRON_POOL_HIPOTECA_ENABLED=true
```

## ⏰ Cron Job Automatizado

El sistema incluye un cron job integrado que procesa automáticamente los pools cada 30 segundos.

### Características:

- ✅ Ejecuta cada 30 segundos automáticamente
- ✅ Previene ejecuciones concurrentes
- ✅ Configurable por pool (FHA, Hipoteca, o ambos)
- ✅ Procesa múltiples pools en paralelo
- ✅ Manejo robusto de errores (si un pool falla, el otro continúa)
- ✅ Logs detallados con resumen de resultados

### Configuración:

Edita `.env` para controlar el comportamiento del cron job:

```env
# Habilitar/deshabilitar el cron job completamente
CRON_ENABLED=true

# Habilitar/deshabilitar pools individuales
CRON_POOL_FHA_ENABLED=true
CRON_POOL_HIPOTECA_ENABLED=true
```

### Uso:

```bash
# En desarrollo (con hot-reload)
npm run start:dev

# En producción
npm run start:prod
```

El cron job se iniciará automáticamente y procesará los pools configurados cada 30 segundos.

### Logs del Cron Job:

```
[SchedulerService] 🕒 Iniciando cron job de sincronización...
[SchedulerService] 📊 Procesando pool FHA...
[IntegrationService] Iniciando proceso completo para fha -> Eloqua CDO 850
...
[SchedulerService] ✅ FHA completado: 25 registros procesados (success)
[SchedulerService] ==================================================
[SchedulerService] 📊 Resumen de Cron Job:
[SchedulerService]    Total pools procesados: 2
[SchedulerService]    ✅ Exitosos: 2
[SchedulerService]    ❌ Fallidos: 0
[SchedulerService]    • FHA: 25 registros (success)
[SchedulerService]    • HIPOTECA: 30 registros (success)
[SchedulerService] ==================================================
```

### Prevención de Duplicados:

El cron job utiliza el sistema de estados (0→1→2) para prevenir duplicados:
- Si el cron se ejecuta mientras hay un proceso en curso, **se salta esa iteración**
- Los registros se marcan como estado 1 inmediatamente al descargarlos
- Solo se procesan registros en estado 0 (nuevos)

### Ejecución Manual del Cron Job:

Para probar el cron job sin esperar, puedes ejecutarlo manualmente:

```typescript
// Desde un endpoint o CLI
await schedulerService.runManually();
```

### Desactivar el Cron Job:

Si necesitas desactivar el cron job temporalmente (para mantenimiento, debugging, etc.):

```env
CRON_ENABLED=false
```

O deshabilita pools individuales:

```env
CRON_POOL_FHA_ENABLED=false
CRON_POOL_HIPOTECA_ENABLED=true  # Solo Hipoteca seguirá procesándose
```

## 📊 Monitoreo

Para verificar el estado de un sync en Eloqua:
```bash
curl -X GET https://secure.p01.eloqua.com/API/REST/2.0/syncs/{syncId} \
  -H "Authorization: Basic {base64_credentials}"
```

Para ver logs de errores de un sync:
```bash
curl -X GET https://secure.p01.eloqua.com/API/REST/2.0/syncs/{syncId}/logs \
  -H "Authorization: Basic {base64_credentials}"
```

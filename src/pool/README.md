# Módulo de Pool Processing (CCROP)

Este módulo proporciona funcionalidad para procesar pools de datos de FHA e Hipoteca, extrayendo IDs y actualizando estados automáticamente.

## Características

- ✅ Implementado siguiendo TDD (Test-Driven Development)
- ✅ Cobertura completa de tests (24 tests)
- ✅ Integración con módulo de autenticación OAuth
- ✅ Procesamiento automático de pools
- ✅ Logger integrado para debugging
- ✅ Manejo robusto de errores

## Flujo de Procesamiento

El módulo sigue este flujo automático:

1. **Obtener Token OAuth** - Se autentica usando el módulo de auth
2. **Leer Pool de Datos** - Obtiene datos de `/pool/fha` o `/pool/hipoteca`
3. **Extraer IDs** - Extrae todos los IDs del JSON recibido
4. **Actualizar Estado** - Envía los IDs a `/state/fha` o `/state/hipoteca` con `state: 1`

## Configuración

Las siguientes variables de entorno deben estar configuradas en tu archivo `.env`:

```env
CCROP_BASE_URL=https://g2c0586b3c2559e-gtc.adb.us-ashburn-1.oraclecloudapps.com
CCROP_POOL_FHA_PATH=/ords/ccrop/pool/fha
CCROP_POOL_HIPOTECA_PATH=/ords/ccrop/pool/hipoteca
CCROP_STATE_FHA_PATH=/ords/ccrop/state/fha
CCROP_STATE_HIPOTECA_PATH=/ords/ccrop/state/hipoteca
```

## Endpoints REST

### 1. Procesar Pool FHA

Obtiene datos del pool FHA, extrae IDs y actualiza su estado a 1.

```bash
POST http://localhost:3000/pool/process/fha
```

**Respuesta:**
```json
{
  "poolType": "fha",
  "idsProcessed": [33, 34, 35],
  "updateResponse": {
    "success": true,
    "updated": 3
  }
}
```

### 2. Procesar Pool Hipoteca

Obtiene datos del pool Hipoteca, extrae IDs y actualiza su estado a 1.

```bash
POST http://localhost:3000/pool/process/hipoteca
```

**Respuesta:**
```json
{
  "poolType": "hipoteca",
  "idsProcessed": [36, 37],
  "updateResponse": {
    "success": true,
    "updated": 2
  }
}
```

### 3. Procesar Todos los Pools

Procesa ambos pools (FHA e Hipoteca) en secuencia.

```bash
POST http://localhost:3000/pool/process/all
```

**Respuesta:**
```json
{
  "fha": {
    "poolType": "fha",
    "idsProcessed": [33, 34, 35],
    "updateResponse": { "success": true, "updated": 3 }
  },
  "hipoteca": {
    "poolType": "hipoteca",
    "idsProcessed": [36, 37],
    "updateResponse": { "success": true, "updated": 2 }
  }
}
```

### 4. Obtener Datos del Pool FHA (Sin Procesar)

Obtiene los datos sin actualizar estado.

```bash
GET http://localhost:3000/pool/fha
```

**Respuesta:**
```json
{
  "items": [
    { "id": 33, "name": "Item 1", "status": 0 },
    { "id": 34, "name": "Item 2", "status": 0 }
  ]
}
```

### 5. Obtener Datos del Pool Hipoteca (Sin Procesar)

```bash
GET http://localhost:3000/pool/hipoteca
```

## Uso Programático

### Inyección del Servicio

```typescript
import { Injectable } from '@nestjs/common';
import { PoolService } from './pool/pool.service';

@Injectable()
export class MyService {
  constructor(private readonly poolService: PoolService) {}

  async processData() {
    // Procesar pool completo (obtener + actualizar)
    const result = await this.poolService.processPool('fha');
    console.log(`Procesados ${result.idsProcessed.length} IDs`);

    // O hacer operaciones individuales
    const poolData = await this.poolService.getPoolData('hipoteca');
    const ids = this.poolService.extractIds(poolData);
    await this.poolService.updateState('hipoteca', ids, 1);
  }
}
```

### Métodos Disponibles

#### `processPool(poolType: PoolType)`
Procesa un pool completo (obtiene, extrae IDs y actualiza estado).

```typescript
const result = await poolService.processPool('fha');
// result = { poolType: 'fha', idsProcessed: [33, 34], updateResponse: {...} }
```

#### `getPoolData(poolType: PoolType)`
Obtiene los datos del pool.

```typescript
const poolData = await poolService.getPoolData('fha');
// poolData = { items: [{id: 33, ...}, {id: 34, ...}] }
```

#### `extractIds(poolData: PoolData)`
Extrae los IDs de los datos del pool.

```typescript
const ids = poolService.extractIds(poolData);
// ids = [33, 34, 35]
```

#### `updateState(poolType: PoolType, ids: number[], state: number)`
Actualiza el estado de los IDs especificados.

```typescript
await poolService.updateState('fha', [33, 34], 1);
// Actualiza los IDs 33 y 34 a estado 1
```

## Estructura del Módulo

```
src/pool/
├── pool.module.ts          # Módulo principal
├── pool.service.ts         # Servicio con lógica de procesamiento
├── pool.service.spec.ts    # Tests del servicio (18 tests)
├── pool.controller.ts      # Controller REST
├── pool.controller.spec.ts # Tests del controller (6 tests)
├── index.ts                # Barrel exports
└── README.md               # Esta documentación
```

## Testing

Ejecutar tests del módulo:

```bash
# Tests del módulo pool
npm run test -- src/pool

# Tests con coverage
npm run test:cov -- src/pool

# Tests en watch mode
npm run test:watch -- src/pool
```

**Cobertura de Tests:** 24 tests pasando ✓

## Interfaces y Tipos

### `PoolType`
```typescript
type PoolType = 'fha' | 'hipoteca';
```

### `PoolData`
```typescript
interface PoolData {
  items?: Array<{ id: number; [key: string]: any }>;
  [key: string]: any;
}
```

### `StateUpdateRequest`
```typescript
interface StateUpdateRequest {
  ids: number[];
  state: number;
}
```

### `ProcessPoolResult`
```typescript
interface ProcessPoolResult {
  poolType: PoolType;
  idsProcessed: number[];
  updateResponse: any;
}
```

## Manejo de Errores

El servicio lanza errores en los siguientes casos:
- Tipo de pool inválido (debe ser 'fha' o 'hipoteca')
- Fallo en la autenticación OAuth
- Error al obtener datos del pool
- Error al actualizar estado
- Problemas de red

Ejemplo de manejo de errores:

```typescript
try {
  const result = await poolService.processPool('fha');
  console.log(`Éxito: ${result.idsProcessed.length} IDs procesados`);
} catch (error) {
  console.error('Error procesando pool:', error.message);
  // Implementar lógica de retry o notificación
}
```

## Logs

El servicio incluye logging detallado:
- ✓ Log al iniciar procesamiento de pool
- ✓ Log al obtener datos del pool
- ✓ Log al extraer IDs
- ✓ Log al actualizar estado
- ✗ Log de errores con detalles completos

Busca logs con el prefijo `[PoolService]` o `[PoolController]` en la consola.

## Casos Especiales

### Pool Vacío
Si el pool no tiene items, el servicio retorna:
```json
{
  "poolType": "fha",
  "idsProcessed": [],
  "updateResponse": null
}
```

El estado NO se actualiza cuando el pool está vacío.

### Autenticación Automática
El módulo obtiene automáticamente un token OAuth antes de cada petición, no es necesario manejarlo manualmente.

## Ejemplo Completo con cURL

```bash
# 1. Procesar pool de FHA
curl -X POST http://localhost:3000/pool/process/fha

# 2. Procesar pool de Hipoteca
curl -X POST http://localhost:3000/pool/process/hipoteca

# 3. Procesar ambos pools
curl -X POST http://localhost:3000/pool/process/all

# 4. Solo consultar datos (sin actualizar)
curl http://localhost:3000/pool/fha
curl http://localhost:3000/pool/hipoteca
```

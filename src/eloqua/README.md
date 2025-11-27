# Módulo de Oracle Eloqua

Este módulo proporciona funcionalidad para crear Custom Objects en Oracle Eloqua basados en las definiciones de los pools de FHA e Hipoteca.

## Características

- ✅ Implementado siguiendo TDD (Test-Driven Development)
- ✅ Cobertura completa de tests (20 tests)
- ✅ Autenticación Basic Auth con Oracle Eloqua
- ✅ Definiciones de Custom Objects basadas en archivos JSON
- ✅ Logger integrado para debugging
- ✅ Manejo robusto de errores

## Configuración

### Variables de Entorno

Las siguientes variables deben estar configuradas en tu archivo `.env`:

```env
ELOQUA_USER=BANCOGTCONTINENTAL\\luis.cifuentes
ELOQUA_PASSWORD=S*$Y+$*3NG3rdak
ELOQUA_BASE_URL=https://secure.p01.eloqua.com/API/REST/2.0
ELOQUA_FOLDER_ID=18520
```

**Nota:** El usuario de Eloqua debe tener el formato `SITE\\username`

### Archivos de Definición

Los Custom Objects se definen en archivos JSON en la raíz del proyecto:

- `CCROP_FHA.json` - Definición para préstamos FHA
- `CCROP_HIPOTECAS.json` - Definición para hipotecas

## Estructura de Definición de Custom Object

```json
{
  "name": "CCROP_FHA",
  "displayName": "CCROP - FHA Loans",
  "description": "Custom object for tracking FHA loan applications from CCROP system.",
  "folderId": "18520",
  "identifierFieldName": "Email1",
  "fields": [
    {
      "name": "Email1",
      "displayName": "Email Address",
      "dataType": "text",
      "internalName": "Email1"
    },
    {
      "name": "CCROP_ID1",
      "displayName": "CCROP ID",
      "dataType": "number",
      "internalName": "CCROP_ID1"
    }
    // ... más campos
  ]
}
```

### Tipos de Datos Soportados por Eloqua

| Data Type | Descripción | Max Length |
|-----------|-------------|------------|
| `text` | Texto simple | 250 caracteres |
| `largeText` | Texto largo | 32,000 caracteres |
| `date` | Fecha y hora | - |
| `number` | Número entero positivo | - |
| `numeric` | Número decimal (4 dígitos) | - |

## Endpoints REST

### 1. Crear Custom Object FHA

Crea el Custom Object para préstamos FHA en Eloqua.

```bash
POST http://localhost:3000/eloqua/custom-object/fha
```

**Respuesta:**
```json
{
  "poolType": "fha",
  "customObjectId": "123",
  "customObjectName": "CCROP_FHA",
  "response": {
    "id": "123",
    "name": "CCROP_FHA",
    "createdAt": "2025-01-12T10:00:00Z",
    "updatedAt": "2025-01-12T10:00:00Z"
  }
}
```

### 2. Crear Custom Object Hipoteca

Crea el Custom Object para hipotecas en Eloqua.

```bash
POST http://localhost:3000/eloqua/custom-object/hipoteca
```

**Respuesta:**
```json
{
  "poolType": "hipoteca",
  "customObjectId": "456",
  "customObjectName": "CCROP_HIPOTECAS",
  "response": {
    "id": "456",
    "name": "CCROP_HIPOTECAS",
    "createdAt": "2025-01-12T10:00:00Z",
    "updatedAt": "2025-01-12T10:00:00Z"
  }
}
```

### 3. Crear Todos los Custom Objects

Crea ambos Custom Objects (FHA e Hipoteca) en secuencia.

```bash
POST http://localhost:3000/eloqua/custom-object/all
```

**Respuesta:**
```json
{
  "fha": {
    "poolType": "fha",
    "customObjectId": "123",
    "customObjectName": "CCROP_FHA",
    "response": { ... }
  },
  "hipoteca": {
    "poolType": "hipoteca",
    "customObjectId": "456",
    "customObjectName": "CCROP_HIPOTECAS",
    "response": { ... }
  }
}
```

### 4. Obtener Definición FHA (Sin Crear)

Obtiene la definición del Custom Object sin crearlo en Eloqua.

```bash
GET http://localhost:3000/eloqua/definition/fha
```

**Respuesta:**
```json
{
  "name": "CCROP_FHA",
  "displayName": "CCROP - FHA Loans",
  "description": "...",
  "folderId": "18520",
  "identifierFieldName": "Email1",
  "fields": [...]
}
```

### 5. Obtener Definición Hipoteca (Sin Crear)

```bash
GET http://localhost:3000/eloqua/definition/hipoteca
```

## Uso Programático

### Inyección del Servicio

```typescript
import { Injectable } from '@nestjs/common';
import { EloquaService } from './eloqua/eloqua.service';

@Injectable()
export class MyService {
  constructor(private readonly eloquaService: EloquaService) {}

  async setupEloqua() {
    // Crear custom object para FHA
    const fhaResult = await this.eloquaService.createCustomObjectForPool('fha');
    console.log(`Custom Object FHA creado: ${fhaResult.customObjectId}`);

    // Crear custom object para Hipoteca
    const hipotecaResult = await this.eloquaService.createCustomObjectForPool('hipoteca');
    console.log(`Custom Object Hipoteca creado: ${hipotecaResult.customObjectId}`);
  }
}
```

### Métodos Disponibles

#### `createCustomObject(definition: CustomObjectDefinition)`
Crea un Custom Object en Eloqua con la definición especificada.

```typescript
const definition = {
  name: 'MY_CUSTOM_OBJECT',
  displayName: 'My Custom Object',
  description: 'Description',
  folderId: '18520',
  identifierFieldName: 'Email1',
  fields: [...]
};

const response = await eloquaService.createCustomObject(definition);
// response = { id: '123', name: 'MY_CUSTOM_OBJECT', ... }
```

#### `loadCustomObjectDefinition(poolType: PoolType)`
Carga la definición desde el archivo JSON correspondiente.

```typescript
const definition = eloquaService.loadCustomObjectDefinition('fha');
// definition = contenido de CCROP_FHA.json
```

#### `createCustomObjectForPool(poolType: PoolType)`
Crea un Custom Object para el pool especificado (carga definición + crea).

```typescript
const result = await eloquaService.createCustomObjectForPool('fha');
// result = { poolType: 'fha', customObjectId: '123', ... }
```

#### `createAllCustomObjects()`
Crea ambos Custom Objects en secuencia.

```typescript
const results = await eloquaService.createAllCustomObjects();
// results = { fha: {...}, hipoteca: {...} }
```

## Campos Predefinidos

### Custom Object FHA (`CCROP_FHA.json`)

| Campo | Tipo | Descripción |
|-------|------|-------------|
| Email1 | text | Email (identificador) |
| CCROP_ID1 | number | ID del sistema CCROP |
| FirstName1 | text | Nombre |
| LastName1 | text | Apellido |
| LoanAmount1 | numeric | Monto del préstamo |
| InterestRate1 | numeric | Tasa de interés |
| ApplicationDate1 | date | Fecha de solicitud |
| Status1 | text | Estado |
| PropertyAddress1 | text | Dirección de propiedad |
| PropertyValue1 | numeric | Valor de propiedad |
| DownPayment1 | numeric | Enganche |
| CreditScore1 | number | Puntaje crediticio |
| MonthlyIncome1 | numeric | Ingreso mensual |
| PhoneNumber1 | text | Teléfono |
| LoanTerm1 | number | Plazo del préstamo (meses) |
| ProcessedDate1 | date | Fecha de procesamiento |
| Notes1 | largeText | Notas |

### Custom Object Hipoteca (`CCROP_HIPOTECAS.json`)

Incluye los mismos campos que FHA, más:

| Campo | Tipo | Descripción |
|-------|------|-------------|
| MortgageType1 | text | Tipo de hipoteca |

## Estructura del Módulo

```
src/eloqua/
├── eloqua.module.ts          # Módulo principal
├── eloqua.service.ts         # Servicio de Eloqua
├── eloqua.service.spec.ts    # Tests del servicio (13 tests)
├── eloqua.controller.ts      # Controller REST
├── eloqua.controller.spec.ts # Tests del controller (7 tests)
├── index.ts                  # Barrel exports
└── README.md                 # Esta documentación

Raíz del proyecto:
├── CCROP_FHA.json           # Definición Custom Object FHA
└── CCROP_HIPOTECAS.json     # Definición Custom Object Hipoteca
```

## Testing

Ejecutar tests del módulo:

```bash
# Tests del módulo eloqua
npm run test -- src/eloqua

# Tests con coverage
npm run test:cov -- src/eloqua

# Tests en watch mode
npm run test:watch -- src/eloqua
```

**Cobertura de Tests:** 20 tests pasando ✓

## Autenticación

El servicio utiliza **Basic Authentication** con las credenciales configuradas en `.env`:

```
Authorization: Basic <base64(ELOQUA_USER:ELOQUA_PASSWORD)>
```

Ejemplo:
```
Usuario: BANCOGTCONTINENTAL\luis.cifuentes
Password: S*$Y+$*3NG3rdak
Base64: QkFOQ09HVENPTlRJTkVOVEFMXGx1aXMuY2lmdWVudGVzOlMqJFkrJCozTkczZXJkYWs=
```

## Manejo de Errores

El servicio lanza errores en los siguientes casos:
- Tipo de pool inválido (debe ser 'fha' o 'hipoteca')
- Archivo de definición no encontrado
- Error al parsear JSON de definición
- Fallo en la autenticación con Eloqua
- Error al crear Custom Object en Eloqua
- Problemas de red

Ejemplo de manejo de errores:

```typescript
try {
  const result = await eloquaService.createCustomObjectForPool('fha');
  console.log(`Éxito: Custom Object ${result.customObjectName} creado`);
} catch (error) {
  console.error('Error creando Custom Object:', error.message);
  // Implementar lógica de retry o notificación
}
```

## Logs

El servicio incluye logging detallado:
- ✓ Log al cargar definición desde archivo
- ✓ Log al crear Custom Object
- ✓ Log al completar creación exitosamente
- ✗ Log de errores con detalles de respuesta de Eloqua

Busca logs con el prefijo `[EloquaService]` o `[EloquaController]` en la consola.

## Ejemplo Completo con cURL

```bash
# 1. Ver definición de FHA sin crear
curl http://localhost:3000/eloqua/definition/fha

# 2. Ver definición de Hipoteca sin crear
curl http://localhost:3000/eloqua/definition/hipoteca

# 3. Crear Custom Object FHA
curl -X POST http://localhost:3000/eloqua/custom-object/fha

# 4. Crear Custom Object Hipoteca
curl -X POST http://localhost:3000/eloqua/custom-object/hipoteca

# 5. Crear ambos Custom Objects
curl -X POST http://localhost:3000/eloqua/custom-object/all
```

## Integración con Otros Módulos

Este módulo puede integrarse con el **Pool Module** para:
1. Procesar pools de FHA/Hipoteca
2. Obtener datos reales de los pools
3. Mapear datos del pool a los campos del Custom Object
4. Insertar datos en Eloqua

Ejemplo de integración:

```typescript
@Injectable()
export class IntegrationService {
  constructor(
    private readonly poolService: PoolService,
    private readonly eloquaService: EloquaService,
  ) {}

  async syncPoolToEloqua(poolType: 'fha' | 'hipoteca') {
    // 1. Asegurar que el Custom Object existe
    await this.eloquaService.createCustomObjectForPool(poolType);

    // 2. Obtener datos del pool
    const poolData = await this.poolService.getPoolData(poolType);

    // 3. Mapear y enviar datos a Eloqua
    // (Implementación pendiente)
  }
}
```

## Notas Importantes

1. **Folder ID**: El Custom Object se crea en la carpeta especificada (`folderId: "18520"`)
2. **Identificador**: `Email1` se usa como campo identificador único
3. **Nombres de Campos**: Todos los campos internos terminan en "1" (convención de Eloqua)
4. **Idempotencia**: Si el Custom Object ya existe, Eloqua devolverá un error. Manejar según necesidad.

## Referencias

- [Oracle Eloqua REST API Documentation](https://docs.oracle.com/en/cloud/saas/marketing/eloqua-rest-api/)
- [Custom Objects API Reference](https://docs.oracle.com/en/cloud/saas/marketing/eloqua-rest-api/api-custom-objects.html)

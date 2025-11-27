# Custom Objects para Oracle Eloqua - CCROP

Este documento describe las definiciones actualizadas de Custom Objects para Oracle Eloqua utilizadas en el sistema CCROP, basadas en la estructura real de datos del API.

## Archivos de Definición

Los Custom Objects están definidos en archivos JSON en la raíz del proyecto:

- **CCROP_FHA.json** - Custom Object para préstamos FHA (36 campos)
- **CCROP_HIPOTECAS.json** - Custom Object para hipotecas (43 campos)

## Mapeo de Datos del API

Los Custom Objects mapean directamente los datos obtenidos del API CCROP:

### FHA Pool API
- **Endpoint**: `GET /ords/ccrop/pool/fha`
- **Identificador**: `email1` → `Email1`
- **Total Campos Mapeados**: 36

### Hipoteca Pool API
- **Endpoint**: `GET /ords/ccrop/pool/hipoteca`
- **Identificador**: `email_1` → `Email1`
- **Total Campos Mapeados**: 43

## CCROP_FHA Custom Object

### Campos Principales (36 campos)

| Campo Eloqua | Campo API | Tipo | Descripción |
|--------------|-----------|------|-------------|
| **Email1** | email1 | text | Correo electrónico principal (identificador) |
| **CCROP_ID1** | id | number | ID único del registro en CCROP |
| **Creditos1** | creditos | text | Código de crédito (ej: "AFUL-66") |
| **CodigoPrestamo1** | codigo_prestamo | text | Código completo del préstamo (ej: "AFUL-66-25") |
| **Deudor1** | deudor | text | Nombre completo del deudor |
| **SaldoCapital1** | saldo_capital | numeric | Saldo pendiente de capital |
| **MesesEnMora1** | meses_en_mora | number | Cantidad de meses en mora |
| **Estatus1** | estatus | text | Estado del préstamo (Vigente, etc.) |
| **NombreProyecto1** | nombre_proyecto | text | Nombre del proyecto inmobiliario |
| **DireccionInmueble1** | direccion_del_inmueble | text | Dirección completa del inmueble |
| **Constructor1** | constructor | text | Nombre de la constructora |
| **TasaInteres1** | tasa_interes | numeric | Tasa de interés anual |
| **FechaUltimaCuotaPagada1** | fecha_ultima_cuota_pagada | date | Fecha del último pago |
| **CuotaNivelada1** | cuota_nivelada | numeric | Monto de la cuota mensual |
| **ValorHipoteca1** | valor_hipoteca | numeric | Valor total de la hipoteca |
| **NIT1** | nit | text | NIT del deudor |
| **DPI1** | dpi | text | DPI del deudor |
| **CedulaDeudor1** | cedula_deudor | text | Cédula del deudor |
| **FechaVigencia1** | fecha_vigencia | date | Fecha de inicio del préstamo |
| **FechaVencPrestamo1** | fecha_venc_prestamo | date | Fecha de vencimiento |
| **Codeudor1** | codeudor | text | Nombre del codeudor (si aplica) |
| **CasoFHA1** | caso_fha | text | Número de caso FHA |
| **Plazo1** | plazo | number | Plazo total en meses |
| **Telefono1** | telefono | text | Teléfono de contacto |
| **Departamento1** | depto | text | Departamento (ubicación) |
| **Municipio1** | nombre_municipio | text | Municipio |
| **IngresoMensualDeudor1** | ingresomendeudor | numeric | Ingreso mensual del deudor |
| **FuenteIngresoDeudor1** | fuenteingresodeudor | text | Fuente de ingresos |
| **Sector1** | sector | text | Sector económico |
| **ActividadEconomica1** | actividad_economica | text | Actividad económica |
| **CuentaAhorros1** | cuenta_ahorros | text | Número de cuenta de ahorros |
| **Email2** | email2 | text | Email adicional 2 |
| **Email3** | email3 | text | Email adicional 3 |
| **FechaNacimientoDeudor1** | fechanacdeudor | date | Fecha de nacimiento |
| **SexoDeudor1** | sexodeudor | text | Sexo del deudor |
| **State1** | state | number | Estado de procesamiento (0=no procesado, 1=procesado) |

### Caso de Uso - FHA
- Préstamos respaldados por FHA (Federal Housing Administration)
- Seguimiento de pagos y mora
- Análisis de cartera de préstamos
- Segmentación por proyecto inmobiliario

## CCROP_HIPOTECAS Custom Object

### Campos Principales (43 campos)

| Campo Eloqua | Campo API | Tipo | Descripción |
|--------------|-----------|------|-------------|
| **Email1** | email_1 | text | Correo electrónico principal (identificador) |
| **CCROP_ID1** | id | number | ID único del registro en CCROP |
| **Credito1** | credito | text | Código de crédito |
| **Empresa1** | empresa | text | Código de empresa |
| **TipoMoneda1** | tipo_moneda | text | Tipo de moneda (QUE=Quetzales) |
| **MontoOriginal1** | monto_original | numeric | Monto original del préstamo |
| **SaldoActivo1** | saldo_activo | numeric | Saldo actual pendiente |
| **CapitalAtrAde1** | capital_atr_ade | numeric | Capital atrasado o adelantado |
| **InteresesAcumulado1** | intereses_acumlado | numeric | Intereses acumulados |
| **TotalAtraso1** | total_atraso | numeric | Total en atraso |
| **SumaCuotaMes1** | suma_cuota_mes | numeric | Suma de cuota mensual |
| **Status1** | status | number | Estado del crédito |
| **Instancia1** | instancia | number | Instancia actual |
| **InstanciaRiesgo1** | instancia_riesgo | number | Instancia de riesgo |
| **CuotasMesesAtr1** | cuotas_meses_atr | number | Cuotas/meses atrasados |
| **DiasAtraso1** | dias_atraso | number | Días de atraso |
| **Ponente1** | ponente | number | ID del ponente/gestor |
| **DescPonente1** | desc_ponente | text | Nombre del ponente |
| **TasaInt1** | tasa_int | numeric | Tasa de interés |
| **Nombre1** | nombre | text | Nombre del cliente (empresas: razón social) |
| **PrimerApellido1** | primer_apellido | text | Primer apellido |
| **SegundoApellido1** | segundo_apellido | text | Segundo apellido |
| **Genero1** | genero | text | Género |
| **Direccion1** | direccion | text | Dirección completa |
| **Zona1** | zona | number | Zona |
| **Colonia1** | colonia | text | Colonia/Residencial |
| **Localidad1** | localidad | text | Localidad/Ciudad |
| **Depto1** | depto | text | Departamento |
| **Telefono1** | telefono_1 | text | Teléfono principal |
| **Telefono2** | telefono_2 | text | Teléfono secundario |
| **Email2** | email_2 | text | Email adicional 2 |
| **Email3** | email_3 | text | Email adicional 3 |
| **Email4** | email_4 | text | Email adicional 4 |
| **TipoDocCodeudor1** | tipo_doccodeudor | text | Tipo de documento del codeudor |
| **NoDocCodeudor1** | nodoccodeudor | text | Número de documento del codeudor |
| **NombreCodeudor1** | nombre_codeudor | text | Nombre del codeudor |
| **CodigoFrecuenciaC1** | codigo_frecuencia_c | number | Código de frecuencia de pago capital |
| **DescFrecuenciaC1** | desc_frecuencia_c | text | Descripción frecuencia capital |
| **CodigoFrecuenciaI1** | codigo_frecuencia_i | number | Código de frecuencia de pago interés |
| **DescFrecuenciaI1** | desc_frecuencia_i | text | Descripción frecuencia interés |
| **SigPagoCapital1** | sigpagcapital | date | Fecha siguiente pago de capital |
| **SigPagoInt1** | sigpagoint | date | Fecha siguiente pago de interés |
| **State1** | state | number | Estado de procesamiento (0=no procesado, 1=procesado) |

### Caso de Uso - Hipotecas
- Préstamos hipotecarios convencionales
- Créditos empresariales
- Seguimiento de pagos por frecuencias variables
- Gestión de riesgo crediticio

## Diferencias Clave entre FHA e Hipotecas

| Aspecto | FHA | Hipotecas |
|---------|-----|-----------|
| **Tipo de Cliente** | Personas físicas | Empresas y personas físicas |
| **Campos** | 36 campos | 43 campos |
| **Email en API** | `email1, email2, email3` | `email_1, email_2, email_3, email_4` |
| **Identificador API** | `creditos` | `credito` |
| **Frecuencia de Pago** | Implícita (mensual) | Explícita (frecuencia_c, frecuencia_i) |
| **Montos** | Saldo capital | Monto original + saldo activo |
| **Información Adicional** | Proyectos inmobiliarios, constructor | Ponente, empresa, frecuencias de pago |

## Uso del Campo State1

El campo **State1** es crítico para el flujo de procesamiento:

- **0**: Registro obtenido del pool pero no procesado
- **1**: Registro procesado y actualizado en el sistema

Este campo es actualizado por el endpoint:
```
POST /ords/ccrop/state/fha
POST /ords/ccrop/state/hipoteca
```

Con el body:
```json
{
  "ids": [35, 36, 37],
  "state": 1
}
```

## Convenciones de Nomenclatura

### API → Eloqua Mapping
- **API**: snake_case con guiones bajos (ej: `saldo_capital`)
- **Eloqua**: PascalCase con número al final (ej: `SaldoCapital1`)

### Ejemplos de Transformación
- `email1` → `Email1`
- `codigo_prestamo` → `CodigoPrestamo1`
- `tasa_interes` → `TasaInteres1`
- `nombre_proyecto` → `NombreProyecto1`

## Creación de Custom Objects

### Via REST API

```bash
# Crear Custom Object FHA
curl -X POST http://localhost:3000/eloqua/custom-object/fha

# Crear Custom Object Hipoteca
curl -X POST http://localhost:3000/eloqua/custom-object/hipoteca

# Crear ambos
curl -X POST http://localhost:3000/eloqua/custom-object/all
```

### Respuesta Esperada

```json
{
  "poolType": "fha",
  "customObjectId": "123",
  "customObjectName": "CCROP_FHA",
  "response": {
    "id": "123",
    "name": "CCROP_FHA",
    "createdAt": "2025-11-12T...",
    "fields": [...]
  }
}
```

## Flujo Completo de Integración

```
1. Pool Service obtiene datos → GET /pool/fha o /pool/hipoteca
2. Se extraen IDs → [35, 36, 37, ...]
3. Pool Service actualiza estado → POST /state/fha con state=1
4. Eloqua Service crea Custom Object → POST /eloqua/custom-object/fha
5. Se insertan datos en Eloqua → (implementación futura)
```

## Modificaciones Futuras

Para agregar nuevos campos:

1. Verificar el campo existe en el API response
2. Agregar el campo al archivo JSON correspondiente
3. Recrear el Custom Object en Eloqua
4. Actualizar este documento

**Nota**: Eloqua no permite modificar Custom Objects existentes. Deberás eliminar y recrear el objeto.

## Validación de Datos

Antes de insertar datos en Eloqua:

- ✅ Validar que `email1` / `email_1` no esté vacío
- ✅ Convertir fechas al formato ISO 8601
- ✅ Validar rangos numéricos
- ✅ Limpiar campos de texto (trim, null → "")
- ✅ Verificar que el Custom Object existe en Eloqua

## Referencias

- Definición FHA: `CCROP_FHA.json` (36 campos)
- Definición Hipotecas: `CCROP_HIPOTECAS.json` (43 campos)
- Módulo Eloqua: `src/eloqua/README.md`
- Módulo Pool: `src/pool/README.md`

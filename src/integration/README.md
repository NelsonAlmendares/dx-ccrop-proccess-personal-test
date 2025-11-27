# Integration Module

## Overview

The Integration Module orchestrates the complete workflow of extracting pool data from CCROP API, updating state, and loading the data to Oracle Eloqua using the Bulk API 2.0.

## Workflow

This module implements the 4-step Eloqua Bulk API process as documented in `LOAD_ELOQUA.md`:

### Step 1: Create Import Definition
Creates an import template in Eloqua that defines:
- Import name (e.g., `CCROP_FHA_Import_1234567890`)
- Update rule: `always`
- Data retention: 1 day
- Identifier field: `Email1`

### Step 2: Upload Data to Staging
Uploads mapped pool data to the staging area of the import definition.

### Step 3: Start Sync Job
Initiates the synchronization job that moves data from staging to the Custom Data Object.

### Step 4: Monitor Sync Status
Polls the sync job status until completion (success, warning, or error).
- Max attempts: 30
- Polling interval: 2 seconds
- Total max wait time: 60 seconds

## Data Flow

```
CCROP Pool API → Extract Data → Map to Eloqua Format → Upload to Eloqua → Monitor Sync → Update State to 1
```

**Important:** The pool state is only updated to 1 if the Eloqua sync completes successfully.

## REST Endpoints

### Process FHA Pool

```http
POST /integration/process/fha
Content-Type: application/json

{
  "customObjectId": "123"
}
```

**Response:**
```json
{
  "poolType": "fha",
  "recordsProcessed": 10,
  "importDefinitionUri": "/imports/55",
  "syncJobUri": "/syncs/88",
  "syncStatus": {
    "uri": "/syncs/88",
    "status": "success",
    "totalRecords": 10,
    "successfullySyncedRecords": 10,
    "failedSyncedRecords": 0
  }
}
```

### Process Hipoteca Pool

```http
POST /integration/process/hipoteca
Content-Type: application/json

{
  "customObjectId": "456"
}
```

### Process Both Pools

```http
POST /integration/process/all
Content-Type: application/json

{
  "fhaCustomObjectId": "123",
  "hipotecaCustomObjectId": "456"
}
```

**Response:**
```json
{
  "fha": {
    "poolType": "fha",
    "recordsProcessed": 10,
    "importDefinitionUri": "/imports/55",
    "syncJobUri": "/syncs/88",
    "syncStatus": { ... }
  },
  "hipoteca": {
    "poolType": "hipoteca",
    "recordsProcessed": 15,
    "importDefinitionUri": "/imports/66",
    "syncJobUri": "/syncs/99",
    "syncStatus": { ... }
  }
}
```

If one pool fails, the response will include an error:
```json
{
  "fha": { ... },
  "hipoteca": {
    "error": "Processing failed"
  }
}
```

## Data Mapping

### FHA Pool → Eloqua
Maps from CCROP FHA API response to Eloqua Custom Object fields:
- `email1` → `Email1`
- `creditos` → `Creditos1`
- `deudor` → `Deudor1`
- `saldo_capital` → `SaldoCapital1`
- ... (36 fields total)

### Hipoteca Pool → Eloqua
Maps from CCROP Hipoteca API response to Eloqua Custom Object fields:
- `email_1` → `Email1`
- `credito` → `Credito1`
- `empresa` → `Empresa1`
- `saldo_activo` → `SaldoActivo1`
- ... (43 fields total)

**Note:** Records without email addresses are automatically filtered out.

## Error Handling

- If pool data is empty, returns result with `recordsProcessed: 0` and does not proceed
- If Eloqua sync fails, throws error and does NOT update pool state
- If sync times out after 30 attempts, throws timeout error
- HTTP errors are caught and logged with full error details

## Dependencies

- **PoolService**: For fetching pool data and updating state
- **AuthService**: For OAuth token management (future use)
- **HttpService**: For HTTP requests to Eloqua API
- **ConfigService**: For environment variable configuration

## Environment Variables

```env
# Eloqua Configuration
ELOQUA_USER=CompanyName\username
ELOQUA_PASSWORD=your_password
ELOQUA_BASE_URL=https://secure.p03.eloqua.com

# CCROP API Configuration (used by PoolService)
CCROP_BASE_URL=http://your-api.com
CCROP_POOL_FHA_PATH=/pool/fha/0
CCROP_POOL_HIPOTECA_PATH=/pool/hipoteca/0
CCROP_STATE_FHA_PATH=/fha/state
CCROP_STATE_HIPOTECA_PATH=/hipoteca/state
```

## Testing

Run integration tests:
```bash
npm run test src/integration
```

All tests (71 total) including integration module:
```bash
npm run test
```

## Usage Example

```typescript
import { IntegrationService } from './integration/integration.service';

// In your controller or service
constructor(private readonly integrationService: IntegrationService) {}

async processData() {
  // Process FHA pool
  const fhaResult = await this.integrationService.processPoolToEloqua('fha', '123');

  // Process Hipoteca pool
  const hipotecaResult = await this.integrationService.processPoolToEloqua('hipoteca', '456');
}
```

## Implementation Details

### Authentication
Uses Basic Authentication for Eloqua API:
- Username and password from environment variables
- Credentials are Base64 encoded
- Sent via `Authorization: Basic {credentials}` header

### Sync Monitoring
The service polls the sync status with exponential backoff:
- Checks status every 2 seconds
- Maximum 30 attempts (60 seconds total)
- Returns on status: `success`, `warning`, or `error`
- Throws timeout error if max attempts exceeded

### State Management
The pool state update is transactional:
- State is only updated to 1 if Eloqua sync succeeds
- If sync fails, state remains at 0
- This ensures data integrity and allows for retry logic

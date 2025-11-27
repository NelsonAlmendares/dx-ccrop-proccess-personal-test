# Módulo de Autenticación OAuth

Este módulo proporciona funcionalidad para obtener tokens OAuth usando el flujo `client_credentials`.

## Características

- ✅ Implementado siguiendo TDD (Test-Driven Development)
- ✅ Cobertura completa de tests
- ✅ Configuración basada en variables de entorno
- ✅ Logger integrado para debugging
- ✅ Manejo robusto de errores

## Configuración

Las siguientes variables de entorno deben estar configuradas en tu archivo `.env`:

```env
OAUTH_BASE_URL=https://g2c0586b3c2559e-gtc.adb.us-ashburn-1.oraclecloudapps.com
OAUTH_TOKEN_PATH=/ords/ccrop/oauth/token
OAUTH_BASIC_AUTH=bHR4VjRIa1ZzRWhfaGZGZWRGc3VFZy4uOjZkY3lwY3NEQU5WdHhpV0FyLWpZTVEuLg==
OAUTH_GRANT_TYPE=client_credentials
OAUTH_SCOPE=all
```

## Uso

### 1. Via REST API Endpoint

El módulo expone un endpoint REST para obtener tokens:

```bash
# Solicitar un token
curl http://localhost:3000/auth/token
```

Respuesta esperada:
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "Bearer",
  "expires_in": 3600
}
```

### 2. Via Inyección de Dependencias

Puedes inyectar el `AuthService` en cualquier otro servicio o controller:

```typescript
import { Injectable } from '@nestjs/common';
import { AuthService } from './auth/auth.service';

@Injectable()
export class MyService {
  constructor(private readonly authService: AuthService) {}

  async makeAuthenticatedRequest() {
    // Obtener token
    const tokenResponse = await this.authService.getToken();
    const token = tokenResponse.access_token;

    // Usar el token en tus peticiones
    // ...
  }
}
```

### 3. Ejemplo Completo

```typescript
import { Controller, Get } from '@nestjs/common';
import { AuthService } from './auth/auth.service';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';

@Controller('api')
export class ApiController {
  constructor(
    private readonly authService: AuthService,
    private readonly httpService: HttpService,
  ) {}

  @Get('data')
  async getData() {
    // 1. Obtener token
    const tokenResponse = await this.authService.getToken();

    // 2. Usar el token en una petición
    const response = await firstValueFrom(
      this.httpService.get('https://api.example.com/data', {
        headers: {
          Authorization: `Bearer ${tokenResponse.access_token}`,
        },
      }),
    );

    return response.data;
  }
}
```

## Estructura del Módulo

```
src/auth/
├── auth.module.ts          # Módulo principal
├── auth.service.ts         # Servicio de autenticación
├── auth.service.spec.ts    # Tests del servicio
├── auth.controller.ts      # Controller REST
├── auth.controller.spec.ts # Tests del controller
├── index.ts                # Barrel exports
└── README.md               # Esta documentación
```

## Testing

Ejecutar tests del módulo:

```bash
# Tests del módulo auth
npm run test -- src/auth

# Tests con coverage
npm run test:cov -- src/auth

# Tests en watch mode
npm run test:watch -- src/auth
```

## Interface de Respuesta

```typescript
interface OAuthTokenResponse {
  access_token: string;  // El token JWT
  token_type: string;    // Tipo de token (usualmente "Bearer")
  expires_in: number;    // Tiempo de expiración en segundos
}
```

## Manejo de Errores

El servicio lanza un error si:
- La URL base o el path no están configurados
- Las credenciales Basic Auth son inválidas
- El servidor OAuth no responde
- Hay problemas de red

Ejemplo de manejo de errores:

```typescript
try {
  const token = await this.authService.getToken();
  // Usar el token
} catch (error) {
  console.error('Error obteniendo token:', error.message);
  // Manejar el error apropiadamente
}
```

## Logs

El servicio incluye logging automático:
- ✓ Log cuando se solicita un token
- ✓ Log cuando se obtiene exitosamente
- ✗ Log de error con detalles si falla

Busca logs con el prefijo `[AuthService]` en la consola.

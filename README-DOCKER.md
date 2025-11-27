# Docker Setup - DX CCROP Process

Este proyecto está completamente dockerizado usando **Node.js 22.14.0** para facilitar el despliegue y desarrollo.

## 📋 Requisitos Previos

- Docker 20.10+
- Docker Compose 2.0+

## 🚀 Configuración Inicial

### 1. Configurar Variables de Entorno

Copia el archivo de ejemplo y configura tus credenciales:

```bash
cp .env.example .env
```

Edita `.env` con tus credenciales reales:

```env
# Oracle APEX
ORACLE_APEX_BASE_URL=https://your-apex-url.com
ORACLE_APEX_USER=your_user
ORACLE_APEX_PASSWORD=your_password

# OAuth Configuration
OAUTH_BASE_URL=https://your-oauth-url.com
OAUTH_TOKEN_PATH=/oauth/token
OAUTH_BASIC_AUTH=base64_encoded_credentials
OAUTH_GRANT_TYPE=client_credentials
OAUTH_SCOPE=all

# CCROP API Configuration
CCROP_BASE_URL=https://your-ccrop-url.com
CCROP_POOL_FHA_PATH=/ords/ccrop/pool/fha
CCROP_POOL_HIPOTECA_PATH=/ords/ccrop/pool/hipoteca
CCROP_STATE_FHA_PATH=/ords/ccrop/state/fha
CCROP_STATE_HIPOTECA_PATH=/ords/ccrop/state/hipoteca

# Eloqua
ELOQUA_AUTH=base64_encoded_credentials
ELOQUA_BASE_URL=https://secure.p04.eloqua.com
ELOQUA_FOLDER_ID=18520
ELOQUA_CUSTOM_OBJECT_FHA=850
ELOQUA_CUSTOM_OBJECT_HIPOTECA=851

# Cron Job Configuration
CRON_ENABLED=true
CRON_POOL_FHA_ENABLED=true
CRON_POOL_HIPOTECA_ENABLED=true

# Port
PORT=3332
```

## 🏭 Modo Producción

### Construir y Ejecutar

```bash
# Construir la imagen
docker-compose build

# Iniciar el contenedor
docker-compose up -d

# Ver logs
docker-compose logs -f

# Detener el contenedor
docker-compose down
```

### Verificar Estado

```bash
# Ver estado del contenedor
docker-compose ps

# Ver logs en tiempo real
docker-compose logs -f app

# Ejecutar comandos dentro del contenedor
docker-compose exec app sh

# Ver health check
docker inspect dx-ccrop-process | grep -A 10 Health
```

## 💻 Modo Desarrollo

El modo desarrollo incluye hot-reload para facilitar el desarrollo.

```bash
# Iniciar en modo desarrollo
docker-compose -f docker-compose.dev.yml up

# O en segundo plano
docker-compose -f docker-compose.dev.yml up -d

# Ver logs
docker-compose -f docker-compose.dev.yml logs -f

# Detener
docker-compose -f docker-compose.dev.yml down
```

### Características del Modo Desarrollo:

- ✅ Hot-reload automático al cambiar código
- ✅ Volúmenes montados para sincronizar código
- ✅ Cron jobs deshabilitados por defecto
- ✅ Todos los logs visibles

## 🔧 Comandos Útiles

### Reconstruir la Imagen

```bash
# Producción
docker-compose build --no-cache

# Desarrollo
docker-compose -f docker-compose.dev.yml build --no-cache
```

### Ejecutar Tests

```bash
# Ejecutar tests dentro del contenedor de producción
docker-compose exec app npm run test

# Ejecutar tests en desarrollo
docker-compose -f docker-compose.dev.yml exec app-dev npm run test
```

### Ejecutar Comandos Manuales

```bash
# Cargar FHA manualmente
docker-compose exec app npm run load:fha

# Cargar Hipoteca manualmente
docker-compose exec app npm run load:hipoteca

# Cargar ambos pools
docker-compose exec app npm run load:all
```

### Ver Logs Específicos

```bash
# Últimas 100 líneas
docker-compose logs --tail=100 app

# Logs de los últimos 5 minutos
docker-compose logs --since 5m app

# Seguir logs en tiempo real
docker-compose logs -f app
```

### Reiniciar el Servicio

```bash
# Reiniciar sin reconstruir
docker-compose restart app

# Reiniciar con reconstrucción
docker-compose down && docker-compose up -d --build
```

## 📊 Health Check

El contenedor incluye un health check que verifica cada 30 segundos:

```bash
# Ver estado del health check
docker inspect dx-ccrop-process | grep -A 10 Health

# Ver logs del health check
docker inspect --format='{{json .State.Health}}' dx-ccrop-process | jq
```

El endpoint de health check está en: `http://localhost:3332/health`

## 🌐 Acceso a la API

Una vez iniciado, la API estará disponible en:

```
http://localhost:3332
```

### Endpoints Disponibles:

```bash
# Health check
curl http://localhost:3332/health

# Cargar FHA
curl -X POST http://localhost:3332/integration/load/fha

# Cargar Hipoteca
curl -X POST http://localhost:3332/integration/load/hipoteca

# Cargar ambos
curl -X POST http://localhost:3332/integration/load/all
```

## 🔐 Seguridad

### Buenas Prácticas Implementadas:

- ✅ Multi-stage build para reducir tamaño de imagen
- ✅ Usuario no-root (nodejs:nodejs)
- ✅ Manejo apropiado de señales con dumb-init
- ✅ Health checks configurados
- ✅ Logs limitados (max 10MB x 3 archivos)
- ✅ Variables de entorno fuera del código
- ✅ .dockerignore para optimizar build

## 📦 Tamaño de la Imagen

La imagen de producción es optimizada:
- Base: Alpine Linux (mínimo tamaño)
- Multi-stage build (solo producción en imagen final)
- Tamaño aproximado: ~200-300MB

```bash
# Ver tamaño de la imagen
docker images | grep dx-ccrop-process
```

## 🐛 Troubleshooting

### El contenedor no inicia

```bash
# Ver logs de error
docker-compose logs app

# Verificar variables de entorno
docker-compose config

# Revisar health check
docker inspect dx-ccrop-process
```

### Problemas de conexión

```bash
# Verificar red
docker network ls
docker network inspect dx-ccrop-process_app-network

# Verificar puertos
docker-compose ps
netstat -an | grep 3332
```

### Limpiar todo

```bash
# Detener y eliminar contenedores
docker-compose down

# Eliminar también volúmenes
docker-compose down -v

# Eliminar imágenes
docker rmi dx-ccrop-process:latest

# Limpiar todo Docker (¡cuidado!)
docker system prune -a
```

## 📝 Notas Importantes

1. **Cron Jobs**: En producción, los cron jobs están habilitados por defecto y se ejecutan cada 30 segundos.

2. **Logs**: Los logs se rotan automáticamente (máximo 10MB por archivo, 3 archivos).

3. **Variables de Entorno**: Nunca commitear el archivo `.env` con credenciales reales.

4. **Health Check**: Si el health check falla 3 veces consecutivas, el contenedor se marca como unhealthy.

5. **Timezone**: El contenedor usa UTC por defecto. Si necesitas otro timezone:
   ```yaml
   environment:
     TZ: America/Guatemala
   ```

## 🚢 Despliegue en Producción

### Docker Swarm

```bash
# Inicializar swarm
docker swarm init

# Desplegar stack
docker stack deploy -c docker-compose.yml ccrop-stack

# Ver servicios
docker service ls

# Ver logs
docker service logs ccrop-stack_app
```

### Kubernetes

Para Kubernetes, usa los archivos YAML generados:

```bash
# Generar deployment
docker-compose config > k8s-deployment.yml

# Aplicar
kubectl apply -f k8s-deployment.yml
```

## 📚 Recursos Adicionales

- [Docker Documentation](https://docs.docker.com/)
- [Docker Compose Documentation](https://docs.docker.com/compose/)
- [NestJS Docker Guide](https://docs.nestjs.com/recipes/docker)
- [Node.js Best Practices](https://github.com/goldbergyoni/nodebestpractices)

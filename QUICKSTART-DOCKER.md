# 🚀 Quick Start - Docker

Guía rápida para ejecutar el proyecto con Docker en **menos de 5 minutos**.

## ⚡ Inicio Rápido

### 1. Configurar Variables de Entorno

```bash
# Copiar archivo de ejemplo
cp .env.example .env

# Editar con tus credenciales
nano .env  # o usa tu editor favorito
```

### 2. Construir y Ejecutar

```bash
# Con Docker Compose
docker-compose up -d

# O con npm scripts
npm run docker:build
npm run docker:up
```

### 3. Verificar

```bash
# Ver logs
docker-compose logs -f

# Verificar health
curl http://localhost:3332/health

# Debería responder:
# {"status":"ok","timestamp":"2025-11-13T10:00:00.000Z"}
```

## 📦 Comandos Útiles

### Con Docker Compose

```bash
# Construir imagen
docker-compose build

# Iniciar contenedor
docker-compose up -d

# Ver logs
docker-compose logs -f

# Detener
docker-compose down

# Ver estado
docker-compose ps
```

### Con npm Scripts

```bash
# Construir
npm run docker:build

# Iniciar
npm run docker:up

# Detener
npm run docker:down

# Ver logs
npm run docker:logs
```

### Con Makefile (Recomendado)

```bash
# Ver todos los comandos disponibles
make help

# Construir y arrancar
make build
make up

# Ver logs
make logs

# Detener
make down

# Reiniciar
make restart
```

## 🛠️ Comandos Manuales

### Ejecutar carga manual dentro del contenedor

```bash
# Cargar FHA
docker-compose exec app npm run load:fha

# Cargar Hipoteca
docker-compose exec app npm run load:hipoteca

# Cargar ambos
docker-compose exec app npm run load:all

# O con Makefile
make load-fha
make load-hipoteca
make load-all
```

### Ejecutar tests

```bash
# Ejecutar todos los tests
docker-compose exec app npm run test

# Con coverage
docker-compose exec app npm run test:cov

# O con Makefile
make test
make test-cov
```

## 💻 Modo Desarrollo

Para desarrollo con hot-reload:

```bash
# Iniciar en modo desarrollo
docker-compose -f docker-compose.dev.yml up

# O con npm
npm run docker:dev

# O con Makefile
make dev

# Detener
make dev-down
```

## 🔍 Monitoreo

### Ver logs

```bash
# Todas las líneas en tiempo real
docker-compose logs -f

# Últimas 100 líneas
docker-compose logs --tail=100

# Solo errores
docker-compose logs | grep ERROR

# O con Makefile
make logs
make logs-tail
make logs-error
```

### Ver estado

```bash
# Estado del contenedor
docker-compose ps

# Health check
docker inspect dx-ccrop-process | grep -A 10 Health

# Uso de recursos
docker stats dx-ccrop-process --no-stream

# O con Makefile
make ps
make health
make top
```

## 🌐 Endpoints Disponibles

Una vez iniciado, la API está disponible en `http://localhost:3332`:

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

## 🔧 Solución de Problemas

### El contenedor no inicia

```bash
# Ver logs de error
docker-compose logs

# Verificar variables de entorno
docker-compose config

# Reconstruir desde cero
docker-compose down -v
docker-compose build --no-cache
docker-compose up -d
```

### Puerto 3332 ya está en uso

Edita `.env` y cambia el puerto:

```env
PORT=3333
```

Luego reinicia:

```bash
docker-compose down
docker-compose up -d
```

### Problemas de permisos

```bash
# Limpiar todo
docker-compose down -v
docker system prune -f

# Reconstruir
docker-compose build --no-cache
docker-compose up -d
```

## 🧹 Limpieza

### Detener y limpiar todo

```bash
# Detener contenedores
docker-compose down

# Detener y eliminar volúmenes
docker-compose down -v

# Eliminar imagen
docker rmi dx-ccrop-process:latest

# Limpiar todo Docker (¡cuidado!)
docker system prune -a

# O con Makefile
make clean
```

## 📚 Más Información

- [README-DOCKER.md](./README-DOCKER.md) - Documentación completa de Docker
- [LOAD_GUIDE.md](./LOAD_GUIDE.md) - Guía de carga de datos
- [package.json](./package.json) - Scripts disponibles

## ⚙️ Configuración del Cron Job

Por defecto, el cron job está **habilitado** y ejecuta cada 30 segundos.

Para deshabilitar el cron job:

```env
# En .env
CRON_ENABLED=false
CRON_POOL_FHA_ENABLED=false
CRON_POOL_HIPOTECA_ENABLED=false
```

Luego reinicia el contenedor:

```bash
docker-compose restart
```

## 🎯 Resumen de Comandos Más Usados

```bash
# Primera vez
cp .env.example .env
# (editar .env con credenciales)
make build
make up

# Día a día
make logs          # Ver logs
make restart       # Reiniciar
make load-fha      # Cargar FHA manualmente
make status        # Ver estado

# Limpieza
make down          # Detener
make clean         # Limpiar todo
```

¡Eso es todo! 🎉

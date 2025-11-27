.PHONY: help build up down logs restart clean dev dev-down test

# Variables
DOCKER_COMPOSE = docker compose


help: ## Muestra esta ayuda
	@echo "Comandos disponibles:"
	@echo ""
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-20s\033[0m %s\n", $$1, $$2}'

## Producción

build: ## Construir imagen Docker
	$(DOCKER_COMPOSE) build

up: ## Iniciar contenedor en producción
	$(DOCKER_COMPOSE) up -d

down: ## Detener contenedor
	$(DOCKER_COMPOSE) down

logs: ## Ver logs en tiempo real
	$(DOCKER_COMPOSE) logs -f

restart: ## Reiniciar contenedor
	$(DOCKER_COMPOSE) restart

status: ## Ver estado del contenedor
	$(DOCKER_COMPOSE) ps

clean: ## Limpiar contenedores, volúmenes e imágenes
	$(DOCKER_COMPOSE) down -v
	docker rmi dx-ccrop-process:latest || true

rebuild: down build up ## Reconstruir y reiniciar

## Desarrollo

dev: ## Iniciar en modo desarrollo
	$(DOCKER_COMPOSE_DEV) up

dev-down: ## Detener modo desarrollo
	$(DOCKER_COMPOSE_DEV) down

dev-rebuild: dev-down ## Reconstruir en modo desarrollo
	$(DOCKER_COMPOSE_DEV) build
	$(DOCKER_COMPOSE_DEV) up

## Testing

test: ## Ejecutar tests en el contenedor
	$(DOCKER_COMPOSE) exec app npm run test

test-cov: ## Ejecutar tests con coverage
	$(DOCKER_COMPOSE) exec app npm run test:cov

## Comandos útiles

shell: ## Abrir shell en el contenedor
	$(DOCKER_COMPOSE) exec app sh

health: ## Ver estado de health check
	@docker inspect dx-ccrop-process | grep -A 10 Health || echo "Contenedor no está corriendo"

load-fha: ## Cargar pool FHA manualmente
	$(DOCKER_COMPOSE) exec app npm run load:fha

load-hipoteca: ## Cargar pool Hipoteca manualmente
	$(DOCKER_COMPOSE) exec app npm run load:hipoteca

load-all: ## Cargar ambos pools manualmente
	$(DOCKER_COMPOSE) exec app npm run load:all

## Monitoreo

ps: ## Ver procesos del contenedor
	docker ps | grep dx-ccrop-process

top: ## Ver uso de recursos
	docker stats dx-ccrop-process --no-stream

logs-tail: ## Ver últimas 100 líneas de logs
	$(DOCKER_COMPOSE) logs --tail=100 app

logs-error: ## Ver solo logs de error
	$(DOCKER_COMPOSE) logs | grep ERROR

## Instalación

install: ## Configurar e iniciar el proyecto por primera vez
	@echo "Copiando .env.example a .env..."
	@test -f .env || cp .env.example .env
	@echo "¡Edita el archivo .env con tus credenciales!"
	@echo "Luego ejecuta: make build && make up"

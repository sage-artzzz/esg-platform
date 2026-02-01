# ESG ScoreHub - Makefile
# Quick commands for Docker operations

.PHONY: help build up down restart logs shell clean test migrate seed

# Default target
.DEFAULT_GOAL := help

# Colors for output
BLUE := \033[36m
GREEN := \033[32m
YELLOW := \033[33m
RED := \033[31m
NC := \033[0m # No Color

help: ## Show this help message
	@echo "$(BLUE)ESG ScoreHub - Available Commands:$(NC)"
	@echo ""
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "  $(GREEN)%-20s$(NC) %s\n", $$1, $$2}'
	@echo ""
	@echo "$(YELLOW)Quick Start:$(NC)"
	@echo "  make setup     - Initial setup (copy env files, build, start)"
	@echo "  make up        - Start all services"
	@echo "  make down      - Stop all services"
	@echo "  make logs      - View logs"

# =============================================================================
# Setup & Initialization
# =============================================================================

setup: ## Initial setup - copy env files, build and start services
	@echo "$(BLUE)Setting up ESG ScoreHub...$(NC)"
	$(MAKE) env-files
	$(MAKE) build
	$(MAKE) up
	@echo "$(GREEN)Setup complete!$(NC)"
	@echo "Frontend: http://localhost:3001"
	@echo "Backend API: http://localhost:8000"
	@echo "API Docs: http://localhost:8000/docs"
	@echo "pgAdmin: http://localhost:5050"

env-files: ## Copy environment file templates
	@echo "$(BLUE)Setting up environment files...$(NC)"
	@if [ ! -f .env ]; then cp .env.example .env && echo "$(GREEN)Created .env from .env.example$(NC)"; else echo "$(YELLOW).env already exists$(NC)"; fi
	@if [ ! -f backend/.env ]; then cp backend/.env.example backend/.env && echo "$(GREEN)Created backend/.env$(NC)"; else echo "$(YELLOW)backend/.env already exists$(NC)"; fi
	@if [ ! -f frontend/.env ]; then echo "VITE_API_URL=http://localhost:8000/api" > frontend/.env && echo "$(GREEN)Created frontend/.env$(NC)"; else echo "$(YELLOW)frontend/.env already exists$(NC)"; fi

# =============================================================================
# Docker Compose Operations
# =============================================================================

build: ## Build all Docker images
	@echo "$(BLUE)Building Docker images...$(NC)"
	docker compose build

build-no-cache: ## Build all Docker images without cache
	@echo "$(BLUE)Building Docker images (no cache)...$(NC)"
	docker compose build --no-cache

up: ## Start all services in detached mode
	@echo "$(BLUE)Starting services...$(NC)"
	docker compose up -d
	@echo "$(GREEN)Services started!$(NC)"
	@echo "Frontend: http://localhost:3001"
	@echo "Backend API: http://localhost:8000"
	@echo "API Docs: http://localhost:8000/docs"

up-logs: ## Start all services and attach to logs
	@echo "$(BLUE)Starting services with logs...$(NC)"
	docker compose up

down: ## Stop and remove all containers
	@echo "$(BLUE)Stopping services...$(NC)"
	docker compose down

down-volumes: ## Stop and remove all containers and volumes (WARNING: deletes data!)
	@echo "$(RED)WARNING: This will delete all data!$(NC)"
	@read -p "Are you sure? [y/N] " -n 1 -r; \
	echo; \
	if [[ $$REPLY =~ ^[Yy]$$ ]]; then \
		docker compose down -v; \
		echo "$(GREEN)Services stopped and volumes removed$(NC)"; \
	else \
		echo "$(YELLOW)Cancelled$(NC)"; \
	fi

restart: ## Restart all services
	@echo "$(BLUE)Restarting services...$(NC)"
	docker compose restart

restart-backend: ## Restart only the backend service
	@echo "$(BLUE)Restarting backend...$(NC)"
	docker compose restart backend

restart-frontend: ## Restart only the frontend service
	@echo "$(BLUE)Restarting frontend...$(NC)"
	docker compose restart frontend

# =============================================================================
# Development Operations
# =============================================================================

dev: ## Start services in development mode (with hot reload)
	@echo "$(BLUE)Starting development mode...$(NC)"
	docker compose -f docker compose.yml -f docker compose.override.yml up

dev-detached: ## Start services in development mode (detached)
	@echo "$(BLUE)Starting development mode (detached)...$(NC)"
	docker compose -f docker compose.yml -f docker compose.override.yml up -d

prod: ## Start services in production mode
	@echo "$(BLUE)Starting production mode...$(NC)"
	docker compose -f docker compose.prod.yml up -d

prod-down: ## Stop production services
	@echo "$(BLUE)Stopping production services...$(NC)"
	docker compose -f docker compose.prod.yml down

# =============================================================================
# Logs & Debugging
# =============================================================================

logs: ## View logs from all services
	docker compose logs -f

logs-backend: ## View backend logs
	docker compose logs -f backend

logs-frontend: ## View frontend logs
	docker compose logs -f frontend

logs-db: ## View database logs
	docker compose logs -f db

shell-backend: ## Open shell in backend container
	docker compose exec backend /bin/sh

shell-db: ## Open PostgreSQL shell
	docker compose exec db psql -U esg_user -d esg_platform

# =============================================================================
# Database Operations
# =============================================================================

migrate: ## Run database migrations
	@echo "$(BLUE)Running database migrations...$(NC)"
	docker compose exec backend alembic upgrade head

makemigrations: ## Create new migration
	@echo "$(BLUE)Creating new migration...$(NC)"
	docker compose exec backend alembic revision --autogenerate -m "$(msg)"

seed: ## Seed database with sample data
	@echo "$(BLUE)Seeding database...$(NC)"
	docker compose exec backend python -m app.seeds

db-reset: ## Reset database (drop and recreate)
	@echo "$(RED)WARNING: This will delete all data!$(NC)"
	@read -p "Are you sure? [y/N] " -n 1 -r; \
	echo; \
	if [[ $$REPLY =~ ^[Yy]$$ ]]; then \
		docker compose down -v; \
		docker compose up -d db; \
		sleep 5; \
		docker compose up -d backend; \
		echo "$(GREEN)Database reset complete$(NC)"; \
	else \
		echo "$(YELLOW)Cancelled$(NC)"; \
	fi

backup-db: ## Backup database to file
	@echo "$(BLUE)Backing up database...$(NC)"
	@mkdir -p backups
	@timestamp=$$(date +%Y%m%d_%H%M%S); \
	docker compose exec -T db pg_dump -U esg_user esg_platform > backups/backup_$$timestamp.sql; \
	echo "$(GREEN)Backup saved to backups/backup_$$timestamp.sql$(NC)"

# =============================================================================
# Testing
# =============================================================================

test: ## Run backend tests
	@echo "$(BLUE)Running tests...$(NC)"
	docker compose exec backend pytest -v

test-coverage: ## Run tests with coverage report
	@echo "$(BLUE)Running tests with coverage...$(NC)"
	docker compose exec backend pytest --cov=app --cov-report=html

lint-backend: ## Lint backend code
	@echo "$(BLUE)Linting backend code...$(NC)"
	docker compose exec backend flake8 app

type-check-backend: ## Type check backend code
	@echo "$(BLUE)Type checking backend code...$(NC)"
	docker compose exec backend mypy app

# =============================================================================
# Maintenance
# =============================================================================

clean: ## Remove stopped containers and unused images
	@echo "$(BLUE)Cleaning up Docker resources...$(NC)"
	docker system prune -f

clean-all: ## Remove all containers, images, and volumes (WARNING: destructive!)
	@echo "$(RED)WARNING: This will remove all Docker resources!$(NC)"
	@read -p "Are you sure? [y/N] " -n 1 -r; \
	echo; \
	if [[ $$REPLY =~ ^[Yy]$$ ]]; then \
		docker compose down -v --rmi all; \
		docker system prune -af --volumes; \
		echo "$(GREEN)Cleanup complete$(NC)"; \
	else \
		echo "$(YELLOW)Cancelled$(NC)"; \
	fi

update: ## Update Docker images and restart
	@echo "$(BLUE)Updating images...$(NC)"
	docker compose pull
	docker compose up -d

status: ## Show container status
	@echo "$(BLUE)Container Status:$(NC)"
	docker compose ps

# =============================================================================
# Utilities
# =============================================================================

api-docs: ## Open API documentation in browser
	@echo "$(BLUE)Opening API docs...$(NC)"
	@open http://localhost:8000/docs || xdg-open http://localhost:8000/docs || echo "Open: http://localhost:8000/docs"

health: ## Check health of all services
	@echo "$(BLUE)Checking service health...$(NC)"
	@echo "Backend: $$(curl -s http://localhost:8000/health | grep -o '"status":"[^"]*"' || echo '$(RED)DOWN$(NC)')"
	@echo "Frontend: $$(curl -s -o /dev/null -w "%{http_code}" http://localhost:3001 | grep -q 200 && echo '$(GREEN)UP$(NC)' || echo '$(RED)DOWN$(NC)')"
	@echo "Database: $$(docker compose exec -T db pg_isready -U esg_user > /dev/null 2>&1 && echo '$(GREEN)UP$(NC)' || echo '$(RED)DOWN$(NC)')"

# =============================================================================
# Aliases
# =============================================================================

start: up ## Alias for 'up'
stop: down ## Alias for 'down'
ps: status ## Alias for 'status'
bash: shell-backend ## Alias for 'shell-backend'

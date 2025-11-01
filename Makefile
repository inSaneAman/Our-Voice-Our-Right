.PHONY: build up down restart logs clean seed backfill shell test help

# Default target
.DEFAULT_GOAL := help

# Docker Compose command (supports both v1 and v2)
DOCKER_COMPOSE := $(shell which docker-compose 2>/dev/null || which docker 2>/dev/null) compose

# Colors for output
GREEN := \033[0;32m
YELLOW := \033[1;33m
NC := \033[0m # No Color

help: ## Show this help message
	@echo "$(GREEN)Available commands:$(NC)"
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "  $(YELLOW)%-15s$(NC) %s\n", $$1, $$2}'

build: ## Build Docker images
	@echo "$(GREEN)Building Docker images...$(NC)"
	$(DOCKER_COMPOSE) build --no-cache

build-fast: ## Build Docker images (with cache)
	@echo "$(GREEN)Building Docker images (cached)...$(NC)"
	$(DOCKER_COMPOSE) build

up: ## Start all services
	@echo "$(GREEN)Starting services...$(NC)"
	$(DOCKER_COMPOSE) up -d
	@echo "$(GREEN)Services started!$(NC)"
	@echo "Run 'make logs' to view logs"

down: ## Stop all services
	@echo "$(YELLOW)Stopping services...$(NC)"
	$(DOCKER_COMPOSE) down

restart: ## Restart all services
	@echo "$(YELLOW)Restarting services...$(NC)"
	$(DOCKER_COMPOSE) restart

restart-web: ## Restart web service only
	@echo "$(YELLOW)Restarting web service...$(NC)"
	$(DOCKER_COMPOSE) restart web

logs: ## View logs from all services
	$(DOCKER_COMPOSE) logs -f

logs-web: ## View logs from web service
	$(DOCKER_COMPOSE) logs -f web

logs-mongo: ## View logs from MongoDB
	$(DOCKER_COMPOSE) logs -f mongo

logs-cron: ## View logs from cron service
	$(DOCKER_COMPOSE) logs -f cron

ps: ## Show running containers
	$(DOCKER_COMPOSE) ps

shell: ## Open shell in web container
	$(DOCKER_COMPOSE) exec web sh

shell-mongo: ## Open MongoDB shell
	$(DOCKER_COMPOSE) exec mongo mongosh our_voice_rights

seed: ## Seed database with initial data
	@echo "$(GREEN)Seeding database...$(NC)"
	$(DOCKER_COMPOSE) exec web npm run seed
	@echo "$(GREEN)Database seeded!$(NC)"

backfill: ## Run ETL backfill script
	@echo "$(GREEN)Running ETL backfill...$(NC)"
	$(DOCKER_COMPOSE) exec web npm run backfill
	@echo "$(GREEN)Backfill completed!$(NC)"

etl: ## Run ETL manually
	@echo "$(GREEN)Running ETL...$(NC)"
	$(DOCKER_COMPOSE) exec web npm run etl
	@echo "$(GREEN)ETL completed!$(NC)"

snapshots: ## Generate snapshots
	@echo "$(GREEN)Generating snapshots...$(NC)"
	$(DOCKER_COMPOSE) exec web npm run snapshots
	@echo "$(GREEN)Snapshots generated!$(NC)"

clean: ## Remove containers, volumes, and images
	@echo "$(YELLOW)Cleaning Docker resources...$(NC)"
	$(DOCKER_COMPOSE) down -v --rmi local
	@echo "$(GREEN)Cleanup complete!$(NC)"

clean-volumes: ## Remove all volumes (WARNING: deletes data)
	@echo "$(YELLOW)WARNING: This will delete all data!$(NC)"
	@read -p "Are you sure? [y/N] " -n 1 -r; \
	echo; \
	if [[ $$REPLY =~ ^[Yy]$$ ]]; then \
		$(DOCKER_COMPOSE) down -v; \
		echo "$(GREEN)Volumes removed!$(NC)"; \
	fi

test: ## Run tests
	$(DOCKER_COMPOSE) exec web npm test

lint: ## Run linter
	$(DOCKER_COMPOSE) exec web npm run lint

format: ## Format code
	$(DOCKER_COMPOSE) exec web npm run format

mongo-express: ## Start Mongo Express (database UI)
	@echo "$(GREEN)Starting Mongo Express...$(NC)"
	$(DOCKER_COMPOSE) --profile tools up -d mongo-express
	@echo "$(GREEN)Mongo Express running at http://localhost:8081$(NC)"

backup: ## Backup MongoDB database
	@echo "$(GREEN)Creating MongoDB backup...$(NC)"
	@mkdir -p backups
	$(DOCKER_COMPOSE) exec -T mongo mongodump --archive > backups/backup-$$(date +%Y%m%d-%H%M%S).archive
	@echo "$(GREEN)Backup created in backups/ directory$(NC)"

restore: ## Restore MongoDB backup (usage: make restore FILE=backups/backup-20240101-120000.archive)
	@if [ -z "$(FILE)" ]; then \
		echo "$(YELLOW)Usage: make restore FILE=backups/backup-20240101-120000.archive$(NC)"; \
		exit 1; \
	fi
	@echo "$(GREEN)Restoring MongoDB from $(FILE)...$(NC)"
	$(DOCKER_COMPOSE) exec -T mongo mongorestore --archive < $(FILE)
	@echo "$(GREEN)Restore completed!$(NC)"

status: ## Show status of all services
	@echo "$(GREEN)=== Service Status ===$(NC)"
	@$(DOCKER_COMPOSE) ps
	@echo ""
	@echo "$(GREEN)=== Docker System Info ===$(NC)"
	@docker system df
	@echo ""
	@echo "$(GREEN)=== Nginx Status ===$(NC)"
	@sudo systemctl status nginx --no-pager -l || echo "Nginx not running or not installed"

update: ## Pull latest code and rebuild
	@echo "$(GREEN)Updating application...$(NC)"
	git pull
	$(MAKE) build
	$(MAKE) restart
	@echo "$(GREEN)Update complete!$(NC)"


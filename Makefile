# Project Icarus developer commands. Run `make` to list them.

.DEFAULT_GOAL := help

PORT ?= 8080
DB   := server/icarus.db

SERVER_DEPS := server/node_modules/.package-lock.json
CLIENT_DEPS := client/node_modules/.package-lock.json

.PHONY: help install dev dev-phone web api build start docker deploy lint test test-server test-client check db db-reset clean

help: ## Show this list
	@awk -F ':.*## ' '/^[a-z-]+:.*## / { printf "  \033[36m%-12s\033[0m %s\n", $$1, $$2 }' $(MAKEFILE_LIST)

# --- Development -------------------------------------------------------------

install: ## Install client and server dependencies
	cd server && npm ci
	cd client && npm ci

dev: $(SERVER_DEPS) $(CLIENT_DEPS) ## Run the game: client on :8080, server on :3000 (Ctrl-C stops both)
	@$(MAKE) --no-print-directory -j2 web api

dev-phone: $(SERVER_DEPS) $(CLIENT_DEPS) ## Like dev, but also for phones in your network (open the Network address)
	@$(MAKE) --no-print-directory -j2 web api WEB_ARGS="-- --host"

web: $(CLIENT_DEPS) ## Run only the client dev server
	cd client && npm run serve $(WEB_ARGS)

api: $(SERVER_DEPS) ## Run only the game server
	cd server && npm run serve

# --- Production build --------------------------------------------------------

build: $(CLIENT_DEPS) ## Build the client into server/public
	cd client && npm run build

start: build $(SERVER_DEPS) ## Build, then run like production (PORT=8080)
	cd server && PORT=$(PORT) node server.js

docker: ## Build and run the Docker image (PORT=8080)
	docker build -t project-icarus .
	docker run --rm -it -p $(PORT):8080 -e PORT=8080 -e DB_PATH=/data/icarus.db -v icarus_data:/data project-icarus

# All players of a room must reach the same machine, so never run a second one.
deploy: ## Deploy to Fly.io (always one machine)
	fly deploy --ha=false

# --- Checks ------------------------------------------------------------------

lint: $(CLIENT_DEPS) ## Lint the client
	cd client && npm run lint

test: test-server test-client ## Run all tests

test-server: $(SERVER_DEPS) ## Run the server tests
	cd server && npm test

test-client: $(CLIENT_DEPS) ## Run the client tests
	cd client && npm test

check: lint test build ## Run lint, tests and the client build

# --- Data and cleanup --------------------------------------------------------

db: ## Open the local database in sqlite3
	sqlite3 $(DB)

db-reset: ## Delete all local rooms (stop the server first)
	@if lsof $(DB) >/dev/null 2>&1; then echo "Database is in use. Stop the server first."; exit 1; fi
	rm -f $(DB) $(DB)-wal $(DB)-shm

clean: ## Remove build output (keeps the database and node_modules)
	rm -rf server/public server/coverage

# --- File targets ------------------------------------------------------------

# Reinstall only when the lockfile has changed.
%/node_modules/.package-lock.json: %/package-lock.json
	cd $* && npm ci
	@touch $@

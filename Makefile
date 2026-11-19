.PHONY: backend build-up check db-down db-up down format frontend frontend-build frontend-lint frontend-test import-referrals install lint lint-md test

CYAN := $(shell tput setaf 6 2>/dev/null)
GREEN := $(shell tput setaf 2 2>/dev/null)
RESET := $(shell tput sgr0 2>/dev/null)

install:
	uv sync
	npm ci --prefix frontend
	@echo "$(CYAN)To activate the virtual environment run:$(RESET)"
	@echo "$(GREEN)source .venv/bin/activate$(RESET)"

db-up:
	docker compose up -d --wait db

build-up:
	docker compose up -d --build --wait backend

down:
	docker compose down

db-down: down

backend:
	uv run uvicorn backend.main:app --host 0.0.0.0 --port 8000 --reload

frontend:
	npm run dev --prefix frontend

import-referrals:
	@test -n "$(FILE)" || (echo "Usage: make import-referrals FILE=/path/to/workbook.xlsx" && exit 1)
	uv run python -m backend.import_referrals "$(FILE)" $(ARGS)

lint:
	uv run ruff check .

lint-md:
	find . -type f \( -name '*.md' -o -name '*.markdown' \) -not -path './.git/*' -not -path './.venv/*' -print0 | xargs -0 uv run codespell --

format:
	uv run ruff format .

test:
	uv run pytest -q
	npm run test --prefix frontend

frontend-lint:
	npm run lint --prefix frontend

frontend-test:
	npm run test --prefix frontend

frontend-build:
	npm run build --prefix frontend

check: lint test

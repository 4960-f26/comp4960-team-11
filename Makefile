.PHONY: install lint lint-md format test check

CYAN := $(shell tput setaf 6 2>/dev/null)
GREEN := $(shell tput setaf 2 2>/dev/null)
RESET := $(shell tput sgr0 2>/dev/null)

install:
	uv sync
	@echo "$(CYAN)To activate the virtual environment run:$(RESET)"
	@echo "$(GREEN)source .venv/bin/activate$(RESET)"

lint:
	uv run ruff check .

lint-md:
	find . -type f \( -name '*.md' -o -name '*.markdown' \) -not -path './.git/*' -not -path './.venv/*' -print0 | xargs -0 uv run codespell --

format:
	uv run ruff format .

test:
	uv run pytest -q

check: lint test

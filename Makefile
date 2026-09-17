.PHONY: install lint lint-md format test check

install:
	uv sync

lint:
	uv run ruff check .

lint-md:
	find . -type f \( -name '*.md' -o -name '*.markdown' \) -not -path './.git/*' -not -path './.venv/*' -print0 | xargs -0 uv run codespell --

format:
	uv run ruff format .

test:
	uv run pytest -q

check: lint test

# Run from the terminal root with the API checkout in egg_api/.
PYTHON ?= .venv/bin/python
API_PYTHON ?= egg_api/.venv/bin/python

.PHONY: verify sync check check-python check-web
verify: sync
	$(MAKE) check

sync:
	$(PYTHON) scripts/sync_analytics.py

check: check-python check-web

check-python:
	$(PYTHON) scripts/sync_analytics.py --check
	$(PYTHON) -m pytest -q
	cd egg_api && $(abspath $(API_PYTHON)) -m pytest -q

check-web:
	cd frontend && npm run lint && npm run typecheck && npm run build

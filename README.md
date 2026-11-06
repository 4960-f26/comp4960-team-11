# COMP-4960 Team 11 — Notes Walking Skeleton

This walking skeleton proves that the team's chosen stack works end to end. A user can create a note in a React interface, send it to a FastAPI backend, persist it in PostgreSQL, and retrieve it later by title.

This is the starter template every team repository is created from. It gives you the governance files, a CI stub, and a home for your architecture decisions. This is **not** a prescribed application structure. Build your project (FastAPI, Streamlit, or your approved stack) on top of it.

Link to our current project: https://comp4960-team-11-0g59.onrender.com/

## What's here

## Prerequisites

- Python 3.12 or newer
- [uv](https://docs.astral.sh/uv/)
- Node.js 22 or newer with npm
- Docker with Docker Compose

## Run locally

Install the frontend dependencies:

```bash
npm ci --prefix frontend
```

Build and start the FastAPI backend and PostgreSQL database:

```bash
make build-up
```

Start the frontend in a second terminal:

```bash
make frontend
```

Open [http://localhost:5173](http://localhost:5173). FastAPI's interactive API documentation is available at [http://localhost:8000/docs](http://localhost:8000/docs).

Stop the backend and database without deleting the PostgreSQL volume:

```bash
make down
```

For backend development without rebuilding its container after every change, install all dependencies and run PostgreSQL and FastAPI separately:

```bash
make install
make db-up
make backend
```

The default local values are listed in `example.env`. Override them with environment variables when needed:

| Variable | Default | Purpose |
|---|---|---|
| `DATABASE_URL` | `postgresql://notes:notes@localhost:5432/notes` | FastAPI's PostgreSQL connection string |
| `FRONTEND_ORIGIN` | `http://localhost:5173` | Comma-separated browser origins allowed by CORS |
| `VITE_API_URL` | `http://localhost:8000` | API base URL compiled into the frontend |
| `POSTGRES_DB` | `notes` | Local Compose database name |
| `POSTGRES_USER` | `notes` | Local Compose database user |
| `POSTGRES_PASSWORD` | `notes` | Local Compose database password |

## Jack section
I am a senior at Wentworth Institute of Technology

Run backend linting and tests:

```bash
make check
```

Run frontend linting and a production build:

```bash
make frontend-lint
make frontend-build
```

Stop the local backend and database without deleting the named PostgreSQL volume:

```bash
make down
```

## Repository documentation

- `PROPOSAL_v0.md` — approved problem, users, and MVP boundary
- `DISCOVERY.md` — discovery assumptions and evidence plan
- `CONTRACT.md` — team working agreement
- `AI_LOG.md` — Category 1 AI-use log
- [`docs/DESIGN.md`](docs/DESIGN.md) — current software design, interfaces, risks, tests, and diagrams
- [`docs/srs/COMP4960_Team11_SRS.md`](docs/srs/COMP4960_Team11_SRS.md) — software requirements specification
- `docs/adr/` — architecture decision records

## Current limitations

This is a deliberately small walking skeleton, not the referral product. It has no authentication, authorization, note editing, or production handling of sensitive data. API tests replace PostgreSQL with an in-memory repository so CI remains isolated; the local end-to-end check exercises the real PostgreSQL path.

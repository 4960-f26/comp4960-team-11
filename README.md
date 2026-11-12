# CommunityCare Referral Tracker

CommunityCare Referral Tracker is a React, FastAPI, and PostgreSQL application for entering and tracking synthetic patient referrals. The currently implemented CUJ-1 slice lets staff submit the core referral intake fields, validates required values, assigns a stable referral ID and `Received` status, displays a save confirmation, and sends a Discord channel notification through a bot.

Link to our current project: https://comp4960-team-11-0g59.onrender.com/

## Implemented journey slice

- Enter a synthetic patient name and ID, referring provider, requested specialist, reason, and urgency.
- Optionally record supporting intake details.
- Reject missing, blank, or invalid required values without creating a referral.
- Persist the referral in PostgreSQL with a generated `REF-######` ID.
- Confirm the saved referral ID, status, patient ID, and received time in the UI.
- Notify coordinators in Discord after a successful submission. If Discord is unavailable, retry once, keep the saved referral, and show staff a manual-notification fallback.

Only synthetic data may be entered in the class application.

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
| `DATABASE_URL` | `postgresql://communitycare:communitycare@localhost:5432/communitycare` | FastAPI's PostgreSQL connection string |
| `DISCORD_BOT_TOKEN` | Empty | Secret bot token used to authenticate to Discord; an empty value activates the safe fallback |
| `DISCORD_CHANNEL_ID` | Empty | Discord channel where the bot posts referral notifications |
| `FRONTEND_ORIGIN` | `http://localhost:5173` | Comma-separated browser origins allowed by CORS |
| `VITE_API_URL` | `http://localhost:8000` | API base URL compiled into the frontend |
| `POSTGRES_DB` | `communitycare` | Local Compose database name |
| `POSTGRES_USER` | `communitycare` | Local Compose database user |
| `POSTGRES_PASSWORD` | `communitycare` | Local Compose database password |

Create a Discord application and bot, give the bot `View Channel` and `Send
Messages` access to the intended channel, copy `example.env` to a local `.env`,
and set `DISCORD_BOT_TOKEN` and `DISCORD_CHANNEL_ID`. Never commit the bot token.
Discord receives a styled embed containing only the synthetic patient name,
current request status, and submission timestamp. The adapter does not send the
patient ID, referral ID, provider, reason, urgency, or supporting details, and it
disables Discord mentions.

When Discord returns an error, the adapter retries once, leaves the referral
saved, shows staff the manual-notification fallback, and writes a privacy-safe
warning. Discord outages cannot be announced through the unavailable Discord API;
use an external uptime monitor to alert on CommunityCare API downtime.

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

This is the first referral intake slice, not the complete MVP. Duplicate review, authentication and authorization, referral search, status updates, history, and reporting are not implemented yet. API tests replace PostgreSQL with an in-memory repository so CI remains isolated; the local Compose stack exercises the real PostgreSQL path. Never use real PII or PHI in this class environment.

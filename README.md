# CommunityCare Referral Tracker

CommunityCare Referral Tracker is a React, FastAPI, and PostgreSQL application for entering and tracking synthetic patient referrals. The implemented CUJ-1 slice captures all 27 columns from the instructor's Referral Intake worksheet, validates and stores each record, lists all referrals through the API, and sends a minimal Discord notification through a bot.

Link to our current project: https://comp4960-team-11-0g59.onrender.com/

## Implemented journey slice

- Enter every field from the synthetic Referral Intake worksheet.
- Reject missing, blank, or invalid required values without creating a referral.
- Persist the worksheet's stable Referral ID and complete intake record in PostgreSQL.
- Sign in with a staff account to browse records on the searchable, filterable **All referrals** frontend page or with `GET /api/referrals`.
- Coordinators can edit a referral from the pinned Referral ID column. Clinicians can update its workflow status. Each status change records the actor, prior status, and new status.
- Stop referrals whose patient, coverage, requested care, urgency, and referring provider fields match an existing record until the staff member explicitly bypasses the duplicate warning.
- Idempotently synchronize the 680-row synthetic workbook without sending Discord messages for imported rows.
- Confirm the saved referral ID, status, patient ID, and received time in the UI.
- Notify coordinators in Discord after a successful submission. If Discord is unavailable, retry once, keep the saved referral, and show staff a manual-notification fallback.
- Send distinct Discord alerts for blocked duplicates, bypassed duplicate warnings, and failed saves, while keeping patient information out of each message.

Only synthetic data may be entered in the class application.

## Prerequisites

- [Git](https://git-scm.com/downloads)
- [Docker Desktop](https://docs.docker.com/desktop/) with Docker Compose
- [Node.js 22 or newer](https://nodejs.org/) with npm
- Python 3.12 or newer and [uv](https://docs.astral.sh/uv/) for backend development, tests, and workbook imports (not required for the containerized run below)

## Clone, configure, and run locally

Clone the repository and enter its directory:

```bash
git clone https://github.com/4960-f26/comp4960-team-11.git
cd comp4960-team-11
```

Create a local environment file from the provided defaults. On Windows
PowerShell:

```powershell
Copy-Item example.env .env
```

On macOS or Linux, use `cp example.env .env`. The defaults run the local app
with PostgreSQL and HTTP-only session cookies; no Discord configuration is
needed. Start Docker Desktop before running Compose commands. To enable Discord
alerts, set `DISCORD_BOT_TOKEN` and `DISCORD_CHANNEL_ID` in `.env` as described
below.

Install the frontend dependencies and build/start the backend and database:

```bash
npm ci --prefix frontend
docker compose up --build -d --wait backend
```

Wait for the API to become healthy:

```bash
curl http://localhost:8000/health
```

The response should be `{"status":"ok"}`. In a second terminal, start the
frontend:

```bash
npm run dev --prefix frontend
```

Open [http://localhost:5173](http://localhost:5173). FastAPI's interactive API
documentation is available at [http://localhost:8000/docs](http://localhost:8000/docs).

Create a staff account in another terminal. This prompts for a password and
confirmation (12 characters minimum) and stores only a password hash:

```bash
docker compose exec backend python -m backend.create_staff demo_coordinator coordinator --full-name "Demo Coordinator"
```

Sign in to the app with username `demo_coordinator` and the password you set.
Create additional accounts by changing the username, role, and full name in the
command. The available role values and access are:

| Role argument | Referral access |
|---|---|
| `viewer` | View referrals and their current status |
| `front_desk` | View referrals and submit intake with the initial Received status |
| `clinician` | View referrals and update workflow status |
| `coordinator` | View, create, edit, and change workflow status |
| `manager`, `compliance` | View referrals and access the status history API |
| `admin` | Full access, including creating and editing referrals, changing workflow status, viewing status history, and assigning staff roles |

Coordinators can also access status history. The running app uses a shared
referral registry for signed-in staff. Administrators can change an existing
account's role through `PUT /api/auth/users/{user_id}/role` with a JSON object
containing `role`. This ends the target user's existing sessions.

### Test sign-in

Each role button on the sign-in page fills in its test username. For the local
synthetic database, enter `test` and select **Sign in**.

To create the local test accounts or reset their passwords to `test`, run:

```bash
docker compose run --build --rm backend python -m backend.create_test_staff
```

Use `test` only with synthetic data. For a hosted environment, explicitly set
`DEMO_STAFF_PASSWORD` to a password of at least 12 characters when running the
setup. For a backend running directly on your machine, use
`uv run python -m backend.create_test_staff` with the backend's database settings.

### Load synthetic referrals

If you have the synthetic workbook, validate it without changing the database:

```bash
uv run python -m backend.import_referrals "path/to/workbook.xlsx" --dry-run
```

Synchronize its `Referral Intake` sheet into PostgreSQL:

```bash
uv run python -m backend.import_referrals "path/to/workbook.xlsx"
```

The import uses Referral ID as its upsert key, so rerunning it updates existing
rows instead of duplicating them. Bulk imports bypass Discord notifications.

Stop the backend and database without deleting the PostgreSQL volume:

```bash
docker compose down
```

Saved referrals and staff accounts remain in the PostgreSQL volume when the
containers are stopped. To remove the database and all saved data as well, run
`docker compose down --volumes`.

### Optional: run the backend directly on your machine

For backend development without rebuilding its container after every change,
install the Python dependencies and start PostgreSQL. Compose reads `.env`, but
a backend started directly with `uv` does not load that file automatically.
Use the default database connection string or set `DATABASE_URL` in the shell.
For local HTTP development, also set `SESSION_COOKIE_SECURE=false` before
starting FastAPI (PowerShell: `$env:SESSION_COOKIE_SECURE = "false"`;
macOS/Linux: `export SESSION_COOKIE_SECURE=false`).

```bash
uv sync --locked
docker compose up -d db
uv run uvicorn backend.main:app --host 127.0.0.1 --port 8000 --reload
```

The default PostgreSQL connection string is listed in `example.env` and matches
the Compose database defaults. In a separate terminal, install frontend
dependencies with `npm ci --prefix frontend` and run
`npm run dev --prefix frontend`.

Configuration defaults are listed in `example.env`. Compose reads `.env` from
the repository root; override values there as needed:

| Variable | Default | Purpose |
|---|---|---|
| `DATABASE_URL` | `postgresql://communitycare:communitycare@localhost:5432/communitycare` | Connection string for a backend run directly on the host. Compose sets its own internal database URL. |
| `DISCORD_BOT_TOKEN` | Empty | Secret bot token used to authenticate to Discord; an empty value activates the safe fallback |
| `DISCORD_CHANNEL_ID` | Empty | Discord channel where the bot posts referral notifications |
| `FRONTEND_ORIGIN` | `http://localhost:5173` | Comma-separated browser origins allowed by CORS |
| `SESSION_COOKIE_SECURE` | `true` | Require HTTPS for session cookies. Local Compose sets this to `false` for its HTTP development server. |
| `VITE_API_URL` | `http://localhost:8000` | Frontend API URL; set for Vite development in `frontend/.env.development.local`. |
| `POSTGRES_DB` | `communitycare` | Local Compose database name |
| `POSTGRES_USER` | `communitycare` | Local Compose database user |
| `POSTGRES_PASSWORD` | `communitycare` | Local Compose database password |

To enable Discord notifications, create a Discord application and bot, give it
`View Channel` and `Send Messages` access to the intended channel, and set
`DISCORD_BOT_TOKEN` and `DISCORD_CHANNEL_ID` in `.env`. Restart the backend
after changing these values with `docker compose up --build -d --wait backend`.
Never commit the bot token.
Discord receives a styled embed containing only the Referral ID, current request
status, and submission timestamp. The adapter does not send the patient ID,
coverage, provider, intake checks, or follow-up details, and it disables Discord
mentions.

When Discord returns an error, the adapter retries once, leaves the referral
saved, shows staff the manual-notification fallback, and writes a privacy-safe
warning. Discord outages cannot be announced through the unavailable Discord API;
use an external uptime monitor to alert on CommunityCare API downtime.

## Deploy to the Mac server

CI and CD use separate GitHub Actions workflows. A push to `main` first runs CI
and uploads the production frontend. The CD workflow starts only after that CI
run succeeds, downloads the frontend from the same run, and deploys the exact
tested commit on the self-hosted Mac runner.

The server must have a valid LaunchAgent at
`~/Library/LaunchAgents/com.joshnardone.comp4960-team11.backend.plist` and the
application configuration at `~/Sites/comp4960-team11/backend.env`. Set
`FRONTEND_ORIGIN` to the public app origin when a proxy changes the request origin
seen by FastAPI, and keep the frontend and API on the same site. Deployment
will bootstrap and enable an unloaded LaunchAgent, but it deliberately will not
create secrets or terminate an unknown process that occupies port 8000. Backend
startup errors are written to `~/Sites/comp4960-team11/backend.error.log`.

The LaunchAgent must use the label
`com.joshnardone.comp4960-team11.backend`. Its backend should listen on
`127.0.0.1:8000`; Caddy serves the application and health endpoint on
`127.0.0.1:3001`.

Run backend linting plus backend and frontend tests:

```bash
uv sync --locked
uv run ruff check .
uv run pytest -q
npm ci --prefix frontend
npm run test --prefix frontend
```

Run the frontend test suite by itself, frontend linting, and a production build:

```bash
npm run test --prefix frontend
npm run lint --prefix frontend
npm run build --prefix frontend
```

Stop the local backend and database without deleting the named PostgreSQL volume:

```bash
docker compose down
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

The application implements the SRS's referral intake, search and filtering, role-based access, status updates, audit history, and monthly reporting features. The implemented workflow statuses and fixed-field duplicate warning differ from some proposed SRS details and have not been validated with clinic stakeholders. Reporting shows current status counts for a received month but does not preserve historical month-end status or support exports and the SRS's clinic totals remain limited. The SRS's external integrations, PCP or patient accounts, and native mobile apps are not implemented, and real PII or PHI must not be used.

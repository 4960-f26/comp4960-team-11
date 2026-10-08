# ADR-002: Use PostgreSQL for the MVP Database

## Status

Accepted

## Date

2026-10-08

## Owners

- Joshua Nardone
- Jon Hua-Phan
- Jack Meyer
- Gabriel Diaz

## Context

The MVP must store referrals, users and roles, status changes, and audit history. Authorized staff will create, search, filter, and update referrals, and a saved change must still be present when the referral is reopened. These records have relationships and integrity rules, and multiple staff members may access them at the same time. ADR-001 also established that Render's web-service filesystem is ephemeral, so the deployed application cannot depend on a local database file for durable referral data.

## Decision

We will use PostgreSQL as the MVP's system of record and run it as a managed database service separate from the Render web service.

## Consequences

**Positive:**

- Primary keys, foreign keys, unique constraints, and required fields can protect relationships among referrals, users, statuses, and audit events instead of relying only on application code.
- Transactions allow a referral update and its audit entry to succeed or fail together, reducing the risk of saved data disagreeing with its history.
- PostgreSQL supports concurrent access better than a database file embedded in one application instance, which fits the proposal's multi-user workflow.
- Running the database as a separate service preserves records across Render web-service restarts, spin-downs, and deployments.

**Negative / tradeoffs:**

- PostgreSQL requires connection configuration, credentials, schema migrations, and database lifecycle management that SQLite would not require for local development.
- The application becomes dependent on a networked service, so unavailable connections, latency, and connection limits must be handled and tested.
- Local development and CI need access to PostgreSQL or a representative test instance, increasing setup time and resource use.
- A free Render Postgres database expires after 30 days, is limited to 1 GB, and has no managed backups or connection pooling; the team must upgrade it or migrate before expiration if data must be retained.

**Follow-ups:**

- Define tables and migrations for referrals, users and roles, statuses, and append-only audit events, including the required foreign-key and uniqueness constraints.
- Add a supported Python PostgreSQL driver and migration tool to the locked dependencies, and obtain the connection string from a `DATABASE_URL` environment variable rather than committing credentials.
- Provision the MVP database in the same Render region as the web service and use its internal connection URL where possible.
- Add integration tests that run migrations against a clean PostgreSQL database and verify referral creation, status updates, audit history, duplicate handling, and concurrent updates.
- Seed only synthetic or approved de-identified demonstration data and document how the database can be recreated without retaining sensitive information in the repository.
- Before using a free Render Postgres instance, assign an owner and date for upgrading, exporting, or migrating it before its 30-day expiration.
- We will revisit this ADR if the application becomes a disposable single-user prototype, or if cost, compliance, availability, or operational requirements require a different database or managed provider.

## Alternatives considered

- **SQLite:** rejected for the deployed MVP because its database is a local file that would be lost from Render's ephemeral web-service filesystem, and its write-concurrency model is a weaker fit for multiple clinic staff updating referrals. It remains acceptable for small isolated tests only if those tests also run against PostgreSQL before release.
- **JSON or CSV files:** rejected because they would recreate many problems of the current spreadsheet workflow and would require the application to implement relationships, uniqueness, transactions, and concurrent-write protection itself.

## Sources consulted

- [PostgreSQL constraints](https://www.postgresql.org/docs/current/ddl-constraints.html)
- [PostgreSQL transactions](https://www.postgresql.org/docs/current/tutorial-transactions.html)
- [Create and Connect to Render Postgres](https://render.com/docs/postgresql-creating-connecting)
- [Render free-service limitations](https://render.com/docs/free)
- [Render Postgres recovery and backups](https://render.com/docs/postgresql-backups)

> Created with assistance from OpenAI Codex to document the PostgreSQL decision and verify its data-integrity and hosting tradeoffs; the team must verify it against the MVP data model and linked provider documentation before merging.

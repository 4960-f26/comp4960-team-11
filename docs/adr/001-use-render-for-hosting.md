# ADR-001: Use Render for MVP Hosting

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

Our FastAPI MVP needs a public deployment so the team can demonstrate the complete referral flow outside a developer's local environment. We need to deploy a walking skeleton by Fri Oct 9, and the repository already uses GitHub Actions, Python 3.12, uv, pytest, and Ruff. Because the project is a course MVP, the team needs a low-cost service that can deploy from GitHub without requiring us to configure and maintain a server. This decision covers demonstrations with synthetic or approved de-identified data; it does not approve storing real patient data on the selected service.

## Decision

We will host the FastAPI MVP on a Render web service connected to our GitHub repository, using Uvicorn as the ASGI server.

## Consequences

**Positive:**

- Render provides a documented FastAPI deployment path and a public `onrender.com` URL, allowing us to deploy the walking skeleton without managing a virtual machine, network configuration, or TLS certificates.
- Git-based deployment fits our existing pull-request workflow, and Render can wait for our GitHub Actions checks to pass before automatically deploying the selected branch.
- Render supports environment variables, application health checks, and Python build and start commands, so secrets and deployment configuration do not need to be committed to the repository.
- A free web-service instance is sufficient for low-traffic classroom demonstrations and lets the team validate deployment before committing to paid infrastructure.

**Negative / tradeoffs:**

- Render's free web services spin down after 15 minutes without traffic, so the first request after an idle period can take about a minute while the service starts.
- Render services use an ephemeral filesystem by default. Referral records stored in a local SQLite file would be lost after a restart, redeploy, or free-service spin-down, so durable data requires an external datastore.
- The free service is intended for testing and demonstrations rather than production. Hosting real patient data would require a separate security, privacy, compliance, availability, and cost review.
- Our deployment will depend on Render's platform, configuration model, quotas, and pricing, making a later move to another provider additional work.

**Follow-ups:**

- Add FastAPI and Uvicorn to the locked project dependencies, then configure Render to install with uv and start Uvicorn on `0.0.0.0` using Render's `$PORT` environment variable.
- Add an HTTP health endpoint and configure Render to deploy the main branch only after GitHub Actions checks pass.
- Use only synthetic or approved de-identified data for the walking skeleton, and select an external persistent datastore before the application depends on saved referral records across deployments.
- We will revisit this ADR if the MVP requires always-on response times, persistent local storage, real patient data, or security and compliance guarantees that the selected Render plan cannot provide.

## Alternatives considered

- **Railway:** Railway also supports FastAPI deployments from GitHub, but its free plan provides a limited monthly usage credit. We selected Render for the classroom MVP because its free web-service limits are predictable for a low-traffic demonstration and its documented deployment controls fit our existing GitHub Actions workflow. We would reconsider Railway if Render's cold starts or service limits interfere with demonstrations.
- **A self-managed virtual machine:** rejected because configuring the operating system, TLS, process supervision, deployments, monitoring, and security updates would take time away from the referral workflow before the walking-skeleton deadline.

## Sources consulted

- [Deploy a FastAPI App — Render documentation](https://render.com/docs/deploy-fastapi)
- [Deploy for Free — Render documentation](https://render.com/docs/free)
- [Deploying on Render — Render documentation](https://render.com/docs/deploys)
- [Web Services — Render documentation](https://render.com/docs/web-services)
- [Deploy a FastAPI App — Railway documentation](https://docs.railway.com/guides/fastapi)
- [Railway Pricing Plans](https://docs.railway.com/pricing/plans)

> Created with assistance from OpenAI Codex to document the Render hosting decision and verify current platform tradeoffs; the team must verify it against the MVP requirements and linked provider documentation before merging.

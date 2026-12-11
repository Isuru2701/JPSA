# Production Alpha Readiness Audit

**Status:** No-go for an external, internet-facing production alpha  
**Audited:** 2026-08-10  
**Scope:** Current `self-authoring/app` working tree (React PWA, Fastify API, Prisma/Postgres, Docker Compose)

## Executive decision

The application has a sound foundation for a small self-hosted writing product, and its production build succeeds. It is not yet safe or operationally ready for external alpha testers because account recovery, dependency security, sensitive-data handling, AI spend controls, deployment hardening, and release quality controls have material gaps.

A trusted, operator-assisted internal pilot is possible only after the P0 items below are closed or the affected functionality is disabled.

## Checks completed

| Check | Result |
| --- | --- |
| `pnpm build` | Passed for shared, API, and web packages |
| `pnpm --filter api exec prisma validate` | Passed |
| `docker compose config --quiet` | Passed |
| `pnpm audit --prod --audit-level=high` | Failed: 20 vulnerabilities (1 critical, 15 high, 4 moderate) |
| Automated tests / CI | No test suites, lint script, or CI workflow found |

This was a source and configuration audit. It did not run a live deployment, send mail, call OpenAI, mutate a database, or perform a backup/restore drill.

## Release blockers

### 1. Password reset leaks a usable credential and cannot deliver email

The API creates a reset token and writes the full reset URL to application logs, rather than sending an email. The UI nevertheless tells the user to check their inbox.

- Evidence: [`apps/api/src/routes/auth.ts`](apps/api/src/routes/auth.ts#L99-L114), [`apps/web/src/pages/ForgotPasswordPage.tsx`](apps/web/src/pages/ForgotPasswordPage.tsx#L34-L48)
- Risk: Log readers can take over accounts; users cannot reliably recover an account; query-string tokens can also reach browser history and proxy logs.
- Exit gate: Never log a reset token or URL. Integrate and test a mail provider, or remove/disable password reset for the alpha. Redact reset query strings at the edge and set an appropriate referrer policy.

### 2. Sessions remain valid after credential recovery

Sessions are stateless JWTs valid for 30 days. Password reset, password change, and logout do not invalidate issued tokens.

- Evidence: [`apps/api/src/auth.ts`](apps/api/src/auth.ts#L4-L29), [`apps/api/src/routes/auth.ts`](apps/api/src/routes/auth.ts#L143-L147), [`apps/api/src/routes/account.ts`](apps/api/src/routes/account.ts#L19-L32)
- Risk: A stolen session can continue to access user data after the owner changes their password.
- Exit gate: Add a server-validated session/token version or short-lived access tokens with refresh-token rotation, then test reset, password change, logout, and account deletion.

### 3. Production dependencies have known vulnerabilities

The production dependency scan found 1 critical, 15 high, and 4 moderate vulnerabilities. Reported paths include `bcrypt → node-pre-gyp → tar`, Fastify transitive packages, and React Router.

- Evidence: `pnpm audit --prod --audit-level=high`; [`apps/api/package.json`](apps/api/package.json), [`apps/web/package.json`](apps/web/package.json), [`pnpm-lock.yaml`](pnpm-lock.yaml)
- Risk: Known vulnerable code ships in the deployed image.
- Exit gate: Upgrade or replace affected packages, regenerate and review the lockfile, rebuild images, and require a clean production audit.

### 4. Sensitive AI processing is inaccurately disclosed and unbounded

The consent UI says that only written reflections are sent to OpenAI. The server prompt includes all Present Authoring assessment answers as well as reflections. The endpoint has no per-user quota, rate limit, persisted consent record, string-length limits, or runtime validation of model output.

- Evidence: [`apps/web/src/pages/PresentAuthoringPage.tsx`](apps/web/src/pages/PresentAuthoringPage.tsx#L255-L269), [`apps/api/src/ai/prompt-template.ts`](apps/api/src/ai/prompt-template.ts#L63-L105), [`apps/api/src/ai/present-overview.ts`](apps/api/src/ai/present-overview.ts#L15-L49), [`apps/api/src/routes/authoring.ts`](apps/api/src/routes/authoring.ts#L268-L308)
- Risk: Testers cannot give informed consent; a user can create unbounded model cost; malformed model data can be stored and rendered.
- Exit gate: Correct the disclosure, record policy-versioned consent server-side, cap input/output and spend, add per-user limits, validate output with Zod, and publish an alpha privacy notice. Self-host or explicitly disclose the Google Fonts request in [`apps/web/index.html`](apps/web/index.html#L14-L19).

### 5. AI overview caching and dashboard state use inconsistent storage

The dashboard and API cache read `UserProfile.presentOverview`, but no code creates a `UserProfile`. Generated overviews are written into `AuthoringDocument.data.overview` instead.

- Evidence: [`apps/api/prisma/schema.prisma`](apps/api/prisma/schema.prisma#L41-L60), [`apps/api/src/routes/authoring.ts`](apps/api/src/routes/authoring.ts#L285-L304), [`apps/api/src/routes/profile.ts`](apps/api/src/routes/profile.ts#L7-L18), [`apps/web/src/pages/DashboardPage.tsx`](apps/web/src/pages/DashboardPage.tsx#L65-L140)
- Risk: The dashboard can show an incorrect overview state, and direct/repeated API calls can trigger unnecessary billable generation.
- Exit gate: Choose one persisted source of truth, make overview generation idempotent, and add integration tests covering generation, refresh, dashboard display, and repeat requests.

### 6. Autosave can overwrite newer writing

The client can send concurrent autosave requests, while the API upserts document data without a revision or concurrency condition.

- Evidence: [`apps/web/src/lib/useAutosave.ts`](apps/web/src/lib/useAutosave.ts#L15-L68), [`apps/api/src/routes/authoring.ts`](apps/api/src/routes/authoring.ts#L242-L265)
- Risk: A slower older request can finish after a newer request and overwrite the user's latest reflections.
- Exit gate: Serialize saves on the client or add server-side optimistic concurrency/versioning. Test deliberately delayed and out-of-order requests.

### 7. The default deployment path is not production-safe

Docker Compose exposes the API directly on port 3001, uses a checked-in Postgres password, serves HTTP only, and has no API/web health checks, backup strategy, recovery runbook, or external monitoring.

- Evidence: [`docker-compose.yml`](docker-compose.yml#L1-L48), [`docker/nginx.conf`](docker/nginx.conf#L1-L17), [`apps/api/src/index.ts`](apps/api/src/index.ts#L23-L66)
- Risk: Sensitive data and sessions lack a complete transport/operations boundary; an API can report healthy despite a database outage; a host or volume failure can permanently lose user writing.
- Exit gate: Keep API and Postgres on private networks, terminate HTTPS at a hardened ingress, add static-app security headers, use managed secrets and non-default DB credentials, add readiness checks with a DB query, configure backups/PITR, and complete a restore drill.

### 8. There is no release safety net

The repository has build scripts but no automated test suite, lint command, or CI workflow. The working tree also contains substantial uncommitted release work.

- Evidence: [`package.json`](package.json#L1-L11), [`apps/api/package.json`](apps/api/package.json#L1-L34), [`apps/web/package.json`](apps/web/package.json#L1-L28)
- Risk: Security, migration, autosave, and authoring-flow regressions can ship without detection or review.
- Exit gate: Add CI for typecheck/build, tests, dependency audit, container build, and migration validation. Commit and review the release candidate, then run a staging smoke suite.

### 9. Content and trademark rights are not documented

The README says programme material came from a Notion scrape, while the public landing page calls the product an unofficial reimplementation. No licence, notice, or rights record was found.

- Evidence: [`README.md`](README.md#L14-L18), [`packages/shared/scripts/build-items.ts`](packages/shared/scripts/build-items.ts#L5-L51), [`apps/web/src/pages/LandingPage.tsx`](apps/web/src/pages/LandingPage.tsx#L269-L274)
- Risk: A disclaimer does not establish the right to publish programme copy, prompts, assessments, or use a third-party name.
- Exit gate: Obtain written content/trademark clearance and document the provenance and licence for all shipped material before a public test.

## Other material gaps

- The root Docker Compose configuration requires a root `.env`, but no root `.env.example` exists. The landing page instead instructs users to create `apps/api/.env`. See [`docker-compose.yml`](docker-compose.yml#L24-L31), [`README.md`](README.md#L18-L19), and [`apps/web/src/pages/LandingPage.tsx`](apps/web/src/pages/LandingPage.tsx#L221-L245).
- README API documentation still lists removed `/ocean` endpoints. See [`README.md`](README.md#L65-L78) and current route registration in [`apps/api/src/index.ts`](apps/api/src/index.ts#L54-L59).
- The current health endpoint returns success without checking Postgres connectivity. See [`apps/api/src/index.ts`](apps/api/src/index.ts#L59-L59).
- Existing `.gitignore` and `.dockerignore` rules prevent accidental inclusion of `.env` files in source/build context, but they are not a secret-management system. Rotate any credential used on shared hardware or in a deployed environment and reject example values at startup.

## Existing strengths

- HTTP-only, `SameSite=Strict` session cookies with `Secure` in production: [`apps/api/src/auth.ts`](apps/api/src/auth.ts#L32-L57)
- Password hashing with bcrypt and hashed reset-token storage: [`apps/api/src/routes/auth.ts`](apps/api/src/routes/auth.ts#L29-L31), [`apps/api/src/routes/auth.ts`](apps/api/src/routes/auth.ts#L55-L58)
- Per-user authorization on authoring/account routes: [`apps/api/src/auth.ts`](apps/api/src/auth.ts#L91-L104), [`apps/api/src/routes/authoring.ts`](apps/api/src/routes/authoring.ts#L196-L265)
- Zod request validation and a 2 MB API body limit: [`apps/api/src/routes/authoring.ts`](apps/api/src/routes/authoring.ts#L26-L189), [`apps/api/src/index.ts`](apps/api/src/index.ts#L23-L45)
- Targeted auth-route rate limits, Helmet, and sensitive-header/body log redaction: [`apps/api/src/index.ts`](apps/api/src/index.ts#L24-L52), [`apps/api/src/routes/auth.ts`](apps/api/src/routes/auth.ts#L36-L151)
- Client-side export and cascading account deletion: [`apps/web/src/components/DataExportMenu.tsx`](apps/web/src/components/DataExportMenu.tsx#L37-L52), [`apps/api/src/routes/account.ts`](apps/api/src/routes/account.ts#L58-L62)

## Release gates

### P0 — Before any external tester

1. Resolve critical/high production dependency findings.
2. Remove reset-token logging; ship verified mail delivery or disable password reset.
3. Add session invalidation after password reset/change.
4. Fix AI disclosure, consent, cost limits, cache/idempotency, and runtime output validation.
5. Prevent stale autosaves from overwriting newer content.
6. Secure deployment with TLS, private networking, managed secrets, backups, and a tested restore.
7. Confirm content and trademark rights.

### P1 — Before an invitation-only alpha

1. Add a root `.env.example`, deployment/incident runbook, and support contact.
2. Correct stale API documentation and the Docker setup instructions.
3. Add a tester allowlist or registration kill switch.
4. Add API/web health checks, database readiness, error telemetry, and alerts.
5. Add automated tests and CI for the release-critical paths.

### P2 — Alpha exit criteria

Run the following against a staging environment:

- Registration, login, logout, reset, password change, account deletion, and session revocation
- Present/Past/Future authoring, export, and Life Narrative flows
- Network loss, retry, page-close, offline/PWA, and autosave-race scenarios
- AI consent, quota, caching/idempotency, malformed-output, and provider-failure scenarios
- Migration deployment, rollback procedure, backup restoration, and alerting
- Mobile, keyboard, and screen-reader accessibility smoke tests

## Recommended release decision

**Do not open registration to external users until P0 is complete.** After P0 and P1, launch as a small invitation-only alpha with active monitoring, a documented support path, backups, and a practiced rollback/restore process.

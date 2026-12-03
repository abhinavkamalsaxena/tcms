# TestFlow — Test Case Management System

Full-stack TCMS built with React 18 + Vite, Node.js + Express, PostgreSQL, Redis and Recharts. Includes JWT authentication, four roles, project/team management, test cases and steps, suites, execution records, defects, audit history, analytics, CSV export and test-case version snapshots.

## Deployment topology

Recommended Vercel deployment uses **two Vercel projects**:

1. `frontend/` as the React/Vite site.
2. `backend/` as an Express serverless API (`backend/vercel.json`, `backend/api/index.js`).

Use managed services for PostgreSQL (Neon or Supabase), Redis (Upstash), and object storage (S3-compatible provider) if attachments are enabled later. Vercel serverless functions do not provide a durable local filesystem or a long-running Redis process.

## Deploy to Vercel

### A. Provision data services

1. Create a PostgreSQL database on Neon or Supabase.
2. Copy its pooled connection string into the backend Vercel project's `DATABASE_URL` environment variable. For Neon, enable SSL; set `PGSSLMODE=require`.
3. Create an Upstash Redis database and set `REDIS_URL` to its Redis TLS URL.
4. Generate a long random secret (at least 32 characters) and set `JWT_SECRET`.

### B. Deploy backend

1. Import this repository into Vercel.
2. Create a Vercel project with **Root Directory = `backend`**.
3. Vercel should detect `backend/vercel.json`; the Express app is served by `api/index.js`.
4. Add environment variables: `DATABASE_URL`, `PGSSLMODE=require`, `REDIS_URL`, `JWT_SECRET`, `NODE_ENV=production`, and `CLIENT_ORIGIN` (the frontend URL; update after deploying the frontend).
5. Deploy and test `https://YOUR-API.vercel.app/health`.
6. Run the SQL in `backend/db/schema.sql` in your managed PostgreSQL provider's SQL editor. This is a one-time schema setup; do not execute schema initialization on every serverless request.
7. Seed sample users/project from a trusted machine with the backend `DATABASE_URL` configured: `cd backend && npm install && npm run seed`. Do not expose seed credentials in production. Change demo passwords or remove demo users before public launch.

### C. Deploy frontend

1. Create another Vercel project from the same repository with **Root Directory = `frontend`**.
2. Set `VITE_API_URL=https://YOUR-API.vercel.app` (no trailing slash).
3. Deploy. Set backend `CLIENT_ORIGIN` to the deployed frontend origin and redeploy backend.

### D. Smoke test

- Open the frontend URL and sign in.
- Test each role using the demo accounts below (only after running the seed script).
- Verify `/health`, `/api/auth/login`, projects, test cases, execution, and analytics.
- Check browser Network/Console and Vercel Function Logs if a request fails.

## Local development without Docker

Requirements: Node.js 20+, PostgreSQL and Redis (local installs or hosted services).

1. Copy `.env.example` to `.env` in the repository root and set `DATABASE_URL`, `REDIS_URL`, and `JWT_SECRET`.
2. Start PostgreSQL and Redis.
3. Apply schema: run `backend/db/schema.sql` in PostgreSQL, or run `npm run seed` from `backend` (the seed script also applies schema).
4. Terminal 1: `cd backend && npm install && npm run dev`.
5. Terminal 2: `cd frontend && npm install && npm run dev`.
6. Open `http://localhost:5173`.

Vite proxies `/api` to `http://localhost:4000` locally. To use Docker, update `.env` with the service hostnames from `docker-compose.yml`, then run `docker compose up --build`; run `cd backend && npm run seed` after the database is healthy.

## Demo accounts

Seed script creates the following accounts, all initially using `DemoPass123!`:

| Role | Email |
|---|---|
| Admin | `admin@demo.test` |
| Test Lead | `lead@demo.test` |
| Tester | `tester@demo.test` |
| Read-only | `viewer@demo.test` |

These are development-only credentials. Never use them on a public production deployment.

## Roles

- **admin**: global project and user administration, authoring and execution.
- **test-lead**: project/test-case/suite management, execution, reports and audit visibility.
- **tester**: execute tests, record results and create defects.
- **read-only**: view projects, test cases, suites, execution history and analytics; no mutations.

Backend permissions are enforced using JWT claims and route middleware. Frontend controls are additionally hidden or disabled based on role; frontend checks are not a security boundary.

## API overview

All endpoints except registration/login and `/health` require `Authorization: Bearer <JWT>`.

| Area | Endpoints |
|---|---|
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` |
| Projects | `GET/POST /api/projects`, `PUT/DELETE /api/projects/:id`, `GET /api/projects/:id/members` |
| Cases | `GET/POST /api/testcases`, `GET/PUT/DELETE /api/testcases/:id`, `POST /api/testcases/bulk` |
| Suites | `GET/POST /api/suites`, `GET /api/suites/:id/cases`, `POST /api/suites/:id/cases`, `POST /api/executions/suite/:suiteId/run` |
| Execution | `GET/POST /api/executions`, `GET /api/executions/:id` |
| Analytics | `GET /api/analytics?project_id=...` |
| Defects | `GET/POST /api/defects`, `PATCH /api/defects/:id` |
| Audit | `GET /api/audit?project_id=...` (admin/test-lead) |
| Users | `GET /api/users`, `PUT /api/users/:id/role`, `PATCH /api/users/:id/active` (admin) |
| Docs | `/api-docs` (Swagger UI) |

## Caching and rate limits

- Analytics: 15 minutes.
- Test suites: 30 minutes.
- Project metadata: 1 hour.
- Cache invalidation occurs on relevant writes.
- Auth: 5 requests / 15 minutes.
- Test case routes: 100 requests / hour.
- Execution routes: 200 requests / hour.
- Analytics: 50 requests / hour.

## Security and production checklist

- Use a strong `JWT_SECRET`, HTTPS, managed database credentials and least-privilege database users.
- Restrict CORS to the frontend origin; never use wildcard origins in production.
- Keep demo accounts disabled or change their passwords before public access.
- Configure database backups, connection pooling and monitoring.
- File upload binaries are intentionally not accepted by the API yet. Add a managed object-storage provider with signed upload URLs, MIME/type/size checks and malware scanning before enabling attachments.
- Email, CI/CD integrations, scheduled runs, Excel import/export and full cross-project authorization policies are extension work, not claimed as complete.
- Vercel serverless functions are stateless; Redis/Postgres must be external managed services.

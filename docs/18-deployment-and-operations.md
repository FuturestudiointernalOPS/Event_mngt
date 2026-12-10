# 18 — Deployment and operations

Target: one API process (plus optional worker), one static web build, PostgreSQL on
Supabase (database only), Redis, an S3-compatible bucket and an e-mail provider.

## 1. Database (Supabase)

1. In `apps/api/.env` (see `.env.example`), fill in `DATABASE_URL` and `APP_DATABASE_URL` with the two
   **Session pooler** URLs (`sslmode=no-verify`, see `AGENTS.md`).
2. Prepare the database, and run it again after every migration:

   ```sh
   npm start                         # add `-- --seed` for the demo workspace (not in production)
   ```

   It applies the migrations (including the permission catalogue), creates the `platform_app`
   runtime role with the password from `APP_DATABASE_URL`, revokes the Supabase Data API roles
   (`supabase-lockdown.sql`) and applies the row-level security policies.
3. `DATABASE_URL` is the **owner** URL (migrations only). The API connects with
   `APP_DATABASE_URL`, the `platform_app` URL. Never run the API as the owner: owners bypass
   RLS and silently disable the second isolation layer.
4. `npm start` prepares that database and runs the local app against it. It applies pending migrations each time: never point it at production casually.

## 2. Configuration

Everything is validated at boot; a missing value stops the process with a list of problems.
See `apps/api/.env.example`. Production essentials:

| Variable | Notes |
| --- | --- |
| `DATABASE_URL` | Owner pooler URL, used by migrations |
| `APP_DATABASE_URL` | `platform_app` pooler URL, used by the API |
| `JWT_ACCESS_SECRET` | ≥ 32 chars; also derives the MFA encryption key and (unless set) the badge key |
| `BADGE_SIGNING_SECRET` | Set explicitly in production; rotating it invalidates all issued badges |
| `WEB_APP_URL`, `CORS_ORIGINS` | The public web origin |
| `TRUST_PROXY` | Number of reverse-proxy hops (1 behind a single load balancer); required for correct per-IP rate limits |
| `REDIS_URL` | Enables durable queued e-mail and export jobs; without it both run in-process |
| `JOBS_WORKER_ENABLED` | `false` on API-only instances when a separate worker runs |
| `EMAIL_PROVIDER`, `EMAIL_FROM` | **Only the console adapter is implemented today**: nothing is sent externally until a provider adapter is added (`17-implementation-status.md`) |
| `STORAGE_PROVIDER` | `local` (default) writes uploads to `LOCAL_STORAGE_DIR` and serves them at `PUBLIC_API_URL/static`. Single-server only: a multi-instance deployment must move to an object store. `console` only logs. `s3` writes to an S3-compatible bucket, including Supabase Storage: see below |
| `LOCAL_STORAGE_DIR` | Directory for the local provider, resolved from the API working directory. Mount a persistent volume here |
| `PUBLIC_API_URL` | The origin the browser uses to fetch uploaded files; must be reachable and match the API's public address |
| `S3_*` | Reserved for the object-store adapter; unused today |
| `RATE_LIMIT_DEFAULT_LIMIT`, `RATE_LIMIT_DEFAULT_WINDOW_SECONDS` | Fallback only; production routes carry explicit budgets |
| `RATE_LIMIT_RETENTION_HOURS` | How long fixed-window counters are kept; default 48 |

**Supabase Storage.** In the Supabase dashboard, open Storage > S3 access keys, create a key and put
`S3_ACCESS_KEY_ID` and `S3_SECRET_ACCESS_KEY` in `apps/api/.env`. Then run `npm run storage:supabase`:
it creates the public `media` bucket, copies the local images there, rewrites their addresses in the
database and sets the other `S3_*` variables. Local files are kept.

Never put any of these in the web build: the browser only knows the API origin.

## 3. Processes

- **API**: `node apps/api/dist/main.js` (build with `npm run build`). Health:
  `/api/v1/health` (liveness), `/api/v1/health/ready` (database).
- **Workers** run inside the API by default. To scale: run API instances with
  `JOBS_WORKER_ENABLED=false` and one or two worker instances with it `true`. Mail and export
  jobs are claimed durably, so several workers do not duplicate them.
- **Web**: `npm run build -w @event-platform/web`, serve `apps/web/dist` as static files with
  an SPA fallback to `index.html`. Serve `/sw.js` with `Cache-Control: no-cache`. Do **not**
  cache `/api/` at the CDN.
- Terminate TLS in front; the API sets secure cookies in production.

## 4. First start

```sh
SEED_ADMIN_EMAIL=you@example.com SEED_ADMIN_PASSWORD='…' npm run db:seed
```

creates the first platform administrator. Turn on two-factor authentication for that
account straight away (`/account/security`).

## 5. Backups and recovery

- Enable Supabase point-in-time recovery or daily backups; note the retention window.
- **Drill before the beta** (quality gate E8.4): restore the latest backup into a scratch
  project, point a staging API at it, and run the journey specs. Record the time it took.
- Redis holds only transient jobs (queued e-mails, schedules). Losing it loses pending
  e-mails, not data; accounts and registrations live in PostgreSQL.
- Uploaded images live wherever the storage provider puts them. With the local provider that
  is `LOCAL_STORAGE_DIR` on the API host: back that directory up with the database, or the
  workspace logos and event banners are lost on a rebuild. An object-store adapter removes
  that step once it exists.

## 6. Staging validation (before production)

Build the staging environment with production-shaped settings, then prove the journey on it.
A local green run is not evidence that the hosted stack works: the pooler, the runtime role,
Redis, the bucket and the e-mail provider all change behaviour.

1. Create the project in the region recorded for **D3** (`11-open-decisions.md`).
2. Apply migrations as the owner, then `tenant-rls.sql`, then create or verify
   `platform_app`. The API must connect as that role, never the owner.
3. Deploy the API and the static web build; set `TRUST_PROXY`, `REDIS_URL` and
   `PUBLIC_API_URL` explicitly. Keep `STORAGE_PROVIDER=local` with a persistent volume for
   a single API instance, or add the object-store adapter before running more than one.
   `EMAIL_PROVIDER` stays `console` until the e-mail adapter is implemented.
4. Check `GET /api/v1/health` and `GET /api/v1/health/ready`.
5. Run the HTTP journeys against staging (they skip themselves when the variables are
   absent, so a skipped run is not a pass):

   ```sh
   E2E_BASE_URL='https://api.staging.example' \
   TEST_OWNER_DATABASE_URL='<owner url>' \
   TEST_APP_DATABASE_URL='<platform_app url>' \
   npm run test:e2e -w @event-platform/api
   ```

6. Run the isolation suite with the staging database URLs:

   ```sh
   DATABASE_URL='<owner url>' APP_DATABASE_URL='<platform_app url>' \
   npm run test:isolation -w @event-platform/api
   ```

7. Run the browser journeys against the deployed web app (`apps/web/e2e`, Playwright).
8. Run the load test (`apps/api/scripts/load-test.ts`) with the peak from **D6**.
9. Exercise the failure modes by hand: repeated bad logins return 429, cookies are
   `Secure`, CORS rejects another origin, a suspended workspace fails closed, a revoked
   badge is refused, and the backup restore drill still works.

Record the date, the deployed revision, the region and the measured numbers in the release
notes. Until this section has been run against the real host, Phase 7 stays "partly".

## 7. Security checklist before go-live

- [ ] API connects as `platform_app`; `\du` shows no `BYPASSRLS`, not owner.
- [ ] `tenant-rls.sql` applied after the last migration; isolation spec green against staging.
- [ ] Rate limits on, `TRUST_PROXY` correct (test: repeated bad logins return 429).
- [ ] HTTPS everywhere; `Secure` cookies; CORS limited to the web origin.
- [ ] Secrets only in the host's secret store; none in the repository or the web build.
- [ ] `npm audit` reviewed (never `npm audit fix`, see `AGENTS.md`).
- [ ] Platform administrators have two-factor authentication on.
- [ ] Retention period decided and configured (`11-open-decisions.md`, D2).
- [ ] Backup restore drill done.

## 8. Routine operations

- **Suspend a workspace**: Super Admin console (`/platform`).
- **Erase a person**: registrations tab → Erase.
- **A participant lost their badge**: registrations tab → open the registration → Reissue badge (shows the code once; the old badge stops working).
- **A participant asks for their data or erasure**: they can do it themselves from the `/participant` link in their badge e-mail (My data). Staff can also erase from the registrations tab.
- **Purging expired personal data**: Data retention (workspace menu) → set the months, Preview, then Erase now. It is manual; schedule a reminder after each event.
- **Real e-mail / storage**: set `EMAIL_PROVIDER=resend` with `RESEND_API_KEY`, `STORAGE_PROVIDER=s3` with the `S3_*` variables and `S3_PUBLIC_BASE_URL`. Send a test registration and check the badge e-mail and a logo upload before the beta.
- **Audit**: workspace → Audit log.

## Local development

Fill in the two database URLs in `apps/api/.env`, then run `npm start` (API :4000, web :5173).
Supabase is the only database: there is no local PostgreSQL or SQLite mode. The tenant isolation,
HTTP journey and browser specs need a separate, disposable PostgreSQL database: never point them
at the Supabase project that holds real data.

## Demo data

`npm start -- --demo` adds fictitious organisations, staff accounts (`*.demo.test`), unlisted events in several states,
registrations, check-ins, showcase, meetings, introductions and outcomes.
The accounts use `DEMO_PASSWORD`, or `SEED_ADMIN_PASSWORD`. Never run it on real data.

## Showing the app to people in the same room

`npm run start:salle` is `npm start` opened to the network: it prints `http://<address>:5173`, which
others on the same Wi-Fi open in their browser. E-mailed links use that address.

- Allow Node to accept connections if macOS asks. Some Wi-Fi networks forbid devices from reaching
  each other: use a phone hotspot then.
- It is plain http, so browsers refuse the camera on other devices. Scan from this computer at
  `http://localhost:5173`, or type the badge reference.
- It is the development server, on the database of `apps/api/.env`: use it on a trusted network only,
  and stop it afterwards.

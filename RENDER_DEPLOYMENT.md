# Render Deployment

## Prepared service

[`render.yaml`](./render.yaml) defines a single Node Web Service for
`XueShadow/Cyvora-`, branch `main`, with automatic deploys turned off. This
file is prepared for operator review; it does not create or deploy a service.
The Web Service uses Render's `free` plan to avoid provisioning spend. Free
instances can spin down and are suitable only for a controlled staging/smoke
deployment, not the production administrator console. Production needs an
always-on plan and explicit cost approval.

The service builds using `npm ci`, `npm run check:deployment`, and
`npm run build`, then starts with `npm start`. The start command binds to
`0.0.0.0` and uses Render's assigned `PORT`; it does not hardcode the local
development port. Render health checks use `/api/health/live`, which checks
only that the process can respond and does not expose configuration or claim
that Supabase or Redis is ready.

## Required environment variables

Set values in the Render environment UI. The Blueprint uses `sync: false` for
operator-supplied values. Never commit credentials or put them in
`NEXT_PUBLIC_*` variables.

| Variable | Requirement |
|---|---|
| `NODE_ENV` | Blueprint sets `production`. |
| `ADMIN_ORIGIN` | Exact public HTTPS origin of the admin service; no path or query. |
| `SUPABASE_URL` | HTTPS Supabase project origin. |
| `SUPABASE_ANON_KEY` | Project public/anon key. |
| `SUPABASE_SERVICE_ROLE_KEY` | Secret server-side service-role key; never expose to browser code. |
| `ADMIN_SESSION_SECRET` | Base64 value decoding to exactly 32 cryptographically random bytes. |
| `UPSTASH_REDIS_REST_URL` | HTTPS Upstash REST endpoint. |
| `UPSTASH_REDIS_REST_TOKEN` | Secret Upstash REST token. |
| `TRUSTED_PROXY_HOPS` | Integer 1–10, established from observed Render forwarding behavior before enabling admin traffic. |
| `PORT` | Assigned by Render; do not set it manually. |

`npm run check:deployment` validates required variable presence and safe
formats. It does not authenticate to Supabase, verify Redis connectivity, or
prove that the forwarded client IP chain is trustworthy. The app deliberately
fails closed for production rate limits when proxy or Redis settings are
missing/invalid.

## Operator deployment sequence

1. Import the root `render.yaml` from the `main` branch and review the service
   name, free plan, manual deploy setting, build/start commands, and health
   path. Do not deploy production on the free plan.
2. Set the Render secrets and public origin. Do not copy any service-role key
   into `NEXT_PUBLIC_*`.
3. Before allowing administrator logins, verify the Render
   `X-Forwarded-For` chain and set `TRUSTED_PROXY_HOPS` to the measured value;
   do not guess the count. Verify Upstash rate limiting from the deployed
   service.
4. Verify Supabase Auth allowed origins and the recovery callback
   `<ADMIN_ORIGIN>/password/reset`. Confirm the admin schema migration and
   required RLS/function policies are already applied to the intended staging
   database. Do not run production migrations as part of this deployment.
5. Deploy to staging only. Verify login, verified email, MFA enrollment and
   AAL2, session invalidation, authorization boundaries, audit logging, rate
   limits, and CSP. The liveness endpoint is not a readiness or security
   verification.
6. Keep automatic deploys off. Use an explicit operator-triggered deployment
   after reviewing each change.
7. Keep the existing Laravel administrator panel active until staging feature
   parity and the cutover are explicitly approved.

No Render service has been provisioned and no deployment has been run by
preparing this configuration.

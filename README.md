# Kharcha: daily expense management SaaS

Laravel 13 REST API (Sanctum) · React 19 + TypeScript · Tailwind CSS 4 · TanStack Query · MySQL 8.4

## Run it
Needs PHP 8.3+ (pdo_mysql, pdo_sqlite), Composer, Node 22.22+ and Docker (or your own MySQL).
On Windows, run the commands in WSL or Git Bash.

    docker compose up -d --wait     # MySQL
    ./setup.sh                      # creates ./api, installs, migrates, seeds
    cd api && php artisan serve     # API on :8000

In a second terminal:

    cd frontend && npm install && npm run dev    # http://localhost:5173

Demo login (local only): `demo@example.com` / `password`

Tests (in-memory SQLite): `cd api && php artisan test`

Own MySQL: `DB_DATABASE=... DB_USERNAME=... DB_PASSWORD=... ./setup.sh`

## Layout
    backend/    files copied over a fresh Laravel app by setup.sh
    frontend/   React single-page app
    api/        the generated Laravel app (edit here after setup)

## Features
- Sign up creates a workspace (tenant) with six default categories
- Expenses: add, edit, delete, search, filter, paginate
- Monthly dashboard, daily chart, category budgets
- Free plan (50 new expenses a month) and Pro plan (unlimited, CSV export)

## API (`/api/v1`, `Authorization: Bearer <token>`)
| Method | Path | Purpose |
|---|---|---|
| POST | /register, /login | get a token (expires in 7 days) |
| POST | /logout | revoke the token |
| GET | /me | user and workspace |
| GET | /dashboard?month=YYYY-MM | monthly summary |
| GET, POST | /expenses | list (from, to, category_id, search, page), create |
| PUT, DELETE | /expenses/{id} | update, delete |
| GET | /expenses/export | CSV (Pro) |
| GET, POST | /categories | list, create |
| PUT, DELETE | /categories/{id} | update, delete |
| GET, PUT | /billing | plan and usage, demo plan switch |

## Design notes
- One database, rows scoped by `workspace_id` through a global scope that returns nothing without a user.
- Money is stored as integer minor units.
- The plan limit is checked under a row lock.

## Before going live
- Set `BILLING_DEMO_MODE=false`, `APP_ENV=production`, `APP_DEBUG=false`.
- Add a payment gateway (Razorpay or Stripe) with verified webhooks; no real payments exist yet.
- Add email verification and password reset.
- The token is kept in localStorage. For a same-domain deployment, consider Sanctum cookie auth.
- Serve `frontend/dist` and `/api` from one domain (or configure CORS and the API base URL).
- Not included: team invites, recurring expenses, receipt uploads.

## Deploy with GitHub and Railway

GitHub stores the source code; Railway runs the app and its persistent MySQL database.
The root `Dockerfile` builds the React app and a fresh Laravel 13 app, then applies the
tracked source from `backend/`. The `api/` directory is generated locally by `setup.sh`
and is intentionally not required in the GitHub repository.

1. Push this project to a GitHub repository.
2. In Railway, create a project from that GitHub repository and add a MySQL service.
   Railway reads the root `railway.json` and builds the web service with the `Dockerfile`.
3. Add these variables to the web service, using Railway's variable references for the
   MySQL service:

       APP_KEY=<generate with: cd api && php artisan key:generate --show>
       APP_URL=https://<your-Railway-domain>
       DB_HOST=${{MySQL.MYSQLHOST}}
       DB_PORT=${{MySQL.MYSQLPORT}}
       DB_DATABASE=${{MySQL.MYSQLDATABASE}}
       DB_USERNAME=${{MySQL.MYSQLUSER}}
       DB_PASSWORD=${{MySQL.MYSQLPASSWORD}}

   Replace `MySQL` in the references if your database service has a different name.
   Generate `APP_KEY` locally after running `./setup.sh`; enter its output as a Railway
   secret variable. Never commit `.env` or database credentials.
4. Generate a public domain for the web service. Set `APP_URL` to that HTTPS URL.

The container runs pending migrations before starting Apache. It does not seed demo
accounts or demo expenses. `BILLING_DEMO_MODE` is disabled by default; configure real
Razorpay credentials in Railway only after the live payment flow is ready. Ensure Railway
backups are enabled for the MySQL service before storing production data.

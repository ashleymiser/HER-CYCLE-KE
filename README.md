# HerCycle Kenya

A PMOS (polyendocrine metabolic ovarian syndrome, formerly PCOS) awareness and screening web app for teenage girls in Kenya, in English and Kiswahili. A short questionnaire gives a likelihood result and a summary sheet to take to a clinician.

> **This is a screening tool, not a diagnosis, and it is not ready for real users.** The scoring still needs clinical review. See [docs/fix.md](docs/fix.md).

## Stack

Next.js (App Router), React, TypeScript, Tailwind CSS, Turso (`@libsql/client`), PDFKit. Pages and API are one app.

## Getting started

You need Node.js 20.9 or later. No Turso account is needed for local work.

```bash
npm ci
cp .env.example .env.local   # then set JWT_SECRET
npm run db:migrate
npm run dev                  # http://localhost:5173
```

Generate a secret with `openssl rand -hex 32`.

## Environment variables

| Variable | Purpose |
| --- | --- |
| `TURSO_DATABASE_URL` | `file:local.db` locally, or the `libsql://` URL from Turso |
| `TURSO_AUTH_TOKEN` | Turso token; leave empty for a local file |
| `JWT_SECRET` | Signs session cookies; at least 24 characters |
| `NEXT_PUBLIC_SUPPORT_CONTACT` | Contact shown to users who need account help. Read at build time |

Never commit `.env.local`.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server on port 5173 |
| `npm run build` | Production build and type check |
| `npm start` | Serve the production build |
| `npm test` | Run the tests (Vitest) |
| `npm run lint` | Lint with oxlint |
| `npm run db:migrate` | Create or upgrade the database tables |

Tests live in `tests/` and need Node 22.12 or later. CI runs lint, tests and build on every push.

## Project layout

```
src/app/        routes; src/app/api/ holds the API
src/views/      page components
src/components/ shared components
src/context/    language, session and questionnaire state
src/server/     database, session and PIN code (server only)
src/services/   API client
src/utils/      scoring and validation, shared by browser and server
src/i18n/       en.json and sw.json
db/             database schema
docs/           fix list and change log
```

## Pages and API

| Page | Purpose |
| --- | --- |
| `/` | Choose a language |
| `/landing` | About the app |
| `/signup`, `/login` | Phone number and 6-digit PIN |
| `/home`, `/assessment`, `/results` | Questionnaire and result (login required) |

| API route | Method |
| --- | --- |
| `/api/auth/register`, `/api/auth/login`, `/api/auth/logout` | POST |
| `/api/patient/me` | GET |
| `/api/assessments` | POST |
| `/api/reports/doctor-summary?lang=en\|sw` | GET (PDF) |
| `/api/gynecologists` | GET (placeholder, returns an empty list) |
| `/api/health` | GET |

## Accounts and sessions

- PINs are stored as salted `scrypt` hashes. Login is limited to 5 attempts per phone number in 15 minutes.
- The session is an httpOnly cookie lasting up to 30 days. Logging out ends it on every device.
- There is no self-service PIN reset yet; users are asked to contact the team.

## Translations

Add every new string to both `src/i18n/en.json` and `sw.json` under the same key, and use it through `t('some.key')`. A missing key shows as the raw key on screen. Some strings are still hard-coded.

## Deployment (Vercel)

1. Set the framework preset to Next.js and add the environment variables.
2. Run `npm run db:migrate` against the production database **before** deploying a schema change.
3. Deploy, then check `/api/health`.

The database region is still to be decided by the team.

# StudyFlow — Student Scheduler

A self-scheduling web app for K-12 and college students. Combines class schedule management, AI-powered task scheduling, Pomodoro focus mode, and study analytics into one precision instrument.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the Python FastAPI API server (port 8080)
- `pnpm --filter @workspace/student-scheduler run dev` — run the React frontend (port auto-assigned)
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- Required env: `DATABASE_URL` — Postgres connection string, `SESSION_SECRET` — JWT signing secret

## Stack

- **Frontend**: React + Vite, Tailwind CSS, Tanstack Query, Wouter, Framer Motion, Recharts
- **Backend**: Python 3 + FastAPI + uvicorn (replaces original Node.js api-server)
- **Database**: PostgreSQL + SQLAlchemy ORM (auto-creates tables on startup)
- **Auth**: JWT tokens (python-jose), bcrypt password hashing (passlib)
- **API Contract**: OpenAPI 3.1 spec → Orval codegen → React Query hooks + Zod schemas
- **Workspace**: pnpm workspaces, Node.js 24, TypeScript 5.9

## Where things live

- `artifacts/student-scheduler/src/` — React frontend pages and components
- `artifacts/api-server/python/` — Python FastAPI backend (main.py, models.py, auth.py, routers/)
- `lib/api-spec/openapi.yaml` — OpenAPI spec (source of truth for all API contracts)
- `lib/api-client-react/src/generated/` — generated React Query hooks (from codegen)
- `lib/api-zod/src/generated/` — generated Zod validation schemas (from codegen)
- `lib/db/src/schema/` — Drizzle schema (not used; Python SQLAlchemy models used instead)

## Architecture decisions

- Python FastAPI chosen as backend per user requirement; the original Node.js api-server dev script was replaced to invoke uvicorn directly
- SQLAlchemy models auto-create all tables on startup (no migration step needed in dev)
- JWT stored in localStorage as `studyflow_token`; the api-client-react custom-fetch reads it automatically
- OTP codes are logged to server stdout in development (no email service configured)
- AI auto-scheduling generates study sessions based on estimated hours, distributing them across upcoming days

## Product

- **Landing page**: marketing page with hero, features, how-it-works, testimonials
- **Auth**: Register (email/password + OTP verification) or Login
- **Onboarding wizard**: Role selection → Profile basics → School timetable OR College courses
- **Dashboard**: Today's schedule blocks + upcoming tasks sidebar + streak counter
- **Calendar**: Full weekly view with class periods, study sessions, focus blocks
- **Tasks**: Task list with AI auto-schedule, study session cards (Part X of Y)
- **Focus mode**: Full-screen Pomodoro timer with distraction blocker prompt
- **Analytics**: Weekly study chart, completion rates, streak, upcoming deadlines
- **Settings**: Profile, notifications, Pomodoro config, theme, blocked sites

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- The `artifacts/api-server/package.json` dev script runs Python, not Node.js — do not revert to the original build+start script
- After any OpenAPI spec change, run codegen before touching frontend hooks
- Python packages are installed globally (NixOS); use `installLanguagePackages({ language: "python", packages: [...] })` to add new ones
- Database tables are created automatically by SQLAlchemy `Base.metadata.create_all` in main.py startup
- OTP codes appear in the API server logs during development — check workflow logs to find the code during testing

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details

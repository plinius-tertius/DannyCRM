# DannyCRM

Lightweight CRM for small sales teams — manage contacts, track deals through a simple pipeline, and give managers an at-a-glance view of team performance.

See `DannyCRM_PRD.md` for full product requirements and `CLAUDE.md` for development conventions.

## Stack

- Vite + React 18 + TypeScript
- Tailwind CSS + shadcn/ui
- React Router v6
- TanStack Query
- React Hook Form + Zod
- Supabase (DB, Auth, RLS)
- react-i18next (FR / EN / DE / LU)

## Getting started

```bash
npm install
cp .env.example .env   # then fill in Supabase keys
npm run dev
```

Open http://localhost:5173

## Scripts

```bash
npm run dev      # dev server
npm run build    # production build
npm run preview  # preview build
npm run lint     # lint
```

## Environment

| Variable | Description |
|----------|-------------|
| `VITE_SUPABASE_URL` | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Supabase anon/public key |

## Project structure

```
src/
├── components/      # ui/, layout/, features/
├── hooks/
├── lib/
├── locales/         # fr, en, de, lu
├── pages/
├── services/        # supabase client
└── types/

supabase/
└── migrations/      # versioned SQL migrations (mandatory)
```

## Database changes

All schema changes go through versioned migrations in `supabase/migrations/`. Never edit the database via the dashboard. RLS is enabled on every table.

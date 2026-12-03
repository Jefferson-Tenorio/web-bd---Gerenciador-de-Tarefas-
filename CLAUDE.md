# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Personal task manager (teaching project) with an Express API using **two databases** — Postgres for users/auth, MongoDB for tasks — and a React + Vite frontend. All user-facing text, code comments, error messages and the README are in **Portuguese (pt-BR)**; keep new ones in Portuguese.

## Commands

Run from the repo root (Node 22+, Docker required). These are one-line commands in the root `package.json` (there is no `scripts/` folder):

```bash
npm run setup      # copies .env.example -> .env, installs deps, starts DBs, seed
npm run clean      # delete node_modules and dist folders
npm run dev        # API on :3000 (tsx watch) + Vite on :5173, via concurrently
npm run check      # backend + frontend typecheck; stops on first failure
npm run db:up      # start only the Postgres + Mongo containers
npm run db:seed    # recreate users (Postgres) and tasks (MongoDB)
npm run db:reset   # drop Postgres tables, recreate them from backend/db/schema.sql, seed
```

Per side: `npm run typecheck --prefix backend` / `--prefix frontend`.

There are **no tests, no ESLint and no Prettier** (deliberately removed); `tsc` via `npm run check` is the only verification. The backend has **no build step and no `dist/`**: `tsx` runs the TypeScript directly (dev, start, seed) and `tsc` is `noEmit`. Only the frontend builds (`npm run build --prefix frontend`, for deploy). Seed users: `admin / admin123` (has tasks), `user / user123`. Postgres is exposed on host port **5433**, not 5432.

## Architecture

**Data split** — `/auth` goes through the `pg` driver (plain parameterized SQL, no ORM) to Postgres (`users`, `token_denylist` with FK + `ON DELETE CASCADE`); `/tasks` goes through Mongoose to MongoDB (`tasks` collection). `task.userId` holds the Postgres user id; there is no cross-database FK — the `authenticate` middleware is what guarantees it.

**Backend request flow** (`backend/src`): `routes.ts` (all endpoints in one file, plus rate limit and `authenticate`) → controller (reads `req`, picks status, responds) → service (business rules) → `pg` pool or `TaskModel`. Intentionally **no repositories, factories or classes**: controllers and services are plain function modules that call `pg`/Mongoose directly. Don't reintroduce those layers.

- Errors: always `throw new AppError(message, status)`; Express 5 forwards async errors to `errorHandler`, so controllers have no `try/catch`. Mongoose validation errors become 400 with a Portuguese message.
- Field validation lives in the Mongoose schema (`models/task.ts`), not in the service.
- `lib/env.ts` is the only file allowed to read `process.env`.
- Auth: bcryptjs + JWT (HS256) with `jti`; every protected request checks signature/exp/issuer/audience **and** the Postgres denylist. Logout adds the `jti` to the denylist. Token is sent only as `Authorization: Bearer` (no cookies).

**Task tree** — composite tasks are stored flat with a `parentId` reference (unlimited depth). `taskService.ts` enforces the rules Mongo doesn't:
1. every query filters by `userId`;
2. a task can only be marked `done` when all its subtasks are done;
3. delete cascades to all descendants in application code (`collectDescendantIds`);
4. `update` never changes `userId` or `parentId`.
`getTree` loads all of a user's tasks in one query and builds the tree in memory (`buildTree`).

**Frontend** (`frontend/src`): no router — `App.tsx` shows `AuthPage` or `TasksPage` based on the Zustand `authStore` (persisted to localStorage). `api.ts` wraps native `fetch` in `request()`, which attaches the Bearer token and auto-logs-out on 401 (plays the role of Axios interceptors). `useTasks.ts` holds task state/actions; `taskTree.ts` has pure sort/filter/progress helpers; `TaskItem.tsx` renders itself recursively for subtasks. Forms use `useState` + native HTML validation; real rules stay in the backend. Keep production deps minimal (react, react-dom, zustand, tailwindcss).

## Conventions

- Every file starts with a `/** ... */` header explaining what it does, why it exists and what it talks to — keep it accurate when changing a file.
- Comments explain *why* only (business rules, non-obvious decisions).
- Named exports everywhere; `interface` for object shapes, `type` for unions; package imports before local ones.
- `docs/code-graph.html` is generated from the code plus `docs/code-graph-curation.json` (per-file `what`/`why`/`gotcha` text). When a file's role changes, update its entry in the curation JSON.

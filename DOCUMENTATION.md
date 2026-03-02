# Backend Template — Documentation

**Version**: 1.0.0
**Language**: TypeScript (strict mode)
**Runtime**: Node.js >= 20.0.0

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Directory Structure](#2-directory-structure)
3. [Root Config Files](#3-root-config-files)
4. [Source — Entry Points](#4-source--entry-points)
5. [Source — Types](#5-source--types)
6. [Source — Utils](#6-source--utils)
7. [Source — Lib / Helpers](#7-source--lib--helpers)
8. [Source — Lib / Middleware](#8-source--lib--middleware)
9. [Source — Models](#9-source--models)
10. [Source — Schema](#10-source--schema)
11. [Source — Controllers](#11-source--controllers)
12. [Source — Services](#12-source--services)
13. [Source — Migrations](#13-source--migrations)
14. [Source — Command](#14-source--command)
15. [Tests](#15-tests)
16. [Scripts Reference](#16-scripts-reference)
17. [Environment Variables Reference](#17-environment-variables-reference)

---

## 1. Project Overview

This is an enterprise-ready, secure, TypeScript-based backend template. It is built with the following guarantees:

- No hardcoded credentials
- Startup environment validation (fails immediately if config is missing)
- Structured logging with log levels
- Rate limiting on all routes
- Request ID tracing on every HTTP request
- Fully implemented authentication (register, login, logout)
- Sequelize ORM models with PostgreSQL
- Redis session management
- Docker support for local and production deployment
- A test suite with unit and integration tests

The project supports two runtime modes:

| Mode | Command | Description |
|---|---|---|
| **Server** | `npm run dev` | Starts the Express HTTP server |
| **CLI** | `npm run dev:cmd <name>` | Runs a named command file (automation / batch jobs) |

---

## 2. Directory Structure

```
backend-template/
│
├── .env.example              ← Template for all required environment variables
├── .eslintrc.json            ← ESLint linting rules
├── .gitignore                ← Files excluded from git
├── .prettierrc               ← Code formatting rules
├── Dockerfile                ← Builds the app into a Docker container
├── docker-compose.yml        ← Orchestrates app + PostgreSQL + Redis
├── jest.config.ts            ← Test runner configuration
├── package.json              ← Dependencies and npm scripts
├── tsconfig.json             ← TypeScript compiler settings
│
├── src/
│   ├── index.ts              ← Application entry point
│   ├── app.ts                ← Express app class (middleware + routes)
│   │
│   ├── command/              ← CLI command files
│   │   └── example.cmd.ts
│   │
│   ├── controllers/          ← HTTP route handlers
│   │   └── Auth.ctrl.ts
│   │
│   ├── services/             ← Business logic
│   │   └── Auth.svc.ts
│   │
│   ├── models/               ← Sequelize database models
│   │   ├── index.ts
│   │   ├── User.model.ts
│   │   ├── Credential.model.ts
│   │   ├── Role.model.ts
│   │   └── UserRole.model.ts
│   │
│   ├── schema/               ← ActionTree registry (CLI dispatch)
│   │   └── index.ts
│   │
│   ├── migrations/           ← Database migration scripts
│   │   └── 001-create-tables.ts
│   │
│   ├── lib/
│   │   ├── helpers/          ← Reusable utility functions
│   │   │   ├── hashPassword.ts
│   │   │   ├── verifyPassword.ts
│   │   │   └── logStep.ts
│   │   │
│   │   └── middleware/       ← Express middleware
│   │       ├── authenticateToken.middleware.ts
│   │       ├── errorHandler.middleware.ts
│   │       ├── rateLimiter.middleware.ts
│   │       └── requestId.middleware.ts
│   │
│   ├── utils/                ← Core infrastructure utilities
│   │   ├── cors.util.ts
│   │   ├── generateToken.util.ts
│   │   ├── httpException.util.ts
│   │   ├── logger.util.ts
│   │   ├── redisClient.util.ts
│   │   ├── rolesEnum.util.ts
│   │   ├── runAction.util.ts
│   │   ├── runCommand.util.ts
│   │   ├── runFunction.util.ts
│   │   ├── sequelizeConnection.util.ts
│   │   └── validateEnv.util.ts
│   │
│   └── types/                ← TypeScript type definitions
│       ├── auth.d.ts
│       ├── controller.d.ts
│       ├── env.d.ts
│       ├── tree.d.ts
│       └── user.d.ts
│
└── tests/
    ├── unit/
    │   ├── hashPassword.test.ts
    │   └── generateToken.test.ts
    └── integration/
        └── health.test.ts
```

---

## 3. Root Config Files

### `package.json`
Defines the project's identity, scripts, and all dependencies.

**Key sections:**

- **`engines`** — Enforces Node.js >= 20. Prevents running on outdated runtimes.
- **`scripts`** — All runnable commands (see [Scripts Reference](#16-scripts-reference)).
- **`dependencies`** — Libraries the app needs to run in production.
- **`devDependencies`** — Tools only needed during development (TypeScript, Jest, ESLint, etc.).
- **`_moduleAliases`** — Maps short import paths (e.g., `utils/logger`) to their compiled `dist/` locations so production builds work without `tsconfig-paths`.

**Runtime dependencies at a glance:**

| Package | Role |
|---|---|
| `express` | HTTP web server framework |
| `helmet` | Adds security headers to every response |
| `cors` | Controls which domains can call the API |
| `compression` | Shrinks response payloads to reduce bandwidth |
| `dotenv` | Loads `.env` file into `process.env` |
| `pino` / `pino-http` | Structured, high-performance logging |
| `zod` | Validates environment variables and request bodies |
| `express-rate-limit` | Limits how many requests an IP can make |
| `uuid` | Generates unique IDs for request tracing |
| `jsonwebtoken` | Creates and verifies JWT authentication tokens |
| `argon2` | Hashes and verifies passwords securely |
| `ioredis` | Redis client for session storage and caching |
| `sequelize` / `pg` | ORM + PostgreSQL driver for database access |
| `nodemailer` | Sends emails via SMTP |
| `@sendgrid/mail` | Sends emails via SendGrid API |
| `module-alias` | Path alias resolution in production builds |

---

### `tsconfig.json`
Configures the TypeScript compiler.

**Key settings:**

| Setting | Value | What it means |
|---|---|---|
| `target` | `ES2020` | Compiles to modern JavaScript |
| `module` | `commonjs` | Uses `require()` style (compatible with Node.js) |
| `outDir` | `./dist` | Compiled JavaScript goes into the `dist/` folder |
| `rootDir` | `./src` | TypeScript source lives in `src/` |
| `strict` | `true` | Enables all strict type checks |
| `noImplicitAny` | `true` | Every variable must have a known type |
| `strictNullChecks` | `true` | You must handle `null` and `undefined` explicitly |
| `noUnusedLocals` | `true` | Compiler errors on unused variables |
| `noUnusedParameters` | `true` | Compiler errors on unused function parameters |
| `noImplicitReturns` | `true` | Every code path must return a value |
| `paths` | (aliases) | Allows short imports like `utils/logger` instead of `../../utils/logger` |

---

### `.env.example`
A template listing every environment variable the application needs. Copy it to `.env` and fill in real values before running.

The app will **refuse to start** if any required variable is missing (enforced by `validateEnv.util.ts`).

See the full list in [Environment Variables Reference](#17-environment-variables-reference).

---

### `.gitignore`
Tells Git which files to never commit. Protects sensitive data and skips generated output.

| Ignored | Reason |
|---|---|
| `node_modules/` | Too large; anyone can regenerate with `npm install` |
| `dist/` | Generated by the TypeScript compiler |
| `.env` | Contains real secrets — never commit |
| `*.log` | Runtime logs — environment-specific |
| `coverage/` | Generated by `npm run test:coverage` |

---

### `.eslintrc.json`
Configures ESLint — the tool that catches code quality issues and enforces rules.

**Key rules:**

| Rule | Effect |
|---|---|
| `@typescript-eslint/no-explicit-any` | Bans the `any` type — all types must be explicit |
| `@typescript-eslint/explicit-function-return-type` | Functions must declare their return type |
| `@typescript-eslint/no-unused-vars` | Unused variables are an error (prefix with `_` to exempt) |
| `@typescript-eslint/no-floating-promises` | Async calls must be awaited or handled |
| `no-console` | Discourages raw `console.log` — use the structured logger instead |

---

### `.prettierrc`
Configures Prettier — the tool that auto-formats code consistently.

| Setting | Value | Meaning |
|---|---|---|
| `semi` | `true` | Semicolons at end of statements |
| `singleQuote` | `true` | Use `'single'` quotes, not `"double"` |
| `printWidth` | `100` | Wrap lines longer than 100 characters |
| `tabWidth` | `2` | Indent with 2 spaces |
| `trailingComma` | `es5` | Trailing commas where valid in ES5 |

---

### `Dockerfile`
Instructions for building the app into a Docker container image.

Uses a **two-stage build** to keep the final image small and secure:

**Stage 1 — `builder`**
- Starts from a full Node.js 20 image
- Installs all dependencies (`npm ci`)
- Copies the TypeScript source
- Compiles everything to JavaScript (`npm run build`)

**Stage 2 — `runner`**
- Starts from a fresh, minimal Node.js 20 image
- Copies only the compiled `dist/` and `node_modules/` from the builder
- The final image contains no TypeScript source, no dev tools
- Exposes port `8080` and starts the server

This means the final container is lean — it only contains what is needed to run the app.

---

### `docker-compose.yml`
Defines and connects three services that run together:

| Service | Image | Role |
|---|---|---|
| `api` | Built from `Dockerfile` | Your Express backend |
| `postgres` | `postgres:16-alpine` | The PostgreSQL database |
| `redis` | `redis:7-alpine` | The Redis cache and session store |

**How they connect:**
- `api` depends on `postgres` and `redis` with health checks — it won't start until both are ready
- All three share a private Docker network so they can communicate by service name (e.g., `DB_HOST=postgres`)
- Data is persisted via named volumes (`postgres_data`, `redis_data`) so it survives container restarts

**To start everything:**
```bash
docker compose up
```

---

### `jest.config.ts`
Configures Jest, the test runner.

**Key settings:**

| Setting | Value | Meaning |
|---|---|---|
| `preset` | `ts-jest` | Run TypeScript tests directly without pre-compiling |
| `testEnvironment` | `node` | Tests run in a Node.js environment (not a browser) |
| `roots` | `tests/` | Only looks for tests inside the `tests/` folder |
| `moduleNameMapper` | (aliases) | Teaches Jest about the same path aliases used in `tsconfig.json` |
| `coverageThresholds` | 70% | The test suite fails if any coverage metric drops below 70% |

---

## 4. Source — Entry Points

### `src/index.ts`
**The single entry point for the entire application.**

Responsibilities:
1. Loads `.env` via `dotenv`
2. Calls `validateEnv()` — if any required variable is missing, the process exits immediately with a clear error message
3. Reads `process.argv[2]` to determine what to do:
   - If `-c` flag is present → **CLI mode**: dispatches to `runCommand.util.ts`
   - Otherwise → **Server mode**: creates an `App` instance and starts listening

This is the only place where the startup decision is made. There is no duplicated argument checking anywhere else.

---

### `src/app.ts`
**The Express application class.**

The `App` class wires together all middleware, routes, and lifecycle methods. It is instantiated in `index.ts` with a list of controllers and a port number.

**Middleware stack (applied in order):**

| Order | Middleware | Purpose |
|---|---|---|
| 1 | `requestIdMiddleware` | Attaches a unique `X-Request-ID` to every request |
| 2 | `pinoHttp` | Logs every incoming request and its response |
| 3 | `helmet` | Sets security headers (CSP, HSTS, XSS protection, etc.) |
| 4 | `cors` | Restricts which origins can access the API |
| 5 | `compression` | Compresses responses larger than 1KB |
| 6 | `express.json` | Parses JSON request bodies |
| 7 | `globalRateLimiter` | Limits requests to 100 per 15 minutes per IP |

**Other responsibilities:**
- Registers the `GET /health` endpoint
- Mounts all controller routers
- Attaches the error handler middleware (must be last)
- `listen()` connects the database, initializes models, connects Redis, then starts the server
- Handles `SIGINT` / `SIGTERM` for graceful shutdown (closes DB and Redis before exiting)

---

## 5. Source — Types

All type definitions live in `src/types/`. They describe the shape of data used throughout the application and are imported as needed.

---

### `types/auth.d.ts`
Authentication-related types.

| Type | Description |
|---|---|
| `JwtPayload` | The data encoded inside a JWT token (`userId`, `email`, `roles`) |
| `AuthenticatedRequest` | An Express `Request` extended with an optional `user: JwtPayload` field |
| `LoginInput` | The expected shape of a login request body |
| `RegisterInput` | The expected shape of a registration request body |
| `AuthTokens` | The response returned after a successful login (`accessToken`, `expiresIn`) |

---

### `types/controller.d.ts`
Defines the `Controller` interface that every controller class must implement.

| Property | Type | Purpose |
|---|---|---|
| `router` | `Router` | The Express router containing this controller's routes |
| `path` | `string` | The base path segment (e.g., `'/auth'`) |
| `version` | `string` | The API version (e.g., `'v1'`) |

---

### `types/env.d.ts`
Extends Node.js's built-in `ProcessEnv` type so that `process.env.DB_HOST` etc. are typed instead of always returning `string | undefined`. This gives autocomplete and type safety when accessing environment variables.

---

### `types/tree.d.ts`
Types for the CLI dispatch system (ActionTree).

| Type | Description |
|---|---|
| `ActionEntry` | A single CLI action definition (`schema`, `model`, `action`, `values`) |
| `CommandConfig` | What a `.cmd.ts` file must export: `{ actions: ActionEntry[] }` |
| `ActionFunction` | The signature of a callable action: `(values) => Promise<void>` |
| `SchemaModel` | A schema node in the ActionTree (`descriptor`, `relation`, `actions`) |
| `ActionTreeType` | The top-level registry: a map of schema names to `SchemaModel` |

---

### `types/user.d.ts`
Plain data types for users and credentials as they appear in the database.

| Type | Description |
|---|---|
| `UserRecord` | A raw user row from the database (with all audit fields) |
| `CredentialRecord` | A raw credential row (email + password hash + audit fields) |
| `UserResponse` | A safe public representation of a user (no password hash) |

---

## 6. Source — Utils

Core infrastructure utilities. These are low-level building blocks used throughout the app.

---

### `utils/logger.util.ts`
**The single, shared logger instance for the entire application.**

Built on `pino`, a high-performance structured logger.

- In **development**: outputs human-readable, colorized logs via `pino-pretty`
- In **production**: outputs JSON lines (machine-readable, compatible with log aggregators like Datadog or CloudWatch)

All other files import from this module instead of using `console.log`.

---

### `utils/validateEnv.util.ts`
**Validates all environment variables at startup using a Zod schema.**

If any required variable is missing or invalid, it logs a detailed error and calls `process.exit(1)` — the application never starts with a broken configuration.

Returns a typed `ValidatedEnv` object so the rest of the app can access env vars with type safety.

---

### `utils/httpException.util.ts`
**A custom error class for HTTP errors.**

```typescript
throw new HttpException(404, 'User not found');
```

Extends the native `Error` class and adds an HTTP `status` code. The `errorHandlerMiddleware` checks for this type to send the correct HTTP status and a clean JSON error response.

---

### `utils/generateToken.util.ts`
**Creates and verifies JWT authentication tokens.**

| Function | Description |
|---|---|
| `generateAccessToken(payload)` | Signs a JWT with the secret key. Throws if `JWT_SECRET_KEY` is missing or less than 32 characters. |
| `verifyAccessToken(token)` | Verifies a JWT and returns its payload. Throws if the token is expired or tampered. |

The secret key length is enforced here as a secondary guard (primary guard is `validateEnv`).

---

### `utils/redisClient.util.ts`
**Manages the Redis connection lifecycle.**

| Function | Description |
|---|---|
| `connectRedis()` | Establishes the Redis connection. Called once at server startup. |
| `getRedisClient()` | Returns the active Redis instance. Throws if called before `connectRedis()`. |
| `disconnectRedis()` | Gracefully closes the connection. Called during shutdown. |

Includes automatic retry logic (up to 3 attempts with exponential backoff) and logs all connection errors.

---

### `utils/sequelizeConnection.util.ts`
**Manages the PostgreSQL database connection lifecycle.**

| Function | Description |
|---|---|
| `connectDatabase()` | Creates the Sequelize instance and authenticates. Called once at startup. |
| `getSequelize()` | Returns the active Sequelize instance. Throws if not yet initialized. |
| `disconnectDatabase()` | Closes the database connection. Called during shutdown. |

Configures a connection pool (max 10 connections) for handling concurrent requests efficiently.

---

### `utils/cors.util.ts`
**Builds the CORS configuration object for Express.**

Reads `ALLOWED_ORIGINS` from the environment (comma-separated list of URLs) and allows only those origins. Any request from an unlisted origin is rejected. This prevents unauthorized websites from calling the API.

---

### `utils/rolesEnum.util.ts`
**Defines the available user roles as a TypeScript enum.**

| Role | Value |
|---|---|
| `ADMIN` | `'admin'` |
| `USER` | `'user'` |
| `MODERATOR` | `'moderator'` |
| `VIEWER` | `'viewer'` |

Used in the Role model and throughout the authorization system.

---

### `utils/runCommand.util.ts`
**The entry point for CLI mode.**

Reads the `-c` flag from `process.argv`, extracts the command name, and delegates to `runFunction.util.ts`. Throws a clear error if the flag or command name is missing.

---

### `utils/runFunction.util.ts`
**Loads and executes a command file.**

Security measures applied before any file is loaded:
1. **Regex validation** — command name must only contain letters, numbers, hyphens, and underscores. Rejects any path-traversal attempts (e.g., `../../malicious`).
2. **Allowlist check** — reads the `src/command/` directory and confirms the named command file actually exists. Unknown command names are rejected.

After validation, it dynamically imports the `.cmd.ts` file and calls `runAction` for each entry in the `actions` array.

---

### `utils/runAction.util.ts`
**Resolves and calls a single action from the ActionTree.**

Given an `ActionEntry` (schema, model, action, values), it:
1. Looks up the schema in the `ActionTree`
2. Looks up the model
3. Looks up the action function
4. Calls it with the provided values

Throws descriptive errors if any lookup fails (schema not found, model not found, action not found).

---

## 7. Source — Lib / Helpers

Reusable, single-purpose utility functions.

---

### `lib/helpers/hashPassword.ts`
**Hashes a plaintext password using Argon2id.**

Uses the Argon2id algorithm — the recommended choice for password hashing. The parameters are fixed constants:

| Parameter | Value | Meaning |
|---|---|---|
| `memoryCost` | 65536 (64 MB) | Memory required per hash computation |
| `timeCost` | 4 | Number of iterations |
| `parallelism` | 2 | Number of parallel threads |
| `hashLength` | 32 | Output hash size in bytes |

These values are intentionally high to make brute-force attacks expensive. They should never be reduced.

---

### `lib/helpers/verifyPassword.ts`
**Verifies a plaintext password against a stored Argon2 hash.**

Returns `true` if the password matches, `false` otherwise.

Importantly, if Argon2 throws an internal error (e.g., a corrupted hash), the error is **logged** but not re-thrown — the function returns `false`. This prevents hash corruption from being mistaken for a valid login, while also ensuring the error is recorded for operations teams to investigate.

---

### `lib/helpers/logStep.ts`
**Logs a labeled step to the structured logger.**

A convenience wrapper for marking progress through a multi-step process, such as a CLI command or a complex service operation.

```typescript
logStep('Connecting to database', { host: 'localhost' });
// → { step: 'Connecting to database', host: 'localhost', msg: '✓ Connecting to database' }
```

---

## 8. Source — Lib / Middleware

Express middleware functions. Each one runs on every request (or a subset of routes) and either modifies the request/response or passes control to the next handler.

---

### `lib/middleware/requestId.middleware.ts`
**Attaches a unique ID to every HTTP request.**

Checks if the incoming request already has an `X-Request-ID` header (useful when called by another service that generated one). If not, generates a new UUID v4.

The ID is:
- Stored on `req.headers['x-request-id']` (available to all subsequent middleware and handlers)
- Echoed back in the `X-Request-ID` response header (so the caller can trace the request)

This enables **distributed tracing** — you can search your logs for a specific request ID and see its entire journey through the system.

---

### `lib/middleware/authenticateToken.middleware.ts`
**Protects routes that require a logged-in user.**

Applied to specific routes (not globally). It:
1. Reads the `Authorization: Bearer <token>` header
2. Calls `verifyAccessToken()` to decode and validate the JWT
3. Attaches the decoded payload to `req.user`
4. If the token is missing, malformed, or expired — responds with `401 Unauthorized`

---

### `lib/middleware/rateLimiter.middleware.ts`
**Limits how frequently an IP address can make requests.**

Two limiters are exported:

| Limiter | Limit | Applied to |
|---|---|---|
| `globalRateLimiter` | 100 requests / 15 minutes | All routes |
| `authRateLimiter` | 10 requests / 15 minutes | Auth routes only (register, login) |

The auth limiter uses `skipSuccessfulRequests: true` — successful logins don't count against the limit, only failed attempts do. This protects against brute-force attacks without penalizing normal users.

---

### `lib/middleware/errorHandler.middleware.ts`
**The centralized error handler. Must be registered last in the middleware stack.**

Express calls this whenever any route handler calls `next(err)`.

- If the error is an `HttpException`: logs a warning and responds with the error's status code and message
- For all other errors: logs a full error (with stack trace) and responds with `500 Internal Server Error`

In both cases, the `X-Request-ID` is included in the response so the client can reference it when reporting issues.

---

## 9. Source — Models

Sequelize ORM models that map to PostgreSQL database tables.

---

### `models/User.model.ts`
Maps to the `users` table.

| Column | Type | Notes |
|---|---|---|
| `user_id` | UUID | Primary key, auto-generated |
| `is_active` | Boolean | Soft disable without deleting the account |
| `last_login` | Date | Updated on every successful login |
| `created_by` | String | Audit trail — who created this record |
| `created_at` | Date | Timestamp of creation |
| `updated_by` | String | Audit trail — who last modified this record |
| `updated_at` | Date | Timestamp of last modification |
| `deleted_by` | String | Soft delete — who deleted this record |
| `deleted_at` | Date | Soft delete — when it was deleted |

---

### `models/Credential.model.ts`
Maps to the `credentials` table. Stores login information separately from identity.

| Column | Type | Notes |
|---|---|---|
| `credential_id` | UUID | Primary key |
| `user_id` | UUID | Foreign key → `users.user_id` |
| `email` | String | Unique; validated as a proper email address |
| `password_hash` | Text | Argon2id hash — never the plaintext password |
| *(audit columns)* | | Same as User model |

---

### `models/Role.model.ts`
Maps to the `roles` table. Defines what roles exist in the system.

| Column | Type | Notes |
|---|---|---|
| `role_id` | UUID | Primary key |
| `role_name` | Enum | One of: `admin`, `user`, `moderator`, `viewer` |
| *(audit columns)* | | Same as User model |

---

### `models/UserRole.model.ts`
Maps to the `user_roles` join table. Connects users to their assigned roles (many-to-many).

| Column | Type | Notes |
|---|---|---|
| `user_role_id` | UUID | Primary key |
| `user_id` | UUID | Foreign key → `users.user_id` |
| `role_id` | UUID | Foreign key → `roles.role_id` |
| `created_by` | String | Who assigned this role |
| `created_at` | Date | When the role was assigned |

---

### `models/index.ts`
**The model initializer. Registers all models and defines their relationships.**

Must be called after `connectDatabase()` but before any database queries are made.

Relationships defined:
- `User` has one `Credential`
- `Credential` belongs to one `User`
- `User` belongs to many `Roles` (through `UserRole`)
- `Role` belongs to many `Users` (through `UserRole`)

---

## 10. Source — Schema

### `schema/index.ts`
**The ActionTree registry — the central lookup table for the CLI dispatch system.**

The `ActionTree` is a plain object where each key is a schema name and each value is a `SchemaModel` containing callable `actions`.

To register a new schema for CLI use:
```typescript
import { MySchema } from './my.schema';
export const ActionTree: ActionTreeType = { MySchema };
```

The CLI system reads this registry at runtime to look up which function to call.

---

## 11. Source — Controllers

Controllers handle incoming HTTP requests. They validate input, call the appropriate service, and return the response. They contain no business logic themselves.

---

### `controllers/Auth.ctrl.ts`
Handles all authentication-related HTTP routes.

| Method | Route | Auth Required | Description |
|---|---|---|---|
| `POST` | `/api/v1/auth/register` | No | Creates a new user account |
| `POST` | `/api/v1/auth/login` | No | Returns a JWT on valid credentials |
| `POST` | `/api/v1/auth/logout` | Yes | Invalidates the session in Redis |
| `GET` | `/api/v1/auth/me` | Yes | Returns the currently logged-in user's info |

**Input validation** is done with Zod schemas before any service call:
- Register: email must be valid, password must be 8+ characters with uppercase, number, and special character
- Login: uses a generic error message regardless of whether the email or password is wrong (prevents attackers from discovering which emails are registered)

Both the register and login routes use the `authRateLimiter` middleware.

---

## 12. Source — Services

Services contain the business logic. They are called by controllers and interact with models, Redis, and other utilities.

---

### `services/Auth.svc.ts`
Implements the authentication business logic.

| Method | Description |
|---|---|
| `register(input)` | Checks for duplicate email, hashes the password, creates `User` and `Credential` records |
| `login(input)` | Looks up credentials, verifies the password, updates `last_login`, generates a JWT, stores the session in Redis |
| `logout(userId)` | Deletes the session key from Redis, effectively invalidating the token server-side |

**Security note**: `login()` uses the same error message for an unknown email and a wrong password. This prevents email enumeration — an attacker cannot tell whether an email is registered just by trying to log in.

---

## 13. Source — Migrations

### `migrations/001-create-tables.ts`
**Creates all four database tables in the correct order.**

Exports two functions:
- `up(queryInterface)` — creates the `users`, `credentials`, `roles`, and `user_roles` tables with all columns, constraints, and foreign keys
- `down(queryInterface)` — drops all four tables in reverse order (used to roll back the migration)

Tables are created in dependency order: `users` first (no dependencies), then `credentials` and `roles` (depend on `users`), then `user_roles` (depends on both `roles` and `users`).

---

## 14. Source — Command

### `command/example.cmd.ts`
**A template for creating CLI command files.**

Every command file must:
1. Be placed in `src/command/`
2. Be named `<name>.cmd.ts`
3. Export a default object matching the `CommandConfig` type: `{ actions: ActionEntry[] }`

To run it:
```bash
npm run dev:cmd example
```

Each entry in the `actions` array references a schema, model, and action registered in the `ActionTree`, along with the input values to pass to that action.

---

## 15. Tests

### `tests/unit/hashPassword.test.ts`
Tests the `hashPassword` and `verifyPassword` helpers in isolation.

| Test | What it verifies |
|---|---|
| Hash is not the plaintext | The function actually hashes |
| Two hashes differ for the same input | Salt randomness is working |
| Correct password verifies as `true` | Happy path |
| Wrong password verifies as `false` | Rejection works |
| Corrupted hash returns `false` | No exception thrown on bad input |

---

### `tests/unit/generateToken.test.ts`
Tests JWT generation and verification in isolation (no database or Redis needed).

| Test | What it verifies |
|---|---|
| Token is a 3-part string | Valid JWT structure |
| Short secret throws | Secret length guard works |
| Decoded payload matches original | Round-trip correctness |
| Tampered token throws | Signature verification works |
| Garbage string throws | Input validation works |

---

### `tests/integration/health.test.ts`
Tests the `/health` endpoint using `supertest` — sends a real HTTP request to a minimal Express app without needing a database or Redis connection.

| Test | What it verifies |
|---|---|
| Status 200 | Endpoint is reachable |
| `status: 'ok'` in body | Correct response shape |
| Valid ISO timestamp | Timestamp is properly formatted |
| Uptime is a number | Uptime field is present and numeric |

---

## 16. Scripts Reference

Run all scripts from inside the `backend-template/` directory after `npm install`.

| Script | Command | Description |
|---|---|---|
| `dev` | `npm run dev` | Start the server in development mode (with ts-node, no build needed) |
| `dev:cmd` | `npm run dev:cmd <name>` | Run a specific CLI command in development mode |
| `build` | `npm run build` | Compile TypeScript to JavaScript in `dist/` |
| `start` | `npm start` | Run the compiled production build |
| `lint` | `npm run lint` | Check source files for ESLint violations |
| `lint:fix` | `npm run lint:fix` | Auto-fix ESLint violations where possible |
| `format` | `npm run format` | Auto-format all source files with Prettier |
| `test` | `npm test` | Run all tests once |
| `test:watch` | `npm run test:watch` | Run tests in watch mode (re-runs on file save) |
| `test:coverage` | `npm run test:coverage` | Run tests and generate a coverage report |

---

## 17. Environment Variables Reference

Copy `.env.example` to `.env` and fill in all required values. The application will not start without them.

| Variable | Required | Default | Description |
|---|---|---|---|
| `NODE_ENV` | No | `development` | Runtime environment (`development`, `production`, `test`) |
| `PORT` | No | `8080` | Port the HTTP server listens on |
| `DB_HOST` | **Yes** | — | PostgreSQL server hostname |
| `DB_PORT` | No | `5432` | PostgreSQL server port |
| `DB_NAME` | **Yes** | — | PostgreSQL database name |
| `DB_USER` | **Yes** | — | PostgreSQL username |
| `DB_PASSWORD` | **Yes** | — | PostgreSQL password |
| `REDIS_HOST` | **Yes** | — | Redis server hostname |
| `REDIS_PORT` | No | `6379` | Redis server port |
| `REDIS_PASSWORD` | No | — | Redis password (if auth is enabled) |
| `JWT_SECRET_KEY` | **Yes** | — | Secret for signing JWTs — must be at least 32 characters |
| `JWT_EXPIRES_IN` | No | `1h` | JWT expiry duration (e.g., `1h`, `7d`) |
| `HSTS_MAX_AGE` | No | `31536000` | HSTS header max-age in seconds (default is 1 year) |
| `ALLOWED_ORIGINS` | No | — | Comma-separated list of allowed CORS origins |
| `SENDGRID_API_KEY` | No | — | SendGrid API key for sending emails |
| `SENDGRID_FROM_EMAIL` | No | — | Sender address for SendGrid emails |
| `SMTP_HOST` | No | — | SMTP server hostname for Nodemailer |
| `SMTP_PORT` | No | — | SMTP server port |
| `SMTP_USER` | No | — | SMTP authentication username |
| `SMTP_PASSWORD` | No | — | SMTP authentication password |
| `SMTP_FROM_EMAIL` | No | — | Sender address for SMTP emails |

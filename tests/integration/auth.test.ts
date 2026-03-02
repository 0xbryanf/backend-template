/**
 * Auth flow integration tests.
 * All external dependencies (DB, Redis, email) are mocked at module level.
 */

import request from 'supertest';
import express, { Application, Request, Response, NextFunction } from 'express';

// ---------------------------------------------------------------------------
// Minimal env setup
// ---------------------------------------------------------------------------
const TEST_ACCESS_SECRET = 'test-access-secret-key-at-least-32-characters-long';
const TEST_REFRESH_SECRET = 'test-refresh-secret-key-at-least-32-characters-long';

beforeAll(() => {
  process.env.JWT_SECRET_KEY = TEST_ACCESS_SECRET;
  process.env.JWT_EXPIRES_IN = '1h';
  process.env.REFRESH_TOKEN_SECRET = TEST_REFRESH_SECRET;
  process.env.REFRESH_TOKEN_EXPIRES_IN = '7d';
  process.env.EMAIL_VERIFICATION_REQUIRED = 'false';
  // SMTP_HOST intentionally left unset → sendMail branch is skipped in register
});

afterAll(() => {
  const env = process.env as Record<string, string | undefined>;
  delete env['JWT_SECRET_KEY'];
  delete env['JWT_EXPIRES_IN'];
  delete env['REFRESH_TOKEN_SECRET'];
  delete env['REFRESH_TOKEN_EXPIRES_IN'];
  delete env['EMAIL_VERIFICATION_REQUIRED'];
});

// ---------------------------------------------------------------------------
// Mock Sequelize models
// ---------------------------------------------------------------------------
const credentialStore: Record<string, { email: string; password_hash: string; email_verified: boolean }> = {};
const userStore: Record<string, { user_id: string; is_active: boolean }> = {};

jest.mock('../../src/models/Credential.model', () => ({
  Credential: {
    findOne: jest.fn(({ where }: { where: { email?: string; user_id?: string } }) => {
      const entry = Object.values(credentialStore).find(
        (c) => c.email === where.email || (where.user_id && credentialStore[where.user_id as string])
      );
      if (!entry) return Promise.resolve(null);
      return Promise.resolve({
        ...entry,
        update: jest.fn(async (data: Partial<typeof entry>) => {
          Object.assign(entry, data);
        }),
      });
    }),
    create: jest.fn(
      async (data: { user_id: string; email: string; password_hash: string; email_verified: boolean }) => {
        credentialStore[data.user_id] = {
          email: data.email,
          password_hash: data.password_hash,
          email_verified: data.email_verified ?? false,
        };
        return { ...data };
      }
    ),
  },
}));

jest.mock('../../src/models/User.model', () => ({
  User: {
    create: jest.fn(async (data: { user_id: string }) => {
      userStore[data.user_id] = { user_id: data.user_id, is_active: true };
      return {
        ...data,
        is_active: true,
        update: jest.fn(),
      };
    }),
    findByPk: jest.fn(async (id: string) => {
      const u = userStore[id];
      if (!u) return null;
      return { ...u, roles: [], update: jest.fn() };
    }),
  },
}));

jest.mock('../../src/models/Role.model', () => ({ Role: {} }));

// ---------------------------------------------------------------------------
// Mock Redis
// ---------------------------------------------------------------------------
const redisStore: Record<string, string> = {};

jest.mock('../../src/utils/redisClient.util', () => ({
  getRedisClient: jest.fn(() => ({
    set: jest.fn(async (key: string, value: string) => {
      redisStore[key] = value;
    }),
    get: jest.fn(async (key: string) => redisStore[key] ?? null),
    del: jest.fn(async (...keys: string[]) => {
      for (const k of keys) delete redisStore[k];
    }),
    ping: jest.fn(async () => 'PONG'),
  })),
}));

// ---------------------------------------------------------------------------
// Mock email client (no SMTP_HOST set → branch never reached, but guard anyway)
// ---------------------------------------------------------------------------
jest.mock('../../src/utils/emailClient.util', () => ({
  sendMail: jest.fn(async () => undefined),
}));

// ---------------------------------------------------------------------------
// Mock uuid — deterministic IDs
// ---------------------------------------------------------------------------
let uuidCounter = 0;
jest.mock('uuid', () => ({
  v4: jest.fn(() => `test-user-id-${++uuidCounter}`),
}));

// ---------------------------------------------------------------------------
// Build app under test
// ---------------------------------------------------------------------------
function buildTestApp(): Application {
  const app = express();
  app.use(express.json());

  // Inline error handler
  const errorHandler = (
    err: { status?: number; message?: string },
    _req: Request,
    res: Response,
    _next: NextFunction
  ) => {
    res.status(err.status ?? 500).json({ error: err.message ?? 'Internal Server Error' });
  };

  const { AuthController } = require('../../src/controllers/Auth.ctrl') as {
    AuthController: new () => { router: import('express').Router };
  };

  app.use('/', new AuthController().router);
  app.use(errorHandler);
  return app;
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------
describe('Auth integration', () => {
  let app: Application;
  const validPassword = 'Password1!';

  beforeAll(() => {
    uuidCounter = 0;
    app = buildTestApp();
  });

  beforeEach(() => {
    // Clear stores between tests
    Object.keys(credentialStore).forEach((k) => delete credentialStore[k]);
    Object.keys(userStore).forEach((k) => delete userStore[k]);
    Object.keys(redisStore).forEach((k) => delete redisStore[k]);
    uuidCounter = 0;
    jest.clearAllMocks();
  });

  it('POST /api/v1/auth/register — creates user and returns 201', async () => {
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ email: 'alice@example.com', password: validPassword });

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('user_id');
    expect(res.body).toHaveProperty('email', 'alice@example.com');
  });

  it('POST /api/v1/auth/register — returns 409 on duplicate email', async () => {
    await request(app)
      .post('/api/v1/auth/register')
      .send({ email: 'bob@example.com', password: validPassword });

    // Manually inject credential so second register sees duplicate
    const { Credential } = require('../../src/models/Credential.model') as {
      Credential: { findOne: jest.Mock };
    };
    Credential.findOne.mockResolvedValueOnce({ email: 'bob@example.com' });

    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ email: 'bob@example.com', password: validPassword });

    expect(res.status).toBe(409);
  });

  it('POST /api/v1/auth/login — returns 200 with accessToken and refreshToken', async () => {
    // Seed a user
    const { Credential } = require('../../src/models/Credential.model') as {
      Credential: { create: jest.Mock; findOne: jest.Mock };
    };
    const { hashPassword } = require('../../src/lib/helpers/hashPassword') as {
      hashPassword: (p: string) => Promise<string>;
    };

    const hash = await hashPassword(validPassword);
    const userId = 'login-user-id';
    credentialStore[userId] = { email: 'carol@example.com', password_hash: hash, email_verified: false };
    userStore[userId] = { user_id: userId, is_active: true };

    Credential.findOne.mockResolvedValueOnce({
      email: 'carol@example.com',
      password_hash: hash,
      email_verified: false,
      user_id: userId,
    });

    const { User } = require('../../src/models/User.model') as {
      User: { findByPk: jest.Mock };
    };
    User.findByPk.mockResolvedValueOnce({
      user_id: userId,
      is_active: true,
      roles: [],
      update: jest.fn(),
    });

    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'carol@example.com', password: validPassword });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('accessToken');
    expect(res.body).toHaveProperty('refreshToken');
    expect(res.body).toHaveProperty('expiresIn');
  });

  it('POST /api/v1/auth/login — returns 401 for wrong password', async () => {
    const { Credential } = require('../../src/models/Credential.model') as {
      Credential: { findOne: jest.Mock };
    };
    const { hashPassword } = require('../../src/lib/helpers/hashPassword') as {
      hashPassword: (p: string) => Promise<string>;
    };
    const hash = await hashPassword(validPassword);
    Credential.findOne.mockResolvedValueOnce({ email: 'dave@example.com', password_hash: hash, email_verified: false, user_id: 'u1' });

    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'dave@example.com', password: 'WrongPassword1!' });

    expect(res.status).toBe(401);
  });

  it('GET /api/v1/auth/me — returns user payload with valid token', async () => {
    const { generateAccessToken } = require('../../src/utils/generateToken.util') as {
      generateAccessToken: (p: { userId: string; email: string; roles: string[] }) => string;
    };

    const token = generateAccessToken({ userId: 'u-me', email: 'me@example.com', roles: [] });
    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.user).toHaveProperty('email', 'me@example.com');
  });

  it('POST /api/v1/auth/logout — returns 204', async () => {
    const { generateAccessToken } = require('../../src/utils/generateToken.util') as {
      generateAccessToken: (p: { userId: string; email: string; roles: string[] }) => string;
    };

    const userId = 'logout-user';
    const token = generateAccessToken({ userId, email: 'logout@example.com', roles: [] });
    redisStore[`session:${userId}`] = token;

    const res = await request(app)
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(204);
  });

  it('POST /api/v1/auth/refresh — returns new accessToken with valid refreshToken', async () => {
    const { generateRefreshToken } = require('../../src/utils/generateToken.util') as {
      generateRefreshToken: (p: { userId: string; email: string; roles: string[] }) => string;
    };

    const userId = 'refresh-user';
    const refreshToken = generateRefreshToken({ userId, email: 'refresh@example.com', roles: [] });
    redisStore[`refresh:${userId}`] = refreshToken;

    const res = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('accessToken');
    expect(res.body).toHaveProperty('expiresIn');
  });
});

import { generateAccessToken, verifyAccessToken } from '../../src/utils/generateToken.util';

const TEST_SECRET = 'test-secret-key-that-is-at-least-32-characters-long';

beforeAll(() => {
  process.env.JWT_SECRET_KEY = TEST_SECRET;
  process.env.JWT_EXPIRES_IN = '1h';
});

afterAll(() => {
  const env = process.env as Record<string, string | undefined>;
  delete env['JWT_SECRET_KEY'];
  delete env['JWT_EXPIRES_IN'];
});

describe('generateAccessToken', () => {
  it('should generate a non-empty JWT string', () => {
    const token = generateAccessToken({ userId: '123', email: 'test@example.com', roles: [] });
    expect(token).toBeTruthy();
    expect(typeof token).toBe('string');
    expect(token.split('.')).toHaveLength(3); // header.payload.signature
  });

  it('should throw if JWT_SECRET_KEY is too short', () => {
    const originalSecret = process.env.JWT_SECRET_KEY;
    process.env.JWT_SECRET_KEY = 'short';
    expect(() =>
      generateAccessToken({ userId: '123', email: 'test@example.com', roles: [] })
    ).toThrow('JWT_SECRET_KEY is not configured or is too short');
    process.env.JWT_SECRET_KEY = originalSecret;
  });
});

describe('verifyAccessToken', () => {
  it('should verify a valid token and return the payload', () => {
    const payload = { userId: '456', email: 'verify@example.com', roles: ['user'] };
    const token = generateAccessToken(payload);
    const decoded = verifyAccessToken(token);

    expect(decoded.userId).toBe(payload.userId);
    expect(decoded.email).toBe(payload.email);
    expect(decoded.roles).toEqual(payload.roles);
  });

  it('should throw for a tampered token', () => {
    const token = generateAccessToken({ userId: '789', email: 'x@example.com', roles: [] });
    const tampered = token.slice(0, -4) + 'xxxx';
    expect(() => verifyAccessToken(tampered)).toThrow();
  });

  it('should throw for a completely invalid token string', () => {
    expect(() => verifyAccessToken('not.a.token')).toThrow();
  });
});

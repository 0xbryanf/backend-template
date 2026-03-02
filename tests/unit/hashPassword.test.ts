import { hashPassword } from '../../src/lib/helpers/hashPassword';
import { verifyPassword } from '../../src/lib/helpers/verifyPassword';

describe('hashPassword', () => {
  it('should hash a password and return a non-empty string', async () => {
    const hash = await hashPassword('TestPassword1!');
    expect(hash).toBeTruthy();
    expect(typeof hash).toBe('string');
  });

  it('should not return the plaintext password', async () => {
    const hash = await hashPassword('TestPassword1!');
    expect(hash).not.toBe('TestPassword1!');
  });

  it('should produce different hashes for the same input (salt randomness)', async () => {
    const hash1 = await hashPassword('TestPassword1!');
    const hash2 = await hashPassword('TestPassword1!');
    expect(hash1).not.toBe(hash2);
  });
});

describe('verifyPassword', () => {
  it('should return true for a correct password', async () => {
    const hash = await hashPassword('TestPassword1!');
    const result = await verifyPassword(hash, 'TestPassword1!');
    expect(result).toBe(true);
  });

  it('should return false for an incorrect password', async () => {
    const hash = await hashPassword('TestPassword1!');
    const result = await verifyPassword(hash, 'WrongPassword1!');
    expect(result).toBe(false);
  });

  it('should return false for a corrupted hash (no thrown exception)', async () => {
    const result = await verifyPassword('not-a-valid-argon2-hash', 'TestPassword1!');
    expect(result).toBe(false);
  });
});

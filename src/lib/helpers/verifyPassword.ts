import argon2 from 'argon2';
import logger from 'utils/logger.util';

export async function verifyPassword(hash: string, plaintext: string): Promise<boolean> {
  try {
    return await argon2.verify(hash, plaintext);
  } catch (err) {
    // Log internally — never surface the raw error to the caller.
    // A caught error here indicates hash corruption or an Argon2 internal fault,
    // not a simple password mismatch. Return false to prevent auth bypass.
    logger.error({ err }, 'Password verification failed due to an internal error');
    return false;
  }
}

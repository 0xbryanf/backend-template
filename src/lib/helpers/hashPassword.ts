import argon2 from 'argon2';

// Argon2id parameters — tuned for high security without excessive server load.
// memoryCost: 64 MB, timeCost: 4 iterations, parallelism: 2 threads.
// Adjust upward if hardware allows; never reduce below these values.
const ARGON2_OPTIONS: argon2.Options & { raw?: false } = {
  type: argon2.argon2id,
  memoryCost: 65536,
  timeCost: 4,
  parallelism: 2,
  hashLength: 32,
};

export async function hashPassword(plaintext: string): Promise<string> {
  return argon2.hash(plaintext, ARGON2_OPTIONS);
}

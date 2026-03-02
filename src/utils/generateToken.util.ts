import jwt from 'jsonwebtoken';
import type { JwtPayload } from 'types/auth';

export function generateAccessToken(payload: JwtPayload): string {
  const secret = process.env.JWT_SECRET_KEY;
  const expiresIn = process.env.JWT_EXPIRES_IN ?? '1h';

  if (!secret || secret.length < 32) {
    throw new Error('JWT_SECRET_KEY is not configured or is too short (minimum 32 characters)');
  }

  return jwt.sign(payload, secret, { expiresIn } as jwt.SignOptions);
}

export function verifyAccessToken(token: string): JwtPayload {
  const secret = process.env.JWT_SECRET_KEY;

  if (!secret) {
    throw new Error('JWT_SECRET_KEY is not configured');
  }

  return jwt.verify(token, secret) as JwtPayload;
}

export function generateRefreshToken(payload: JwtPayload): string {
  const secret = process.env.REFRESH_TOKEN_SECRET;
  const expiresIn = process.env.REFRESH_TOKEN_EXPIRES_IN ?? '7d';

  if (!secret || secret.length < 32) {
    throw new Error(
      'REFRESH_TOKEN_SECRET is not configured or is too short (minimum 32 characters)'
    );
  }

  return jwt.sign(payload, secret, { expiresIn } as jwt.SignOptions);
}

export function verifyRefreshToken(token: string): JwtPayload {
  const secret = process.env.REFRESH_TOKEN_SECRET;

  if (!secret) {
    throw new Error('REFRESH_TOKEN_SECRET is not configured');
  }

  return jwt.verify(token, secret) as JwtPayload;
}

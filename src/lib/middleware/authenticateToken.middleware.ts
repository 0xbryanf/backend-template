import { Response, NextFunction } from 'express';
import { verifyAccessToken } from 'utils/generateToken.util';
import { HttpException } from 'utils/httpException.util';
import type { AuthenticatedRequest } from 'types/auth';

export function authenticateToken(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith('Bearer ')) {
    next(new HttpException(401, 'No token provided'));
    return;
  }

  const token = authHeader.slice(7);

  try {
    req.user = verifyAccessToken(token);
    next();
  } catch {
    next(new HttpException(401, 'Invalid or expired token'));
  }
}

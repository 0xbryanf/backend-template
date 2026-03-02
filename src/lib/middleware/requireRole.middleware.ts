import { Response, NextFunction } from 'express';
import type { AuthenticatedRequest } from 'types/auth';
import { RolesEnum } from 'utils/rolesEnum.util';
import { HttpException } from 'utils/httpException.util';

export function requireRole(...roles: RolesEnum[]) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    const user = req.user;

    if (!user) {
      next(new HttpException(401, 'Unauthorized'));
      return;
    }

    const hasRole = user.roles.some((r) => roles.includes(r as RolesEnum));
    if (!hasRole) {
      next(new HttpException(403, 'Forbidden: insufficient permissions'));
      return;
    }

    next();
  };
}

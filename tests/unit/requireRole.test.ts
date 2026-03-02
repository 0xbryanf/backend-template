import { Request, Response, NextFunction } from 'express';
import { requireRole } from '../../src/lib/middleware/requireRole.middleware';
import { RolesEnum } from '../../src/utils/rolesEnum.util';
import type { AuthenticatedRequest } from '../../src/types/auth';

function makeReq(roles?: string[]): AuthenticatedRequest {
  const req = {} as AuthenticatedRequest;
  if (roles !== undefined) {
    req.user = { userId: 'user-1', email: 'test@example.com', roles };
  }
  return req;
}

const mockRes = {} as Response;

describe('requireRole middleware', () => {
  it('calls next with 401 when no user on request', () => {
    const next = jest.fn() as NextFunction;
    const req = makeReq(); // no user property set

    requireRole(RolesEnum.ADMIN)(req as Request, mockRes, next);

    expect(next).toHaveBeenCalledTimes(1);
    const err = (next as jest.Mock).mock.calls[0][0] as { status: number; message: string };
    expect(err.status).toBe(401);
  });

  it('calls next with 403 when user has no matching role', () => {
    const next = jest.fn() as NextFunction;
    const req = makeReq([RolesEnum.VIEWER]);

    requireRole(RolesEnum.ADMIN)(req as Request, mockRes, next);

    expect(next).toHaveBeenCalledTimes(1);
    const err = (next as jest.Mock).mock.calls[0][0] as { status: number };
    expect(err.status).toBe(403);
  });

  it('calls next with no arguments when user has the required role', () => {
    const next = jest.fn() as NextFunction;
    const req = makeReq([RolesEnum.ADMIN]);

    requireRole(RolesEnum.ADMIN)(req as Request, mockRes, next);

    expect(next).toHaveBeenCalledWith();
  });

  it('passes when user has at least one of multiple allowed roles', () => {
    const next = jest.fn() as NextFunction;
    const req = makeReq([RolesEnum.MODERATOR]);

    requireRole(RolesEnum.ADMIN, RolesEnum.MODERATOR)(req as Request, mockRes, next);

    expect(next).toHaveBeenCalledWith();
  });
});

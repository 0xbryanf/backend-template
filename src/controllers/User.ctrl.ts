import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import type { Controller } from 'types/controller';
import type { AuthenticatedRequest } from 'types/auth';
import { UserService } from 'services/User.svc';
import { authenticateToken } from 'lib/middleware/authenticateToken.middleware';
import { requireRole } from 'lib/middleware/requireRole.middleware';
import { HttpException } from 'utils/httpException.util';
import { RolesEnum } from 'utils/rolesEnum.util';

const updatePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'currentPassword is required'),
  newPassword: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number')
    .regex(/[^a-zA-Z0-9]/, 'Password must contain at least one special character'),
});

class UserController implements Controller {
  public router = Router();
  public path = '/users';
  public version = 'v1';

  private userService = new UserService();

  constructor() {
    this.initializeRoutes();
  }

  private initializeRoutes(): void {
    const base = `/api/${this.version}${this.path}`;

    this.router.get(
      base,
      authenticateToken as (req: Request, res: Response, next: NextFunction) => void,
      requireRole(RolesEnum.ADMIN) as (req: Request, res: Response, next: NextFunction) => void,
      this.listUsers.bind(this)
    );

    this.router.get(
      `${base}/:id`,
      authenticateToken as (req: Request, res: Response, next: NextFunction) => void,
      this.getUserById.bind(this)
    );

    this.router.patch(
      `${base}/me/password`,
      authenticateToken as (req: Request, res: Response, next: NextFunction) => void,
      this.updatePassword.bind(this)
    );

    this.router.delete(
      `${base}/:id`,
      authenticateToken as (req: Request, res: Response, next: NextFunction) => void,
      requireRole(RolesEnum.ADMIN) as (req: Request, res: Response, next: NextFunction) => void,
      this.deleteUser.bind(this)
    );
  }

  private async listUsers(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const users = await this.userService.listUsers();
      res.status(200).json({ users });
    } catch (err) {
      next(err);
    }
  }

  private async getUserById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const authReq = req as AuthenticatedRequest;
      const { id } = req.params;

      // Allow if admin or requesting own profile.
      const isAdmin = authReq.user?.roles.includes(RolesEnum.ADMIN);
      if (!isAdmin && authReq.user?.userId !== id) {
        next(new HttpException(403, 'Forbidden: you can only view your own profile'));
        return;
      }

      const user = await this.userService.getUserById(id);
      res.status(200).json({ user });
    } catch (err) {
      next(err);
    }
  }

  private async updatePassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const authReq = req as AuthenticatedRequest;
      if (!authReq.user) {
        next(new HttpException(401, 'Unauthorized'));
        return;
      }

      const parsed = updatePasswordSchema.safeParse(req.body);
      if (!parsed.success) {
        next(new HttpException(400, parsed.error.errors.map((e) => e.message).join(', ')));
        return;
      }

      await this.userService.updatePassword(
        authReq.user.userId,
        parsed.data.currentPassword,
        parsed.data.newPassword
      );
      res.status(200).json({ message: 'Password updated successfully' });
    } catch (err) {
      next(err);
    }
  }

  private async deleteUser(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const authReq = req as AuthenticatedRequest;
      if (!authReq.user) {
        next(new HttpException(401, 'Unauthorized'));
        return;
      }

      const { id } = req.params;
      await this.userService.softDeleteUser(id, authReq.user.userId);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  }
}

export { UserController };

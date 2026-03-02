import { Router, Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import type { Controller } from 'types/controller';
import type { AuthenticatedRequest } from 'types/auth';
import { AuthService } from 'services/Auth.svc';
import { authenticateToken } from 'lib/middleware/authenticateToken.middleware';
import { authRateLimiter } from 'lib/middleware/rateLimiter.middleware';
import { HttpException } from 'utils/httpException.util';

const registerSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number')
    .regex(/[^a-zA-Z0-9]/, 'Password must contain at least one special character'),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const refreshSchema = z.object({
  refreshToken: z.string().min(1, 'refreshToken is required'),
});

const forgotPasswordSchema = z.object({
  email: z.string().email('Invalid email address'),
});

const resetPasswordSchema = z.object({
  token: z.string().min(1, 'token is required'),
  email: z.string().email('Invalid email address'),
  newPassword: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number')
    .regex(/[^a-zA-Z0-9]/, 'Password must contain at least one special character'),
});

class AuthController implements Controller {
  public router = Router();
  public path = '/auth';
  public version = 'v1';

  private authService = new AuthService();

  constructor() {
    this.initializeRoutes();
  }

  private initializeRoutes(): void {
    const base = `/api/${this.version}${this.path}`;

    this.router.post(`${base}/register`, authRateLimiter, this.register.bind(this));
    this.router.post(`${base}/login`, authRateLimiter, this.login.bind(this));
    this.router.post(
      `${base}/logout`,
      authenticateToken as (req: Request, res: Response, next: NextFunction) => void,
      this.logout.bind(this)
    );
    this.router.get(
      `${base}/me`,
      authenticateToken as (req: Request, res: Response, next: NextFunction) => void,
      this.me.bind(this)
    );
    this.router.post(`${base}/refresh`, this.refresh.bind(this));
    this.router.get(`${base}/verify-email`, this.verifyEmail.bind(this));
    this.router.post(`${base}/forgot-password`, authRateLimiter, this.forgotPassword.bind(this));
    this.router.post(`${base}/reset-password`, authRateLimiter, this.resetPassword.bind(this));
  }

  private async register(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parsed = registerSchema.safeParse(req.body);
      if (!parsed.success) {
        next(new HttpException(400, parsed.error.errors.map((e) => e.message).join(', ')));
        return;
      }

      const result = await this.authService.register(parsed.data);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  }

  private async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parsed = loginSchema.safeParse(req.body);
      if (!parsed.success) {
        // Use a generic message to prevent username enumeration via error detail.
        next(new HttpException(400, 'Invalid request body'));
        return;
      }

      const result = await this.authService.login(parsed.data);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  }

  private async logout(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const authReq = req as AuthenticatedRequest;
      if (!authReq.user) {
        next(new HttpException(401, 'Unauthorized'));
        return;
      }

      await this.authService.logout(authReq.user.userId);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  }

  private me(req: Request, res: Response, next: NextFunction): void {
    try {
      const authReq = req as AuthenticatedRequest;
      if (!authReq.user) {
        next(new HttpException(401, 'Unauthorized'));
        return;
      }

      res.status(200).json({ user: authReq.user });
    } catch (err) {
      next(err);
    }
  }

  private async refresh(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parsed = refreshSchema.safeParse(req.body);
      if (!parsed.success) {
        next(new HttpException(400, parsed.error.errors.map((e) => e.message).join(', ')));
        return;
      }

      const result = await this.authService.refreshToken(parsed.data);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  }

  private async verifyEmail(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const token = req.query['token'];
      if (typeof token !== 'string' || !token) {
        next(new HttpException(400, 'token query parameter is required'));
        return;
      }

      await this.authService.verifyEmail(token);
      res.status(200).json({ message: 'Email verified successfully' });
    } catch (err) {
      next(err);
    }
  }

  private async forgotPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parsed = forgotPasswordSchema.safeParse(req.body);
      if (!parsed.success) {
        next(new HttpException(400, parsed.error.errors.map((e) => e.message).join(', ')));
        return;
      }

      await this.authService.forgotPassword(parsed.data.email);
      // Always return 200 to prevent email enumeration.
      res.status(200).json({ message: 'If that email exists, a reset link has been sent' });
    } catch (err) {
      next(err);
    }
  }

  private async resetPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const parsed = resetPasswordSchema.safeParse(req.body);
      if (!parsed.success) {
        next(new HttpException(400, parsed.error.errors.map((e) => e.message).join(', ')));
        return;
      }

      await this.authService.resetPassword(
        parsed.data.token,
        parsed.data.email,
        parsed.data.newPassword
      );
      res.status(200).json({ message: 'Password reset successfully' });
    } catch (err) {
      next(err);
    }
  }
}

export { AuthController };

import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';
import { User } from 'models/User.model';
import { Credential } from 'models/Credential.model';
import { Role } from 'models/Role.model';
import { hashPassword } from 'lib/helpers/hashPassword';
import { verifyPassword } from 'lib/helpers/verifyPassword';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from 'utils/generateToken.util';
import { getRedisClient } from 'utils/redisClient.util';
import { getSequelize } from 'utils/sequelizeConnection.util';
import { sendMail } from 'utils/emailClient.util';
import { HttpException } from 'utils/httpException.util';
import type { RegisterInput, LoginInput, AuthTokens, RefreshInput } from 'types/auth';
import logger from 'utils/logger.util';

const SESSION_TTL_SECONDS = 3600;
const REFRESH_TTL_SECONDS = 7 * 24 * 3600; // 7 days
const VERIFY_TTL_SECONDS = 24 * 3600;       // 24 hours
const RESET_TTL_SECONDS = 3600;             // 1 hour
const SYSTEM_ACTOR = 'system';

class AuthService {
  async register(input: RegisterInput): Promise<{ user_id: string; email: string }> {
    const existing = await Credential.findOne({ where: { email: input.email } });
    if (existing) {
      throw new HttpException(409, 'An account with this email already exists');
    }

    const passwordHash = await hashPassword(input.password);
    const userId = uuidv4();

    const transaction = await getSequelize().transaction();
    let user: User;
    try {
      user = await User.create(
        {
          user_id: userId,
          is_active: true,
          last_login: null,
          created_by: SYSTEM_ACTOR,
          updated_by: null,
          deleted_by: null,
          deleted_at: null,
        },
        { transaction }
      );

      await Credential.create(
        {
          user_id: user.user_id,
          email: input.email,
          password_hash: passwordHash,
          email_verified: false,
          verification_token: null,
          created_by: SYSTEM_ACTOR,
          updated_by: null,
          deleted_by: null,
          deleted_at: null,
        },
        { transaction }
      );

      await transaction.commit();
    } catch (err) {
      await transaction.rollback();
      throw err;
    }

    // Send verification email if SMTP is configured.
    if (process.env.SMTP_HOST) {
      const token = crypto.randomBytes(32).toString('hex');
      const redis = getRedisClient();
      await redis.set(`verify:${token}`, user.user_id, 'EX', VERIFY_TTL_SECONDS);

      try {
        await sendMail(
          input.email,
          'Verify your email address',
          `<p>Click the link below to verify your email:</p>
           <p><a href="${process.env.APP_URL}/api/v1/auth/verify-email?token=${token}">Verify Email</a></p>`
        );
      } catch (err) {
        logger.error({ err, userId: user.user_id }, 'Failed to send verification email');
      }
    }

    logger.info({ userId: user.user_id }, 'User registered');
    return { user_id: user.user_id, email: input.email };
  }

  async login(input: LoginInput): Promise<AuthTokens> {
    const credential = await Credential.findOne({ where: { email: input.email } });
    if (!credential) {
      // Use the same message as an invalid password to prevent email enumeration.
      throw new HttpException(401, 'Invalid email or password');
    }

    const isValid = await verifyPassword(credential.password_hash, input.password);
    if (!isValid) {
      throw new HttpException(401, 'Invalid email or password');
    }

    if (process.env.EMAIL_VERIFICATION_REQUIRED === 'true' && !credential.email_verified) {
      throw new HttpException(403, 'Email address is not verified. Check your inbox.');
    }

    const userWithRoles = (await User.findByPk(credential.user_id, {
      include: [{ model: Role, as: 'roles' }],
    })) as (User & { roles: Role[] }) | null;

    if (!userWithRoles || !userWithRoles.is_active) {
      throw new HttpException(403, 'Account is inactive');
    }

    await userWithRoles.update({ last_login: new Date() });

    const roleNames = (userWithRoles.roles ?? []).map((r) => r.role_name as string);
    const expiresIn = process.env.JWT_EXPIRES_IN ?? '1h';

    const accessToken = generateAccessToken({
      userId: userWithRoles.user_id,
      email: credential.email,
      roles: roleNames,
    });

    const refreshToken = generateRefreshToken({
      userId: userWithRoles.user_id,
      email: credential.email,
      roles: roleNames,
    });

    const redis = getRedisClient();
    await redis.set(`session:${userWithRoles.user_id}`, accessToken, 'EX', SESSION_TTL_SECONDS);
    await redis.set(`refresh:${userWithRoles.user_id}`, refreshToken, 'EX', REFRESH_TTL_SECONDS);

    logger.info({ userId: userWithRoles.user_id }, 'User logged in');
    return { accessToken, refreshToken, expiresIn };
  }

  async logout(userId: string): Promise<void> {
    const redis = getRedisClient();
    await redis.del(`session:${userId}`, `refresh:${userId}`);
    logger.info({ userId }, 'User logged out');
  }

  async refreshToken(input: RefreshInput): Promise<{ accessToken: string; expiresIn: string }> {
    let payload;
    try {
      payload = verifyRefreshToken(input.refreshToken);
    } catch {
      throw new HttpException(401, 'Invalid or expired refresh token');
    }

    const redis = getRedisClient();
    const stored = await redis.get(`refresh:${payload.userId}`);
    if (stored !== input.refreshToken) {
      throw new HttpException(401, 'Refresh token has been revoked or replaced');
    }

    const expiresIn = process.env.JWT_EXPIRES_IN ?? '1h';
    const accessToken = generateAccessToken({
      userId: payload.userId,
      email: payload.email,
      roles: payload.roles,
    });

    await redis.set(`session:${payload.userId}`, accessToken, 'EX', SESSION_TTL_SECONDS);

    logger.info({ userId: payload.userId }, 'Access token refreshed');
    return { accessToken, expiresIn };
  }

  async verifyEmail(token: string): Promise<void> {
    const redis = getRedisClient();
    const userId = await redis.get(`verify:${token}`);
    if (!userId) {
      throw new HttpException(400, 'Invalid or expired verification token');
    }

    const credential = await Credential.findOne({ where: { user_id: userId } });
    if (!credential) {
      throw new HttpException(404, 'User not found');
    }

    await credential.update({ email_verified: true });
    await redis.del(`verify:${token}`);

    logger.info({ userId }, 'Email verified');
  }

  async forgotPassword(email: string): Promise<void> {
    const credential = await Credential.findOne({ where: { email } });
    // Silent return — prevents email enumeration.
    if (!credential) return;

    const token = crypto.randomBytes(32).toString('hex');
    const redis = getRedisClient();
    await redis.set(`pwreset:${credential.user_id}`, token, 'EX', RESET_TTL_SECONDS);

    try {
      await sendMail(
        email,
        'Reset your password',
        `<p>Use the token below to reset your password (valid for 1 hour):</p>
         <p><strong>${token}</strong></p>`
      );
    } catch (err) {
      logger.error({ err }, 'Failed to send password reset email');
    }
  }

  async resetPassword(token: string, email: string, newPassword: string): Promise<void> {
    const credential = await Credential.findOne({ where: { email } });
    if (!credential) {
      throw new HttpException(400, 'Invalid token or email');
    }

    const redis = getRedisClient();
    const stored = await redis.get(`pwreset:${credential.user_id}`);
    if (!stored || stored !== token) {
      throw new HttpException(400, 'Invalid or expired reset token');
    }

    const passwordHash = await hashPassword(newPassword);
    await credential.update({ password_hash: passwordHash });
    await redis.del(`pwreset:${credential.user_id}`);

    logger.info({ userId: credential.user_id }, 'Password reset successfully');
  }
}

export { AuthService };

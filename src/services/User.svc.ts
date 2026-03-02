import { User } from 'models/User.model';
import { Credential } from 'models/Credential.model';
import { Role } from 'models/Role.model';
import { verifyPassword } from 'lib/helpers/verifyPassword';
import { hashPassword } from 'lib/helpers/hashPassword';
import { HttpException } from 'utils/httpException.util';
import type { UserResponse } from 'types/user';
import logger from 'utils/logger.util';

type UserWithAssociations = User & {
  credential: Credential;
  roles: Role[];
};

class UserService {
  async listUsers(): Promise<UserResponse[]> {
    const users = (await User.findAll({
      where: { deleted_at: null },
      include: [
        { model: Credential, as: 'credential' },
        { model: Role, as: 'roles' },
      ],
    })) as UserWithAssociations[];

    return users.map((u) => ({
      user_id: u.user_id,
      email: u.credential?.email ?? '',
      is_active: u.is_active,
      roles: (u.roles ?? []).map((r) => r.role_name as string),
    }));
  }

  async getUserById(id: string): Promise<UserResponse> {
    const user = (await User.findOne({
      where: { user_id: id, deleted_at: null },
      include: [
        { model: Credential, as: 'credential' },
        { model: Role, as: 'roles' },
      ],
    })) as UserWithAssociations | null;

    if (!user) {
      throw new HttpException(404, 'User not found');
    }

    return {
      user_id: user.user_id,
      email: user.credential?.email ?? '',
      is_active: user.is_active,
      roles: (user.roles ?? []).map((r) => r.role_name as string),
    };
  }

  async updatePassword(
    userId: string,
    currentPassword: string,
    newPassword: string
  ): Promise<void> {
    const credential = await Credential.findOne({ where: { user_id: userId } });
    if (!credential) {
      throw new HttpException(404, 'User not found');
    }

    const isValid = await verifyPassword(credential.password_hash, currentPassword);
    if (!isValid) {
      throw new HttpException(401, 'Current password is incorrect');
    }

    const passwordHash = await hashPassword(newPassword);
    await credential.update({ password_hash: passwordHash });

    logger.info({ userId }, 'Password updated');
  }

  async softDeleteUser(userId: string, deletedBy: string): Promise<void> {
    const user = await User.findOne({ where: { user_id: userId, deleted_at: null } });
    if (!user) {
      throw new HttpException(404, 'User not found');
    }

    await user.update({
      deleted_at: new Date(),
      deleted_by: deletedBy,
      is_active: false,
    });

    logger.info({ userId, deletedBy }, 'User soft-deleted');
  }
}

export { UserService };

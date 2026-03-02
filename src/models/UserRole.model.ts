import { DataTypes, Model, Optional } from 'sequelize';
import { getSequelize } from 'utils/sequelizeConnection.util';

interface UserRoleAttributes {
  user_role_id: string;
  user_id: string;
  role_id: string;
  created_by: string;
  created_at: Date;
}

interface UserRoleCreationAttributes
  extends Optional<UserRoleAttributes, 'user_role_id' | 'created_at'> {}

class UserRole
  extends Model<UserRoleAttributes, UserRoleCreationAttributes>
  implements UserRoleAttributes
{
  declare user_role_id: string;
  declare user_id: string;
  declare role_id: string;
  declare created_by: string;
  declare created_at: Date;
}

export function initUserRoleModel(): void {
  UserRole.init(
    {
      user_role_id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      user_id: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: 'users', key: 'user_id' },
      },
      role_id: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: 'roles', key: 'role_id' },
      },
      created_by: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      created_at: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
      },
    },
    {
      sequelize: getSequelize(),
      tableName: 'user_roles',
      timestamps: false,
    }
  );
}

export { UserRole };

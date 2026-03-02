import { DataTypes, Model, Optional } from 'sequelize';
import { getSequelize } from 'utils/sequelizeConnection.util';

interface UserAttributes {
  user_id: string;
  is_active: boolean;
  last_login: Date | null;
  created_by: string;
  created_at: Date;
  updated_by: string | null;
  updated_at: Date;
  deleted_by: string | null;
  deleted_at: Date | null;
}

interface UserCreationAttributes
  extends Optional<
    UserAttributes,
    'user_id' | 'created_at' | 'updated_at' | 'last_login' | 'updated_by' | 'deleted_by' | 'deleted_at'
  > {}

class User
  extends Model<UserAttributes, UserCreationAttributes>
  implements UserAttributes
{
  declare user_id: string;
  declare is_active: boolean;
  declare last_login: Date | null;
  declare created_by: string;
  declare created_at: Date;
  declare updated_by: string | null;
  declare updated_at: Date;
  declare deleted_by: string | null;
  declare deleted_at: Date | null;
}

export function initUserModel(): void {
  User.init(
    {
      user_id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      is_active: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
      },
      last_login: {
        type: DataTypes.DATE,
        allowNull: true,
        defaultValue: null,
      },
      created_by: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      created_at: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
      },
      updated_by: {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: null,
      },
      updated_at: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
      },
      deleted_by: {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: null,
      },
      deleted_at: {
        type: DataTypes.DATE,
        allowNull: true,
        defaultValue: null,
      },
    },
    {
      sequelize: getSequelize(),
      tableName: 'users',
      timestamps: false,
    }
  );
}

export { User };

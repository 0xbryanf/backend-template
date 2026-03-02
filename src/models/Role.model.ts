import { DataTypes, Model, Optional } from 'sequelize';
import { getSequelize } from 'utils/sequelizeConnection.util';
import { RolesEnum } from 'utils/rolesEnum.util';

interface RoleAttributes {
  role_id: string;
  role_name: RolesEnum;
  created_by: string;
  created_at: Date;
  updated_by: string | null;
  updated_at: Date;
  deleted_by: string | null;
  deleted_at: Date | null;
}

interface RoleCreationAttributes
  extends Optional<
    RoleAttributes,
    'role_id' | 'created_at' | 'updated_at' | 'updated_by' | 'deleted_by' | 'deleted_at'
  > {}

class Role
  extends Model<RoleAttributes, RoleCreationAttributes>
  implements RoleAttributes
{
  declare role_id: string;
  declare role_name: RolesEnum;
  declare created_by: string;
  declare created_at: Date;
  declare updated_by: string | null;
  declare updated_at: Date;
  declare deleted_by: string | null;
  declare deleted_at: Date | null;
}

export function initRoleModel(): void {
  Role.init(
    {
      role_id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      role_name: {
        type: DataTypes.ENUM(...Object.values(RolesEnum)),
        allowNull: false,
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
      tableName: 'roles',
      timestamps: false,
    }
  );
}

export { Role };

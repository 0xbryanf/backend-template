import { DataTypes, Model, Optional } from 'sequelize';
import { getSequelize } from 'utils/sequelizeConnection.util';

interface CredentialAttributes {
  credential_id: string;
  user_id: string;
  email: string;
  password_hash: string;
  email_verified: boolean;
  verification_token: string | null;
  created_by: string;
  created_at: Date;
  updated_by: string | null;
  updated_at: Date;
  deleted_by: string | null;
  deleted_at: Date | null;
}

interface CredentialCreationAttributes
  extends Optional<
    CredentialAttributes,
    | 'credential_id'
    | 'created_at'
    | 'updated_at'
    | 'updated_by'
    | 'deleted_by'
    | 'deleted_at'
    | 'email_verified'
    | 'verification_token'
  > {}

class Credential
  extends Model<CredentialAttributes, CredentialCreationAttributes>
  implements CredentialAttributes
{
  declare credential_id: string;
  declare user_id: string;
  declare email: string;
  declare password_hash: string;
  declare email_verified: boolean;
  declare verification_token: string | null;
  declare created_by: string;
  declare created_at: Date;
  declare updated_by: string | null;
  declare updated_at: Date;
  declare deleted_by: string | null;
  declare deleted_at: Date | null;
}

export function initCredentialModel(): void {
  Credential.init(
    {
      credential_id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      user_id: {
        type: DataTypes.UUID,
        allowNull: false,
        references: { model: 'users', key: 'user_id' },
      },
      email: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
        validate: { isEmail: true },
      },
      password_hash: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      email_verified: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      verification_token: {
        type: DataTypes.STRING,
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
      tableName: 'credentials',
      timestamps: false,
    }
  );
}

export { Credential };

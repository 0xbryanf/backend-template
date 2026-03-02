import { initUserModel, User } from './User.model';
import { initCredentialModel, Credential } from './Credential.model';
import { initRoleModel, Role } from './Role.model';
import { initUserRoleModel, UserRole } from './UserRole.model';

export function initializeModels(): void {
  initUserModel();
  initCredentialModel();
  initRoleModel();
  initUserRoleModel();

  // Associations
  User.hasOne(Credential, { foreignKey: 'user_id', as: 'credential' });
  Credential.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

  User.belongsToMany(Role, { through: UserRole, foreignKey: 'user_id', as: 'roles' });
  Role.belongsToMany(User, { through: UserRole, foreignKey: 'role_id', as: 'users' });
}

export { User, Credential, Role, UserRole };

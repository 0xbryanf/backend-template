import 'dotenv/config';
import { connectDatabase, disconnectDatabase } from 'utils/sequelizeConnection.util';
import { initializeModels } from 'models/index';
import { Role } from 'models/Role.model';
import { RolesEnum } from 'utils/rolesEnum.util';
import logger from 'utils/logger.util';

async function seed(): Promise<void> {
  await connectDatabase();
  initializeModels();

  for (const roleName of Object.values(RolesEnum)) {
    const [, created] = await Role.findOrCreate({
      where: { role_name: roleName },
      defaults: {
        role_name: roleName,
        created_by: 'seed',
      },
    });

    if (created) {
      logger.info({ roleName }, 'Role created');
    } else {
      logger.info({ roleName }, 'Role already exists, skipped');
    }
  }

  await disconnectDatabase();
}

seed()
  .then(() => {
    logger.info('Seeding complete');
    process.exit(0);
  })
  .catch((err: unknown) => {
    logger.error({ err }, 'Seeding failed');
    process.exit(1);
  });

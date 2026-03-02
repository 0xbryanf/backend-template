import 'dotenv/config';
import path from 'path';
import { DataTypes } from 'sequelize';
import {
  connectDatabase,
  disconnectDatabase,
  getSequelize,
} from './utils/sequelizeConnection.util';
import logger from './utils/logger.util';

const MIGRATIONS_DIR = path.join(__dirname, 'migrations');

const MIGRATION_FILES = ['001-create-tables', '002-add-email-verification'];

async function ensureMigrationsTable(): Promise<void> {
  const sequelize = getSequelize();
  await sequelize
    .getQueryInterface()
    .createTable('schema_migrations', {
      name: {
        type: DataTypes.STRING,
        primaryKey: true,
      },
      run_at: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
      },
    })
    .catch(() => {
      // Table already exists — ignore
    });
}

async function getAppliedMigrations(): Promise<Set<string>> {
  const sequelize = getSequelize();
  const [rows] = await sequelize.query('SELECT name FROM schema_migrations');
  return new Set((rows as { name: string }[]).map((r) => r.name));
}

async function recordMigration(name: string): Promise<void> {
  const sequelize = getSequelize();
  await sequelize.query(`INSERT INTO schema_migrations (name, run_at) VALUES (:name, NOW())`, {
    replacements: { name },
  });
}

async function migrate(): Promise<void> {
  await connectDatabase();
  const sequelize = getSequelize();
  const queryInterface = sequelize.getQueryInterface();

  await ensureMigrationsTable();
  const applied = await getAppliedMigrations();

  const pending = MIGRATION_FILES.filter((f) => !applied.has(f));

  if (pending.length === 0) {
    logger.info('No pending migrations');
    await disconnectDatabase();
    return;
  }

  for (const name of pending) {
    const filePath = path.join(MIGRATIONS_DIR, name);
    logger.info(`Running migration: ${name}`);

    const migration = (await import(filePath)) as {
      up: (qi: typeof queryInterface) => Promise<void>;
    };
    await migration.up(queryInterface);
    await recordMigration(name);

    logger.info(`Migration applied: ${name}`);
  }

  logger.info(`${pending.length} migration(s) applied`);
  await disconnectDatabase();
}

migrate().catch((err) => {
  logger.fatal({ err }, 'Migration failed');
  process.exit(1);
});

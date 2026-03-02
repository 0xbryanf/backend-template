import { Sequelize } from 'sequelize';
import logger from './logger.util';

let sequelizeInstance: Sequelize | null = null;

export function getSequelize(): Sequelize {
  if (!sequelizeInstance) {
    throw new Error('Sequelize not initialized. Call connectDatabase() first.');
  }
  return sequelizeInstance;
}

export async function connectDatabase(): Promise<Sequelize> {
  const { DB_NAME, DB_USER, DB_PASSWORD, DB_HOST, DB_PORT } = process.env;

  sequelizeInstance = new Sequelize(DB_NAME!, DB_USER!, DB_PASSWORD!, {
    host: DB_HOST,
    port: parseInt(DB_PORT ?? '5432', 10),
    dialect: 'postgres',
    logging: (msg) => logger.debug(msg),
    pool: {
      max: 10,
      min: 0,
      acquire: 30000,
      idle: 10000,
    },
  });

  await sequelizeInstance.authenticate();
  logger.info('Database connected');
  return sequelizeInstance;
}

export async function disconnectDatabase(): Promise<void> {
  if (sequelizeInstance) {
    await sequelizeInstance.close();
    sequelizeInstance = null;
    logger.info('Database disconnected');
  }
}

import express, { Application, Request, Response } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import { pinoHttp } from 'pino-http';
import type { Controller } from 'types/controller';
import { buildCorsOptions } from 'utils/cors.util';
import { requestIdMiddleware } from 'lib/middleware/requestId.middleware';
import { errorHandlerMiddleware } from 'lib/middleware/errorHandler.middleware';
import { globalRateLimiter } from 'lib/middleware/rateLimiter.middleware';
import { connectDatabase, disconnectDatabase, getSequelize } from 'utils/sequelizeConnection.util';
import { connectRedis, disconnectRedis, getRedisClient } from 'utils/redisClient.util';
import { initializeModels } from 'models/index';
import logger from 'utils/logger.util';

class App {
  public readonly app: Application;
  private readonly port: number;

  constructor(controllers: Controller[], port: number) {
    this.app = express();
    this.port = port;
    this.initializeMiddleware();
    this.initializeHealthCheck();
    this.initializeControllers(controllers);
    this.initializeErrorHandling();
  }

  private initializeMiddleware(): void {
    this.app.use(requestIdMiddleware);

    this.app.use(
      pinoHttp({
        logger,
        customLogLevel: (_req, res) => {
          if (res.statusCode >= 500) return 'error';
          if (res.statusCode >= 400) return 'warn';
          return 'info';
        },
      })
    );

    this.app.use(
      helmet({
        contentSecurityPolicy: {
          directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'"],
            styleSrc: ["'self'"],
            imgSrc: ["'self'", 'data:'],
          },
        },
        referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
        hsts: {
          // Falls back to 1 year (31536000) if HSTS_MAX_AGE is not set.
          maxAge: parseInt(process.env.HSTS_MAX_AGE ?? '31536000', 10),
          includeSubDomains: true,
          preload: true,
        },
        frameguard: { action: 'deny' },
        noSniff: true,
        hidePoweredBy: true,
      })
    );

    this.app.use(cors(buildCorsOptions()));

    this.app.use(
      compression({
        filter: (req, res) => {
          if (req.headers['x-no-compression']) return false;
          return compression.filter(req, res);
        },
        threshold: 1024,
      })
    );

    this.app.use(express.json({ limit: '10mb' }));
    this.app.use(express.urlencoded({ extended: true, limit: '10mb' }));
    this.app.use(globalRateLimiter);
  }

  private initializeHealthCheck(): void {
    this.app.get('/health', async (_req: Request, res: Response) => {
      let dbStatus = 'ok';
      let redisStatus = 'ok';

      try {
        await getSequelize().authenticate();
      } catch {
        dbStatus = 'error';
      }

      try {
        await getRedisClient().ping();
      } catch {
        redisStatus = 'error';
      }

      const anyDown = dbStatus === 'error' || redisStatus === 'error';
      const httpStatus = anyDown ? 503 : 200;
      const overallStatus = anyDown ? 'degraded' : 'ok';

      res.status(httpStatus).json({
        status: overallStatus,
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        environment: process.env.NODE_ENV,
        services: {
          database: dbStatus,
          redis: redisStatus,
        },
      });
    });
  }

  private initializeControllers(controllers: Controller[]): void {
    for (const controller of controllers) {
      this.app.use('/', controller.router);
    }
  }

  private initializeErrorHandling(): void {
    this.app.use(errorHandlerMiddleware);
  }

  public async listen(): Promise<void> {
    await connectDatabase();
    initializeModels();
    await connectRedis();

    const server = this.app.listen(this.port, () => {
      logger.info({ port: this.port, env: process.env.NODE_ENV }, 'Server started');
    });

    const gracefulShutdown = async (signal: string): Promise<void> => {
      logger.info({ signal }, 'Received shutdown signal, starting graceful shutdown');

      const forceExit = setTimeout(() => {
        logger.error('Graceful shutdown timed out after 30s, forcing exit');
        process.exit(1);
      }, 30000);
      forceExit.unref();

      server.close(async () => {
        await disconnectDatabase();
        await disconnectRedis();
        logger.info('Graceful shutdown complete');
        process.exit(0);
      });
    };

    process.on('SIGINT', () => void gracefulShutdown('SIGINT'));
    process.on('SIGTERM', () => void gracefulShutdown('SIGTERM'));
  }
}

export default App;

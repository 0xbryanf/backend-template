import 'dotenv/config';
import { validateEnv } from 'utils/validateEnv.util';
import logger from 'utils/logger.util';

async function main(): Promise<void> {
  // Fail fast if required environment variables are missing or invalid.
  const env = validateEnv();

  const command = process.argv[2];
  if (command !== 'run') {
    logger.error(
      { command },
      `Unrecognized command '${String(command)}'. Use: ts-node src/index.ts run [-c <command>]`
    );
    process.exit(1);
  }

  const subcommand = process.argv[3];

  if (subcommand === 'run:cmd') {
    // CLI mode — dynamically import to avoid loading server deps unnecessarily.
    const { runCommand } = await import('utils/runCommand.util');
    await runCommand(process.argv);
    return;
  }

  // Server mode
  const { AuthController } = await import('controllers/Auth.ctrl');
  const { UserController } = await import('controllers/User.ctrl');
  const { default: App } = await import('./app');

  const port = parseInt(env.PORT, 10);
  const app = new App([new AuthController(), new UserController()], port);
  await app.listen();
}

main().catch((err: unknown) => {
  if (err instanceof Error) {
    logger.fatal({ err }, 'Fatal error during startup');
  } else {
    logger.fatal({ err }, 'Fatal error during startup (unknown type)');
  }
  process.exit(1);
});

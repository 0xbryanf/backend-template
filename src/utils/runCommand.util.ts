import logger from './logger.util';
import { runFunction } from './runFunction.util';

export async function runCommand(argv: string[]): Promise<void> {
  // argv: [node, index.ts, 'run', 'run:cmd', '<command-name>']
  const commandName = argv[4];

  if (!commandName) {
    throw new Error(
      'Missing command name. Usage: yarn dev run:cmd <command>'
    );
  }

  logger.info({ commandName }, 'Dispatching command');
  await runFunction(commandName);
}
